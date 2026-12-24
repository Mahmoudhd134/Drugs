using System.Collections.Concurrent;
using System.Reflection;
using ClinicHub.Api.Controllers;
using ClinicHub.Api.Features.Identity;
using ClinicHub.Api.Errors;
using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Places;
using ClinicHub.Domain.Foundation;
using ClinicHub.Infrastructure.Database;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ApplicationParts;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ClinicHub.IntegrationTests.Foundation.TestHost;

/// <summary>
/// The example modules ("Services and prices", "Forms", "Printouts") and a few commands with acts, in a test app only. Each
/// uses the foundation as a module does: through its contract. MediatR scans only the Application assembly, so they are registered here.
/// </summary>
public static class ExampleModules
{
    public static void Add(IServiceCollection services)
    {
        // Who asks: the scope's caller when a test set one, else the request's token
        services.AddScoped<CallerOfTheScope>();
        services.AddScoped<CurrentUser>();
        services.Replace(ServiceDescriptor.Scoped<ICurrentUser>(p =>
            (ICurrentUser)p.GetRequiredService<CallerOfTheScope>().Caller ?? p.GetRequiredService<CurrentUser>()));

        // Not in the order of the page
        services.AddAnnouncer<ISetupLine, ExamplePrintoutsLine>(Part.Printouts, SeenBy(Permissions.Prescriptions.Create));
        services.AddAnnouncer<ISetupLine, ExampleFormsLine>(Part.Forms, SeenBy(Permissions.Clinic.Details));
        services.AddAnnouncer<ISetupLine, ExampleServicesLine>(Part.Services, SeenBy(Permissions.Clinic.ServicePrices));
        services.AddScoped<IWorkingPoint, ExampleQueueOrder>();

        services.AddTransient<IRequestHandler<ExampleBook, Result>, ExampleBookHandler>();
        services.AddScoped<IValidator<ExampleBook>, ExampleBookValidator>();
        services.AddTransient<IRequestHandler<ExampleBookFromInside, Result>, ExampleBookFromInsideHandler>();
        services.AddTransient<IRequestHandler<ExampleChangePrice, Result>, ExampleChangePriceHandler>();
        services.AddTransient<IRequestHandler<ExampleOpenFile, Result<string>>, ExampleOpenFileHandler>();
        services.AddTransient<IRequestHandler<ExampleRun, Result>, ExampleWorkHandler<ExampleRun>>();
        services.AddTransient<IRequestHandler<ExampleLimited, Result>, ExampleWorkHandler<ExampleLimited>>();
        services.AddTransient<IRequestHandler<ExampleOnPatientData, Result>, ExampleWorkHandler<ExampleOnPatientData>>();
        services.AddTransient<IRequestHandler<ExampleForTheSystemToo, Result>, ExampleWorkHandler<ExampleForTheSystemToo>>();
        services.AddTransient<IRequestHandler<ExampleOfTheSystem, Result>, ExampleWorkHandler<ExampleOfTheSystem>>();
        services.AddTransient<IRequestHandler<ExampleLimitedQuery, Result<string>>, ExampleLimitedQueryHandler>();
        services.AddTransient<IRequestHandler<ExampleForgetsItsLimit, Result>, ExampleForgetsItsLimitHandler>();
        services.AddTransient<IRequestHandler<ExampleSystemOverHttp, Result>, ExampleSystemOverHttpHandler>();
        services.AddSingleton<ExampleEndedApprovals>();
        ExampleStaffAndDayModules.Add(services);
        services.AddTransient<INotificationHandler<ApprovalEnded>, ExampleHearsApprovals>();
        services.AddMvcCore().ConfigureApplicationPartManager(manager => manager.ApplicationParts.Add(new ExamplePart()));
    }

    /// <summary>Each line has readers of its own, so a test can tell who sees which: also who may not hear that one failed.</summary>
    private static Act SeenBy(string permission) => new() { Who = new ActWho.Holds(permission), Feature = Feature.Base, Part = Part.Setup };

