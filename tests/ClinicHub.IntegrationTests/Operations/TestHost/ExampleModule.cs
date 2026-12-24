using System.Collections.Concurrent;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Operations.Contract;
using MediatR;

namespace ClinicHub.IntegrationTests.Operations.TestHost;

/// <summary>A command that runs what the test gives it, through the app's own pipeline (its transaction included).</summary>
public sealed record ExampleCommand(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleCommand;

/// <summary>The same, committed also when its result is a failure.</summary>
public sealed record ExampleCommandThatCommitsAnyway(Func<IServiceProvider, Task<Result>> Work) : ICommand, ICommitOnFailure, IExampleCommand;

/// <summary>The same, for the application itself alone.</summary>
public sealed record ExampleCommandOfTheSystem(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleCommand, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.TheSystem(), Feature = Feature.Base, Part = Part.DayList };
}

public interface IExampleCommand : IRequest<Result>
{
    Func<IServiceProvider, Task<Result>> Work { get; }
}

public sealed class ExampleCommandHandler<TCommand>(IServiceProvider services) : IRequestHandler<TCommand, Result> where TCommand : IExampleCommand
{
    public Task<Result> Handle(TCommand request, CancellationToken cancellationToken) => request.Work(services);
}

/// <summary>What the example module's timed work does for each subject, and what ran. By subject, since a class shares its database.</summary>
public sealed class ExampleWorks
{
    public const string Name = "examples.remind";

    private readonly ConcurrentQueue<string> runs = new();
    private readonly ConcurrentDictionary<string, Func<IServiceProvider, Task<Result>>> doing = new();
    private readonly ConcurrentDictionary<string, bool> notNeeded = new();
    private readonly ConcurrentDictionary<string, CancellationToken> tokens = new();

    public void When(string subject, Func<IServiceProvider, Task> run) => WhenItGives(subject, async services =>
    {
        await run(services);
        return Result.Success();
    });

    public void WhenItGives(string subject, Func<IServiceProvider, Task<Result>> run) => doing[subject] = run;

    public void NoLongerNeeds(string subject) => notNeeded[subject] = true;

    public int RunsOf(string subject) => runs.Count(s => s == subject);

    /// <summary>The runs of these subjects, in order.</summary>
    public List<string> RunsAmong(params string[] subjects) => runs.Where(subjects.Contains).ToList();

    /// <summary>Asked whether it is still needed, it throws.</summary>
    public void CannotSayIfNeeded(string subject) => notNeeded[subject] = false;

    public bool IsNeeded(string subject) => !notNeeded.TryGetValue(subject, out var says) || (says ? false : throw new InvalidOperationException("example fault"));

    /// <summary>The token its run got.</summary>
    public CancellationToken TokenOf(string subject) => tokens[subject];

    public Task<Result> RunAsync(string subject, IServiceProvider services, CancellationToken cancellationToken)
    {
        tokens[subject] = cancellationToken;
        runs.Enqueue(subject);
        return doing.TryGetValue(subject, out var run) ? run(services) : Task.FromResult(Result.Success());
    }
}

public sealed class ExampleWork(ExampleWorks works, IServiceProvider services) : ITimedWork
{
    public string Name => ExampleWorks.Name;

    public Task<bool> IsStillNeededAsync(string subject, CancellationToken cancellationToken) => Task.FromResult(works.IsNeeded(subject));

    public Task<Result> RunAsync(string subject, CancellationToken cancellationToken) => works.RunAsync(subject, services, cancellationToken);
}

/// <summary>A module whose work can't be built.</summary>
public sealed class ExampleBrokenWork : ITimedWork
{
    public const string WorkName = "examples.broken";

    public ExampleBrokenWork() => throw new InvalidOperationException("example fault");

    public string Name => WorkName;
    public Task<bool> IsStillNeededAsync(string subject, CancellationToken cancellationToken) => Task.FromResult(true);
    public Task<Result> RunAsync(string subject, CancellationToken cancellationToken) => Task.FromResult(Result.Success());
}

/// <summary>An example company: takes every message and never says that one arrived, unless it breaks with <paramref name="fault"/>.</summary>
public sealed class ExampleCarrier(Exception fault = null) : ICarrier
{
    private readonly ConcurrentQueue<(string Phone, string Text)> carried = new();

    public IReadOnlyList<(string Phone, string Text)> Carried => carried.ToList();

    /// <summary>What happens once it has taken a message.</summary>
    public Func<CancellationToken, Task<SendAnswer>> Then { get; set; }

    public Task<SendAnswer> CarryAsync(string phone, string text, CancellationToken cancellationToken)
    {
        carried.Enqueue((phone, text));
        if (Then is { } then)
            return then(cancellationToken);
        return fault is null ? Task.FromResult(new SendAnswer(SendState.Sent)) : Task.FromException<SendAnswer>(fault);
    }
}
