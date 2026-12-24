using System.Collections.Concurrent;
using System.Diagnostics;
using System.Threading.Channels;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Settings;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>Work with nobody pressing: when its rounds run, with an example work and a clock that only moves when told to.</summary>
[Trait("Area", "operations")]
public sealed class BackgroundWorkServiceTests : IAsyncLifetime
{
    private static readonly TimeSpan Every = TimeSpan.FromMinutes(1);
    /// <summary>Only for a round that would otherwise never come.</summary>
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(30);

    private readonly ManualClock clock = new(new DateTimeOffset(2027, 1, 2, 16, 0, 0, TimeSpan.Zero));
    private readonly Diary diary = new();
    private readonly KeptLogs logs = new();
    private ServiceProvider services;
    /// <summary>The example round's own, and all.</summary>
    private IHostedService service;
    private List<IHostedService> running;

    public Task InitializeAsync() => Task.CompletedTask;

    public async Task DisposeAsync()
    {
        foreach (var one in running) await one.StopAsync(CancellationToken.None).WaitAsync(Patience);
        await services.DisposeAsync();
    }

    private async Task StartAsync(bool runsBackgroundWork = true, Action<IServiceCollection> more = null)
    {
        var all = new ServiceCollection()
            .AddLogging(logging => logging.SetMinimumLevel(LogLevel.Trace).AddProvider(logs))
            .AddSingleton<TimeProvider>(clock)
            .AddSingleton(new DeploymentSettings { RunsBackgroundWork = runsBackgroundWork })
            .AddSingleton(diary)
            .AddSingleton<ICurrentUser>(new ClinicInMemory { IsTheSystem = true })
            .AddScoped<ISystemCaller, SystemCaller>()
            .AddScoped<IBackgroundWork, ExampleRound>();
        more?.Invoke(all);
        services = all.AddBackgroundWork().BuildServiceProvider(validateScopes: true);
        running = services.GetServices<IHostedService>().ToList();
        service = running[0];
        foreach (var one in running) await one.StartAsync(CancellationToken.None).WaitAsync(Patience);
    }

    private async Task<string> NextAsync() => await diary.Lines.Reader.ReadAsync().AsTask().WaitAsync(Patience);

    /// <summary>The next round's time comes, and not a moment before it.</summary>
    private async Task<string> NextRoundAsync()
    {
        await clock.TimerWithinAsync(Every).WaitAsync(Patience);
        clock.Advance(Every);
        return await NextAsync();
    }

    [Fact]
    [Trait("Case", "REQ-060")]
    public async Task The_start_is_told_once_then_a_round_runs_at_once_and_one_every_minute_each_in_a_scope_of_its_own()
    {
        await StartAsync();

        (await NextAsync()).ShouldBe("start");
        (await NextAsync()).ShouldBe("round");
        (await NextRoundAsync()).ShouldBe("round");
        (await NextRoundAsync()).ShouldBe("round");
        diary.Rounds.Distinct().Count().ShouldBe(3);
    }

    [Fact]
    [Trait("Case", "ACT-062")]
    [Trait("Case", "ACT-065")]
    public async Task A_round_is_done_as_the_system_and_a_scope_beside_it_is_not()
    {
        await StartAsync();
        await NextAsync();
        await NextAsync();
        await NextRoundAsync();

        diary.AsTheSystem.ShouldBe([true, true]);
        await using var beside = services.CreateAsyncScope();
        beside.ServiceProvider.GetRequiredService<ISystemCaller>().IsSystem.ShouldBeFalse();
    }

    [Fact]
    [Trait("Case", "REQ-060")]
    public async Task A_start_that_throws_is_told_again_before_the_next_round()
    {
        diary.Do = line => line == "start" ? throw new InvalidOperationException("example fault") : Task.CompletedTask;
        await StartAsync();
        (await NextAsync()).ShouldBe("start");

        diary.Do = null;
        (await NextRoundAsync()).ShouldBe("start");
        (await NextAsync()).ShouldBe("round");
        (await NextRoundAsync()).ShouldBe("round");
    }

    [Fact]
    [Trait("Case", "REQ-061")]
    public async Task A_round_that_throws_is_logged_by_its_type_and_the_next_still_runs()
    {
        diary.Do = line => line == "round" ? throw new ExampleException("The number +201000000001 was refused") : Task.CompletedTask;
        await StartAsync();
        (await NextAsync()).ShouldBe("start");
        (await NextAsync()).ShouldBe("round");

        (await NextRoundAsync()).ShouldBe("round");

        logs.Lines.ShouldContain(line => line.Contains(nameof(ExampleException)));
        logs.Lines.ShouldNotContain(line => line.Contains("201000000001"));
    }