    /// <summary>This one controller, not the other test controllers of the assembly.</summary>
    private sealed class ExamplePart : ApplicationPart, IApplicationPartTypeProvider
    {
        public override string Name => nameof(ExampleModules);
        public IEnumerable<TypeInfo> Types => [typeof(ExampleBookingController).GetTypeInfo()];
    }

    /// <summary>The example's own row, of a kind nobody else writes.</summary>
    public const string Kind = "example";

    public static FoundationEntry Row(string subject, TimeProvider clock) =>
        new() { Kind = Kind, Subject = subject, At = clock.GetUtcNow().UtcDateTime, Data = "{}" };

    public static async Task<Result> SaveRowAsync(IAppDbContext db, TimeProvider clock, string subject, CancellationToken cancellationToken = default)
    {
        db.FoundationEntries.Add(Row(subject, clock));
        await db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public static Task<Result> SaveRowAsync(IServiceProvider services, string subject) =>
        SaveRowAsync(services.GetRequiredService<IAppDbContext>(), services.GetRequiredService<TimeProvider>(), subject);
}

public sealed class CallerOfTheScope
{
    public Caller Caller { get; set; }
}

// ---- Acts ----

/// <summary>"Books, moves and cancels": writes a row of its own.</summary>
public sealed record ExampleBook(string Note) : ICommand, IHasAct
{
    public static Act Act { get; } = new() { Who = new ActWho.Holds(Permissions.Bookings.Edit), Feature = Feature.Base, Part = Part.DayList };
}

public sealed class ExampleBookValidator : AbstractValidator<ExampleBook>
{
    public ExampleBookValidator() => RuleFor(x => x.Note).NotEmpty();
}

public sealed class ExampleBookHandler(IAppDbContext db, TimeProvider clock) : ICommandHandler<ExampleBook>
{
    public async Task<Result> Handle(ExampleBook request, CancellationToken cancellationToken)
    {
        db.FoundationEntries.Add(ExampleModules.Row(request.Note, clock));
        await db.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }
}

/// <summary>Declares nothing itself and sends the other from its handler, as background work or another command does.</summary>
public sealed record ExampleBookFromInside(string Note) : ICommand;

public sealed class ExampleBookFromInsideHandler(ISender sender) : ICommandHandler<ExampleBookFromInside>
{
    public Task<Result> Handle(ExampleBookFromInside request, CancellationToken cancellationToken) => sender.Send(new ExampleBook(request.Note), cancellationToken);
}

/// <summary>No clinic policy on it: whatever refuses is the act's own check.</summary>
[Authorize]
[Route("api/v1/test/example-bookings")]
public sealed class ExampleBookingController(ISender sender) : BaseApiController
{
    public const string Path = "/api/v1/test/example-bookings";

    public const string ForgetsPath = Path + "/forgets";
    public const string SystemPath = Path + "/system";

    [HttpPost("forgets")]
    public async Task<ActionResult> Forget(CancellationToken cancellationToken) => (await sender.Send(new ExampleForgetsItsLimit(), cancellationToken)).ToNoContent();

    [HttpPost("system")]
    public async Task<ActionResult> AsTheSystem(CancellationToken cancellationToken) => (await sender.Send(new ExampleSystemOverHttp(), cancellationToken)).ToNoContent();

