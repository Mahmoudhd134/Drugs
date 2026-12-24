using ClinicHub.Application.Common.Abstractions;
using ClinicHub.Application.Features.Access.Contract;

namespace ClinicHub.Application.Features.Access.Authorization;

/// <summary>Scoped: one request, not thread safe.</summary>
internal sealed class RunningActs(ICurrentUser currentUser) : IRunningAct, IRunningActs, IRolledBack
{
    private sealed class Entry(string request, Act act, int? limitedTo, Action end) : IDisposable
    {
        public string Request => request;
        public Act Act => act;
        public int? LimitedTo => limitedTo;
        public bool LimitRead { get; set; }
        public bool AccessLineSaved { get; set; }
        public void Dispose() => end();
    }

    private readonly Stack<Entry> running = new();

    public IDisposable Begin(string request, Act act, bool isLimited)
    {
        var limitedTo = isLimited
            ? currentUser.StaffId ?? throw new InvalidOperationException($"{request} is limited to the person's own, and its caller is no staff member.")
            : (int?)null;
        var entry = new Entry(request, act, limitedTo, () => running.Pop());
        running.Push(entry);
        return entry;
    }

    public void HandlerStarts()
    {
        var entry = running.Peek();
        entry.LimitRead = false;
        entry.AccessLineSaved = false;
    }

    public void HandlerSucceeded()
    {
        var entry = running.Peek();
        if (entry is { LimitedTo: not null, LimitRead: false })
            throw new InvalidOperationException(
                $"{entry.Request} was allowed for the person's own only and never asked for its limit ({nameof(IRunningAct)}.{nameof(IRunningAct.LimitedTo)}).");
        if (entry is { Act.OpensPatientData: true, AccessLineSaved: false })
            throw new InvalidOperationException($"{entry.Request} opened patient data and saved no access line (IAccessLog).");
        // Only now: the line of one that failed is rolled back with it
        if (entry.AccessLineSaved && running.Skip(1).FirstOrDefault() is { } outer)
            outer.AccessLineSaved = true;
    }

    public int? LimitedTo()
    {
        if (!running.TryPeek(out var entry) || entry.Act is null)
            throw new InvalidOperationException($"No act runs here: {entry?.Request ?? "nothing sent"} declares none ({nameof(IHasAct)}).");
        entry.LimitRead = true;
        return entry.LimitedTo;
    }

    public void AccessLineSaved()
    {
        if (running.TryPeek(out var entry))
            entry.AccessLineSaved = true;
    }

    /// <summary>A line that is rolled back doesn't count.</summary>
    public Action Remember()
    {
        var before = running.Select(entry => (Entry: entry, entry.AccessLineSaved)).ToList();
        return () => before.ForEach(b => b.Entry.AccessLineSaved = b.AccessLineSaved);
    }
}
