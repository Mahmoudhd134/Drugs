using System.Collections.Concurrent;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.Application.Features.Platform.Contract;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace ClinicHub.IntegrationTests.Foundation.TestHost;

/// <summary>Example modules for the clinic's day and the staff: two that keep sessions, two on a staff member's card, one with open work, and an act that needs a PIN.</summary>
public static class ExampleStaffAndDayModules
{
    public const string Booking = "booking";
    public const string Visits = "visits";
    public const string HistoryOnCard = "exampleHistory";
    public const string LateOnCard = "exampleLate";

    public static void Add(IServiceCollection services)
    {
        services.AddSingleton<ExampleSessionBook>();
        services.AddAnnouncer<IClinicSessions, ExampleBookingSessions>(Booking);
        services.AddAnnouncer<IClinicSessions, ExampleVisitSessions>(Visits);

        var seesHistory = new Act { Who = new ActWho.Holds(Permissions.Clinic.AccessHistory), Feature = Feature.Base, Part = Part.Staff };
        // Not in the order of the names
        services.AddAnnouncer<IStaffCard, ExampleLateCard>(LateOnCard, seesHistory);
        services.AddAnnouncer<IStaffCard, ExampleHistoryCard>(HistoryOnCard, seesHistory);
        services.AddAnnouncer<IOpenWork, ExampleOpenWorkThatFails>("exampleOpenWork");

        services.AddTransient<IRequestHandler<ExampleDiscount, Result>, ExampleDiscountHandler>();
    }
}

/// <summary>The sessions the example modules keep, by clinic: none until a test says so, so no other test is touched.</summary>
public sealed class ExampleSessionBook
{
    private readonly ConcurrentDictionary<(string Module, int ClinicId, DateOnly Day), IReadOnlyList<SessionSpan>> kept = new();
    private readonly ConcurrentDictionary<(string Module, int ClinicId), bool> failing = new();

    public void Keep(string module, int clinicId, DateOnly day, params SessionSpan[] sessions) => kept[(module, clinicId, day)] = sessions;

    /// <summary>From now on the module can't answer in this clinic, until told otherwise.</summary>
    public void Fail(string module, int clinicId, bool fails = true) => failing[(module, clinicId)] = fails;

    internal IReadOnlyList<SessionSpan> Read(string module, int clinicId, DateOnly day) =>
        failing.GetValueOrDefault((module, clinicId)) ? throw new InvalidOperationException("The example can't say its sessions.") : kept.GetValueOrDefault((module, clinicId, day), []);
}

public abstract class ExampleSessions(string module, ExampleSessionBook book, ICurrentClinic clinic) : IClinicSessions
{
    public async Task<IReadOnlyList<SessionSpan>> AnnounceAsync(SessionsOn question, CancellationToken cancellationToken) =>
        book.Read(module, (await clinic.GetAsync(cancellationToken)).Id, question.Day);
}

public sealed class ExampleBookingSessions(ExampleSessionBook book, ICurrentClinic clinic) : ExampleSessions(ExampleStaffAndDayModules.Booking, book, clinic);

public sealed class ExampleVisitSessions(ExampleSessionBook book, ICurrentClinic clinic) : ExampleSessions(ExampleStaffAndDayModules.Visits, book, clinic);

/// <summary>"What did they open?" on a staff member's card.</summary>
public sealed class ExampleHistoryCard : IStaffCard
{
    public Task<IReadOnlyList<StaffCardItem>> AnnounceAsync(StaffCardOf question, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<StaffCardItem>>([new StaffCardItem(new Sentence("example.whatTheyOpened"), $"example/{question.StaffId}")]);
}

public sealed class ExampleLateCard : IStaffCard
{
    public Task<IReadOnlyList<StaffCardItem>> AnnounceAsync(StaffCardOf question, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("The example can't say its state.");
}

public sealed class ExampleOpenWorkThatFails : IOpenWork
{
    public Task<IReadOnlyList<OpenWork>> AnnounceAsync(OpenWorkOf question, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("The example can't say what is left.");
}

/// <summary>"A discount of 50 for Ali Hassan": its person confirms it, and only then it writes its row.</summary>
public sealed record ExampleDiscount(string Proof, string Note) : ICommand, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.Cash };
}

public sealed class ExampleDiscountHandler(IPinConfirmation pin, IAppDbContext db, TimeProvider clock) : ICommandHandler<ExampleDiscount>
{
    public async Task<Result> Handle(ExampleDiscount request, CancellationToken cancellationToken)
    {
        var confirmed = await pin.CheckAsync(request.Proof, new Sentence("example.discount", new Dictionary<string, object> { ["amount"] = 50 }), cancellationToken);
        return confirmed.IsSuccess ? await ExampleModules.SaveRowAsync(db, clock, request.Note, cancellationToken) : confirmed;
    }
}