    [HttpPost]
    public async Task<ActionResult> Book(ExampleBook command, CancellationToken cancellationToken) => (await sender.Send(command, cancellationToken)).ToNoContent();
}

/// <summary>Commands that run what a test gives them, through the application's own pipeline; each with the act its name says.</summary>
public interface IExampleWork : IRequest<Result>
{
    Func<IServiceProvider, Task<Result>> Work { get; }
}

public sealed class ExampleWorkHandler<TCommand>(IServiceProvider services) : IRequestHandler<TCommand, Result> where TCommand : IExampleWork
{
    public Task<Result> Handle(TCommand request, CancellationToken cancellationToken) => request.Work(services);
}

/// <summary>Declares no act.</summary>
public sealed record ExampleRun(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleWork;

/// <summary>Whoever reads visits, their own only until they read every doctor's.</summary>
public sealed record ExampleLimited(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleWork, IHasAct
{
    public static Act Act { get; } = new()
    {
        Who = new ActWho.Holds(Permissions.Visits.Read), Own = new OwnOnly(Permissions.Visits.AllDoctors), Feature = Feature.Base, Part = Part.Patients,
    };
}

public sealed record ExampleLimitedQuery(Func<IServiceProvider, string> Read) : IQuery<string>, IHasAct
{
    public static Act Act => ExampleLimited.Act;
}

public sealed class ExampleLimitedQueryHandler(IServiceProvider services) : IQueryHandler<ExampleLimitedQuery, string>
{
    public Task<Result<string>> Handle(ExampleLimitedQuery request, CancellationToken cancellationToken) => Task.FromResult<Result<string>>(request.Read(services));
}

public sealed record ExampleOnPatientData(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleWork, IHasAct
{
    public static Act Act => ExampleOpenFile.Act;
}

public sealed record ExampleForTheSystemToo(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleWork, IHasAct
{
    public static Act Act => ExampleBook.Act with { SystemToo = true };
}

public sealed record ExampleOfTheSystem(Func<IServiceProvider, Task<Result>> Work) : ICommand, IExampleWork, IHasAct
{
    public static Act Act => ExampleBook.Act with { Who = new ActWho.TheSystem() };
}

/// <summary>Limited, writes a row and never asks for its limit.</summary>
public sealed record ExampleForgetsItsLimit : ICommand, IHasAct
{
    public static Act Act => ExampleLimited.Act;
}

public sealed class ExampleForgetsItsLimitHandler(IAppDbContext db, TimeProvider clock) : ICommandHandler<ExampleForgetsItsLimit>
{
    public Task<Result> Handle(ExampleForgetsItsLimit request, CancellationToken cancellationToken) => ExampleModules.SaveRowAsync(db, clock, "forgot its limit", cancellationToken);
}

public sealed record ExampleSystemOverHttp : ICommand, IHasAct
{
    public static Act Act => ExampleOfTheSystem.Act;
}

public sealed class ExampleSystemOverHttpHandler(IAppDbContext db, TimeProvider clock) : ICommandHandler<ExampleSystemOverHttp>
{
    public Task<Result> Handle(ExampleSystemOverHttp request, CancellationToken cancellationToken) => ExampleModules.SaveRowAsync(db, clock, "as the system", cancellationToken);
}

// ---- Places ----

/// <summary>Says the names of the clinic's staff, read through the filtered context.</summary>
public abstract class ExampleStaffLine(IAppDbContext db) : ISetupLine
{
    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        var names = await db.Staff.OrderBy(s => s.Id).Select(s => s.FullName).ToListAsync(cancellationToken);
        return [new SetupLineState(new Sentence("example.names", new Dictionary<string, object> { ["names"] = string.Join(", ", names) }))];
    }
}

public sealed class ExampleServicesLine(IAppDbContext db) : ExampleStaffLine(db);

public sealed class ExamplePrintoutsLine(IAppDbContext db) : ExampleStaffLine(db);

/// <summary>Always fails, on the database itself, on the request's own context, after it added something of its own.</summary>
public sealed class ExampleFormsLine(AppDbContext db, TimeProvider clock) : ISetupLine
{
    public const string MissingTable = "ExampleTableThatIsMissing";
    public const string Added = "added by the line that fails";

    /// <summary>It catches its own failed query and answers as if all were well.</summary>
    public static readonly AsyncLocal<bool> HidesItsFailure = new();

    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        db.FoundationEntries.Add(ExampleModules.Row(Added, clock));
        try
        {
            await db.Database.ExecuteSqlRawAsync($"DELETE FROM \"{MissingTable}\"", cancellationToken);
        }
        catch (Exception) when (HidesItsFailure.Value)
        {
            // What a careless module does
        }
        return [];
    }
}

// ---- Mechanisms ----

public sealed class ExampleQueueOrder : IWorkingPoint
{
    public const string Key = "exampleBooking.queueOrder";
    public WorkingPoint Point { get; } = new(Key, [Way("byTime"), Way("byArrival")], "byArrival");
    private static WayOfWorking Way(string key) => new(key, new Sentence($"example.{key}.name"), new Sentence($"example.{key}.result"));
}

public enum ExampleEnd
{
    Succeed,
    Fail,
    Throw,
}

/// <summary>Changes something of its own and tells the four mechanisms that keep what they are told, then ends as asked.</summary>
public sealed record ExampleChangePrice(string Subject, ExampleEnd End = ExampleEnd.Succeed) : ICommand;

public sealed class ExampleChangePriceHandler(IAppDbContext db, TimeProvider clock, IChangeLog changes, IAccessLog accesses, IWaitingForYou waiting, IApprovals approvals)
    : ICommandHandler<ExampleChangePrice>
{
    public async Task<Result> Handle(ExampleChangePrice request, CancellationToken cancellationToken)
    {
        db.FoundationEntries.Add(ExampleModules.Row(request.Subject, clock));
        await db.SaveChangesAsync(cancellationToken);
        Result[] told =
        [
            await changes.AddAsync(new SettingChange(Part.Services, Of(request.Subject), new Sentence("example.priceChanged"), [new ChangedValue(null, "300", "350")]), cancellationToken),
            await accesses.AddAsync(new PatientAccess(null, PatientPart.Of(ExamplePart.Notes), PatientAccessKind.Opened), cancellationToken),
            await waiting.AddAsync(Waiting(request.Subject), cancellationToken),
            await approvals.AskAsync(Approval(request.Subject), cancellationToken),
        ];
        if (request.End == ExampleEnd.Throw) throw new InvalidOperationException("The example command throws.");
        return told.FirstOrDefault(r => !r.IsSuccess) ?? (request.End == ExampleEnd.Fail ? CommonErrors.Conflict : Result.Success());
    }

    public static Subject Of(string id) => new("examples", id);

    public static WaitingItem Waiting(string id) =>
        new(Of(id), new Sentence("example.waiting"), Permissions.Clinic.ServicePrices, [], null, IsUrgent: false, "setup/services");

    public static ApprovalRequest Approval(string id, string to = "350") =>
        new(Of(id), new Sentence("example.approval"), "300", to, "A new lens", new Sentence("example.untilThen"), Permissions.Clinic.ServicePrices);
}

/// <summary>What the example module heard of approvals that ended, each with the state it read then.</summary>
public sealed class ExampleEndedApprovals
{
    private readonly ConcurrentQueue<(ApprovalEnded Ended, ApprovalState State)> heard = new();

    public void Add(ApprovalEnded ended, ApprovalState state) => heard.Enqueue((ended, state));

    public List<(ApprovalEnded Ended, ApprovalState State)> Of(params long[] ids) => heard.Where(h => ids.Contains(h.Ended.Id)).ToList();
}

public sealed class ExampleHearsApprovals(ExampleEndedApprovals heard, IApprovals approvals) : INotificationHandler<ApprovalEnded>
{
    public async Task Handle(ApprovalEnded notification, CancellationToken cancellationToken) =>
        heard.Add(notification, (await approvals.GetAsync(notification.Id, cancellationToken)).Data.State);
}

/// <summary>What the example module may open of a patient.</summary>
public enum ExamplePart
{
    File,
    Notes,
}

/// <summary>Opens a patient's data: writes its access line first, as every such act must.</summary>
public sealed record ExampleOpenFile(int PatientId) : IQuery<string>, IHasAct
{
    public const string Contents = "The patient's file";

    public static Act Act { get; } = new() { Who = new ActWho.Holds(Permissions.Patients.List), Feature = Feature.Base, Part = Part.Patients, OpensPatientData = true };
}

public sealed class ExampleOpenFileHandler(IAccessLog log) : IQueryHandler<ExampleOpenFile, string>
{
    public async Task<Result<string>> Handle(ExampleOpenFile request, CancellationToken cancellationToken)
    {
        var logged = await log.AddAsync(new PatientAccess(request.PatientId, PatientPart.Of(ExamplePart.File), PatientAccessKind.Opened), cancellationToken);
        return logged.IsSuccess ? ExampleOpenFile.Contents : logged.Error;
    }
}
