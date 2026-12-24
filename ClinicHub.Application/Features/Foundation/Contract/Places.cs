namespace ClinicHub.Application.Features.Foundation.Contract;

/// <summary>A line of the setup page: at most one module per line, and only a setup line. Who sees it is said at its registration.</summary>
public interface ISetupLine : IAnnouncer<NoQuestion, SetupLineState>, IAtSetupLine, ISeenBySome;

/// <param name="State">What it says now ("8 services").</param>
/// <param name="Missing">What is missing, when something is.</param>
public sealed record SetupLineState(Sentence State, Sentence Missing = null);

/// <summary>What is left in the setup before the clinic is handed over.</summary>
public interface ISetupLeft : IAnnouncer<NoQuestion, SetupLeft>, IAtSetupLine;

/// <param name="Opens">The page it opens, below the clinic's address.</param>
public sealed record SetupLeft(Sentence What, string Opens, bool BlocksHandover);

/// <summary>The module's part of the clinic's data download.</summary>
public interface IDownloadPart : IAnnouncer<NoQuestion, DownloadPart>, IByModule;

public sealed record DownloadPart(string FileName, IReadOnlyList<string> Columns, IReadOnlyList<string> Documents, bool HoldsDoctorsWords);

/// <summary>What stays open in a person's name when they are stopped or replaced.</summary>
public interface IOpenWork : IAnnouncer<OpenWorkOf, OpenWork>, IByModule;

public sealed record OpenWorkOf(int StaffId);

public sealed record OpenWork(Sentence What, int Count, string Opens, IReadOnlyList<OpenWorkChoice> Choices);

public enum OpenWorkChoice
{
    Move,
    Cancel,
    Leave,
}

/// <summary>The fields a printed paper can hold.</summary>
public interface IPaperFields : IAnnouncer<NoQuestion, PaperField>, IByModule;

/// <param name="Name">In the clinic's words.</param>
/// <param name="EmptyWhen">When it is left empty.</param>
public sealed record PaperField(string Key, Sentence Name, Sentence Example, Sentence EmptyWhen);

/// <summary>What is worth a look by the owner on a day.</summary>
public interface IWorthALook : IAnnouncer<WorthALookOn, WorthALook>, IByModule;

public sealed record WorthALookOn(DateOnly Day);

public sealed record WorthALook(Sentence What, DateOnly Day, string Who, string Opens, bool IsMoney);

/// <summary>
/// Where a thing of another module is used (<see cref="IStopping"/> asks it):
/// <c>services.AddAnnouncer&lt;IUsedIn, BookingUses&gt;("booking")</c>. Not used: an empty list.
/// </summary>
public interface IUsedIn : IAnnouncer<Subject, Use>, IByModule;

/// <param name="What">Where it is used ("in coming bookings").</param>
/// <param name="Count">How many times.</param>
/// <param name="Blocks">While this is there, the thing can't be stopped.</param>
public sealed record Use(Sentence What, int Count, bool Blocks);

/// <summary>What is copied with a whole setup.</summary>
public interface ICopiedSetup : IAnnouncer<NoQuestion, CopiedSetup>, IByModule;

/// <param name="RefersTo">The kinds of other modules it points to: the copies point to each other, not to the originals.</param>
public sealed record CopiedSetup(string Kind, IReadOnlyList<string> RefersTo, IReadOnlyList<string> NotCopied);
