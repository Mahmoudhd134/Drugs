using System.Diagnostics;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.SelfCheck;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>The self-check's times and its way through a part that fails or hangs, with example parts and a clock that only moves when told to.</summary>
[Trait("Area", "operations")]
public class LastSelfCheckTests
{
    private static readonly TimeSpan OneTick = TimeSpan.FromTicks(1);
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(30);
    /// <summary>Only for a check that would otherwise never end.</summary>
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(30);

    private readonly ManualClock clock = new(new DateTimeOffset(2027, 1, 2, 16, 0, 0, TimeSpan.Zero));
    private readonly ExamplePart data = new(CheckedPart.Data);
    private readonly ExamplePart files = new(CheckedPart.Files);
    private readonly ISelfCheck check;

    public LastSelfCheckTests() => check = new ServiceCollection()
        .AddLogging()
        .AddSingleton<TimeProvider>(clock)
        .AddSingleton(new DeploymentSettings())
        .AddSingleton<ICheckedPart>(data)
        .AddSingleton<ICheckedPart>(files)
        .AddSingleton<ISelfCheck, LastSelfCheck>()
        .BuildServiceProvider()
        .GetRequiredService<ISelfCheck>();

    private Task CheckAsync() => check.RunAsync(CancellationToken.None).WaitAsync(Patience);

    private ExamplePart Of(CheckedPart part) => part == CheckedPart.Data ? data : files;

    private void ShouldSay(bool works, params CheckedPart[] stopped)
    {
        check.Last.Works.ShouldBe(works);
        check.Last.Stopped.ShouldBe(stopped, ignoreOrder: true);
    }

    [Fact]
    [Trait("Case", "RUN-003")]
    public async Task A_yes_counts_for_3_minutes_exactly_and_is_a_no_without_a_part_from_then_on()
    {
        await CheckAsync();
        var checkedAt = clock.GetUtcNow().UtcDateTime;

        clock.Advance(TimeSpan.FromMinutes(3));
        ShouldSay(true);
        check.Last.CheckedAt.ShouldBe(checkedAt);

        clock.Advance(OneTick);
        ShouldSay(false);
        check.Last.CheckedAt.ShouldBe(checkedAt);
    }

    [Fact]
    [Trait("Case", "RUN-003")]
    public async Task A_no_names_its_part_for_3_minutes_exactly_and_no_part_from_then_on()
    {
        files.Do = _ => throw new IOException("example: read only");
        await CheckAsync();

        clock.Advance(TimeSpan.FromMinutes(3));
        ShouldSay(false, CheckedPart.Files);

        clock.Advance(OneTick);
        ShouldSay(false);
    }

    [Theory]
    [Trait("Case", "RUN-004")]
    [InlineData(CheckedPart.Data)]
    [InlineData(CheckedPart.Files)]
    public async Task A_part_that_has_not_ended_after_30_seconds_is_a_no_and_the_next_check_still_starts(CheckedPart part)
    {
        // Deaf to being cancelled, as a hung disk is
        Of(part).Do = _ => new TaskCompletionSource().Task;
        var hanging = check.RunAsync(CancellationToken.None);
        await Of(part).Started.WaitAsync(Patience);
        // Both limits were set and the other part's is over: moved earlier, the clock would end that one too
        var waited = Stopwatch.StartNew();
        while (clock.Timers != (2, 1) && waited.Elapsed < Patience)
            await Task.Delay(1);

        clock.Advance(Limit);
        await hanging.WaitAsync(Patience);
        ShouldSay(false, part);

        Of(part).Do = null;
        clock.Advance(TimeSpan.FromSeconds(30));
        await CheckAsync();
        data.Tries.ShouldBe(2);
        files.Tries.ShouldBe(2);
        ShouldSay(true);
    }

    [Theory]
    [Trait("Case", "RUN-004")]
    [InlineData(CheckedPart.Data)]
    [InlineData(CheckedPart.Files)]
    public async Task A_part_that_ends_just_before_30_seconds_works(CheckedPart part)
    {
        var end = new TaskCompletionSource();
        Of(part).Do = _ => end.Task;
        var slow = check.RunAsync(CancellationToken.None);
        await Task.WhenAll(Of(part).Started, clock.TimerWithinAsync(Limit)).WaitAsync(Patience);

        clock.Advance(Limit - OneTick);
        end.SetResult();
        await slow.WaitAsync(Patience);

        ShouldSay(true);
    }

    [Theory]
    [Trait("Case", "RUN-007")]
    [InlineData(CheckedPart.Data)]
    [InlineData(CheckedPart.Files)]
    public async Task After_a_check_that_failed_the_next_one_runs_and_the_no_becomes_yes_on_its_own(CheckedPart part)
    {
        Of(part).Do = _ => throw new InvalidOperationException("example fault");
        await CheckAsync();
        ShouldSay(false, part);

        clock.Advance(TimeSpan.FromMinutes(1));
        Of(part).Do = null;
        await CheckAsync();

        data.Tries.ShouldBe(2);
        files.Tries.ShouldBe(2);
        ShouldSay(true);
        check.Last.CheckedAt.ShouldBe(clock.GetUtcNow().UtcDateTime);
    }

    [Theory]
    [Trait("Case", "RUN-009")]
    [InlineData(CheckedPart.Data)]
    [InlineData(CheckedPart.Files)]
    public async Task A_part_whose_written_value_reads_back_differently_is_a_no_for_that_part_only(CheckedPart part)
    {
        // A part says so by throwing (ICheckedPart)
        Of(part).Do = _ => Task.FromException(new InvalidDataException("example: read back something else"));

        await CheckAsync();

        ShouldSay(false, part);
    }

    private sealed class ExamplePart(CheckedPart part) : ICheckedPart
    {
        private readonly TaskCompletionSource started = new(TaskCreationOptions.RunContinuationsAsynchronously);
        private int tries;

        public CheckedPart Part => part;
        public int Tries => tries;
        public Task Started => started.Task;
        /// <summary>Null: all is well.</summary>
        public Func<CancellationToken, Task> Do { get; set; }

        public Task TryAsync(CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref tries);
            started.TrySetResult();
            return Do?.Invoke(cancellationToken) ?? Task.CompletedTask;
        }
    }
}