    [Fact]
    [Trait("Case", "REQ-062")]
    public async Task Two_rounds_are_never_together_however_long_one_takes()
    {
        var finish = new TaskCompletionSource();
        diary.Do = line => line == "round" ? finish.Task : Task.CompletedTask;
        await StartAsync();
        (await NextAsync()).ShouldBe("start");
        (await NextAsync()).ShouldBe("round");

        clock.Advance(Every);
        clock.Advance(Every);
        finish.SetResult();

        (await NextRoundAsync()).ShouldBe("round");
        diary.MostTogether.ShouldBe(1);
    }

    [Fact]
    [Trait("Case", "REQ-063")]
    public async Task With_background_work_off_nothing_starts_and_nothing_runs()
    {
        await StartAsync(runsBackgroundWork: false);
        clock.Advance(Every);
        await service.StopAsync(CancellationToken.None).WaitAsync(Patience);

        diary.Lines.Reader.TryRead(out _).ShouldBeFalse();
    }

    [Fact]
    [Trait("Case", "REQ-087")]
    public async Task A_work_that_can_not_be_built_is_logged_and_neither_the_application_nor_the_others_stop()
    {
        await StartAsync(more: all => all.AddScoped<IBackgroundWork, ExampleBrokenRound>());

        (await NextAsync()).ShouldBe("start");
        (await NextAsync()).ShouldBe("round");
        var waited = Stopwatch.StartNew();
        while (!logs.Lines.Any(line => line.Contains(nameof(ExampleException))) && waited.Elapsed < Patience)
            await Task.Delay(10);

        logs.Lines.ShouldContain(line => line.Contains(nameof(ExampleException)));
        logs.Lines.ShouldNotContain(line => line.Contains("201000000001"));
        // A hosted service that ends with an exception stops the application
        running.ShouldAllBe(s => !((BackgroundService)s).ExecuteTask.IsCompleted);
        (await NextRoundAsync()).ShouldBe("round");
    }

    private sealed class ExampleBrokenRound : IBackgroundWork
    {
        public ExampleBrokenRound() => throw new ExampleException("The number +201000000001 was refused");

        public TimeSpan Every => BackgroundWorkServiceTests.Every;
        public Task RunAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }

    private sealed class ExampleException(string message) : Exception(message);

    /// <summary>What the example work was told, in order.</summary>
    private sealed class Diary
    {
        private int together;

        public Channel<string> Lines { get; } = Channel.CreateUnbounded<string>();
        /// <summary>The work of each round: another one, as each round has its own scope.</summary>
        public ConcurrentQueue<Guid> Rounds { get; } = new();
        public ConcurrentQueue<bool> AsTheSystem { get; } = new();
        public int MostTogether { get; private set; }
        /// <summary>Null: all is well.</summary>
        public Func<string, Task> Do { get; set; }

        public async Task WriteAsync(string line)
        {
            MostTogether = Math.Max(MostTogether, Interlocked.Increment(ref together));
            var doing = Do;
            Lines.Writer.TryWrite(line);
            try
            {
                if (doing is not null)
                    await doing(line);
            }
            finally
            {
                Interlocked.Decrement(ref together);
            }
        }
    }

    private sealed class ExampleRound(Diary diary, ISystemCaller caller) : IBackgroundWork
    {
        private readonly Guid id = Guid.NewGuid();

        public TimeSpan Every => BackgroundWorkServiceTests.Every;

        public Task StartAsync(CancellationToken cancellationToken) => diary.WriteAsync("start");

        public Task RunAsync(CancellationToken cancellationToken)
        {
            diary.Rounds.Enqueue(id);
            diary.AsTheSystem.Enqueue(caller.IsSystem);
            return diary.WriteAsync("round");
        }
    }

    private sealed class KeptLogs : ILoggerProvider, ILogger
    {
        private readonly ConcurrentQueue<string> lines = new();

        public IReadOnlyList<string> Lines => lines.ToList();
        public ILogger CreateLogger(string categoryName) => this;
        public IDisposable BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception exception, Func<TState, Exception, string> formatter) =>
            lines.Enqueue($"{formatter(state, exception)} {exception}");

        public void Dispose()
        {
        }
    }
}
