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
        services.AddScoped<ISetupLine, ExamplePrintoutsLine>();
        services.AddScoped<ISetupLine, ExampleFormsLine>();
        services.AddScoped<ISetupLine, ExampleServicesLine>();
        services.AddScoped<IWorkingPoint, ExampleQueueOrder>();

        services.AddTransient<IRequestHandler<ExampleBook, Result>, ExampleBookHandler>();
        services.AddScoped<IValidator<ExampleBook>, ExampleBookValidator>();
        services.AddTransient<IRequestHandler<ExampleBookFromInside, Result>, ExampleBookFromInsideHandler>();
        services.AddTransient<IRequestHandler<ExampleChangePrice, Result>, ExampleChangePriceHandler>();
        services.AddTransient<IRequestHandler<ExampleOpenFile, Result<string>>, ExampleOpenFileHandler>();
        services.AddMvcCore().ConfigureApplicationPartManager(manager => manager.ApplicationParts.Add(new ExamplePart()));
    }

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

    [HttpPost]
    public async Task<ActionResult> Book(ExampleBook command, CancellationToken cancellationToken) => (await sender.Send(command, cancellationToken)).ToNoContent();
}

// ---- Places ----

/// <summary>Says the names of the clinic's staff, read through the filtered context.</summary>
public abstract class ExampleStaffLine(Part line, IAppDbContext db) : ISetupLine
{
    public Part Line => line;

    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        var names = await db.Staff.OrderBy(s => s.Id).Select(s => s.FullName).ToListAsync(cancellationToken);
        return [new SetupLineState(new Sentence("example.names", new Dictionary<string, object> { ["names"] = string.Join(", ", names) }))];
    }
}

public sealed class ExampleServicesLine(IAppDbContext db) : ExampleStaffLine(Part.Services, db);

public sealed class ExamplePrintoutsLine(IAppDbContext db) : ExampleStaffLine(Part.Printouts, db);

/// <summary>Always fails, on the database itself, on the request's own context.</summary>
public sealed class ExampleFormsLine(AppDbContext db) : ISetupLine
{
    public const string MissingTable = "ExampleTableThatIsMissing";

    public Part Line => Part.Forms;

    public async Task<IReadOnlyList<SetupLineState>> AnnounceAsync(NoQuestion question, CancellationToken cancellationToken)
    {
        await db.Database.ExecuteSqlRawAsync($"DELETE FROM \"{MissingTable}\"", cancellationToken);
        return [];
    }
}

// ---- Mechanisms ----

public sealed class ExampleQueueOrder : IWorkingPoint
{
    public const string Key = "exampleBooking.queueOrder";
    public WorkingPoint Point { get; } = new(Key, ["byTime", "byArrival"], "byArrival");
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
            await changes.AddAsync(new SettingChange(Part.Services, request.Subject, new Sentence("example.priceChanged"), "300", "350"), cancellationToken),
            await accesses.AddAsync(new PatientAccess(null, "example", PatientAccessKind.Opened), cancellationToken),
            await waiting.AddAsync(Waiting(request.Subject), cancellationToken),
            await approvals.AskAsync(Approval(request.Subject), cancellationToken),
        ];
        if (request.End == ExampleEnd.Throw) throw new InvalidOperationException("The example command throws.");
        return told.FirstOrDefault(r => !r.IsSuccess) ?? (request.End == ExampleEnd.Fail ? CommonErrors.Conflict : Result.Success());
    }

    public static WaitingItem Waiting(string subject) =>
        new(subject, new Sentence("example.waiting"), Permissions.Clinic.ServicePrices, [], null, IsUrgent: false, "setup/services");

    public static ApprovalRequest Approval(string subject) => new(subject, new Sentence("example.approval"), "300", "350", Permissions.Clinic.ServicePrices);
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
        var logged = await log.AddAsync(new PatientAccess(request.PatientId, "file", PatientAccessKind.Opened), cancellationToken);
        return logged.IsSuccess ? ExampleOpenFile.Contents : logged.Error;
    }
}
