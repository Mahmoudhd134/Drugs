namespace ClinicHub.UnitTests.TestSupport;

/// <summary>
/// A clock that moves only when told to, its timers included: a limit of 30 seconds passes with <see cref="Advance"/>, in no real time.
/// Wait for <see cref="TimerWithinAsync"/> first, or the clock may move before the limit is set.
/// </summary>
public sealed class ManualClock(DateTimeOffset start) : TimeProvider
{
    private readonly object sync = new();
    private readonly List<ManualTimer> timers = [];
    private readonly List<(TimeSpan Within, TaskCompletionSource Set)> waiting = [];
    private DateTimeOffset now = start;
    private int created;

    public override long TimestampFrequency => TimeSpan.TicksPerSecond;

    public override long GetTimestamp() => GetUtcNow().UtcTicks;

    public override DateTimeOffset GetUtcNow()
    {
        lock (sync)
            return now;
    }

    public void Advance(TimeSpan by)
    {
        List<ManualTimer> due;
        lock (sync)
        {
            now += by;
            due = timers.Where(t => t.Due <= now).ToList();
            foreach (var timer in due)
                timer.Due = timer.Period > TimeSpan.Zero ? now + timer.Period : null;
        }
        foreach (var timer in due)
            timer.Fire();
    }

    /// <summary>Completes when a timer is set to end within <paramref name="span"/>.</summary>
    public Task TimerWithinAsync(TimeSpan span)
    {
        lock (sync)
        {
            if (timers.Any(t => t.Due <= now + span))
                return Task.CompletedTask;
            var set = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            waiting.Add((span, set));
            return set.Task;
        }
    }

    /// <summary>How many timers there were in all, and how many still wait.</summary>
    public (int All, int Waiting) Timers
    {
        get
        {
            lock (sync)
                return (created, timers.Count);
        }
    }

    public override ITimer CreateTimer(TimerCallback callback, object state, TimeSpan dueTime, TimeSpan period)
    {
        lock (sync)
            created++;
        var timer = new ManualTimer(this, callback, state);
        timer.Change(dueTime, period);
        return timer;
    }

    private sealed class ManualTimer(ManualClock clock, TimerCallback callback, object state) : ITimer
    {
        public DateTimeOffset? Due { get; set; }
        public TimeSpan Period { get; private set; }

        public void Fire() => callback(state);

        public bool Change(TimeSpan dueTime, TimeSpan period)
        {
            lock (clock.sync)
            {
                clock.timers.Remove(this);
                Period = period;
                Due = dueTime == Timeout.InfiniteTimeSpan ? null : clock.now + dueTime;
                if (Due is null)
                    return true;
                clock.timers.Add(this);
                foreach (var (_, set) in clock.waiting.Where(w => Due <= clock.now + w.Within))
                    set.TrySetResult();
            }
            if (dueTime == TimeSpan.Zero)
                clock.Advance(TimeSpan.Zero);
            return true;
        }

        public void Dispose()
        {
            lock (clock.sync)
                clock.timers.Remove(this);
        }

        public ValueTask DisposeAsync()
        {
            Dispose();
            return ValueTask.CompletedTask;
        }
    }
}
