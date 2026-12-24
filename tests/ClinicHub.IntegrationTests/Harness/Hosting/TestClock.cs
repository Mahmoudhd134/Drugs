namespace ClinicHub.IntegrationTests.Harness.Hosting;

/// <summary>
/// The app's <see cref="TimeProvider"/> in tests: a <b>frozen</b> wall clock. <see cref="Reset"/> (before every test,
/// <see cref="AppFixture"/>) sets it to the real time (whole seconds); after that it only moves when a test calls
/// <see cref="Advance"/> (never a sleep). Everything the app dates follows it: <c>CreatedAt</c>/<c>UpdatedAt</c> (save
/// interceptor), OTP expiry and limits, sessions, refresh grace, clinic delete, token <c>iat</c>/<c>nbf</c>/<c>exp</c>
/// and their check by JwtBearer (<see cref="ClinicHubFactory"/>). So "advance 60 s" is exactly 60 s for every
/// comparison, and an exact boundary (<c>&gt;</c> against <c>&gt;=</c>) is testable.
/// <para>
/// Elapsed time (<see cref="GetTimestamp"/>) is the real one and every advance on top. A timer (<see cref="CreateTimer"/>) ends in real
/// time too, or at once when a test moves the clock past its time: a limit of 5 minutes, the next round. The access cache dates its entries with its own
/// <see cref="CacheClock"/> (real time plus this clock's advance), and its in-memory expiry (30 s) is real time.
/// </para>
/// </summary>
public sealed class TestClock : TimeProvider
{
    private readonly object sync = new();
    private DateTimeOffset start;
    private DateTimeOffset now;
    /// <summary>By every test so far: elapsed time never goes back.</summary>
    private TimeSpan advanced;
    private readonly HashSet<Timer> timers = [];

    public TestClock() => Reset();

    /// <summary>How far the clock was moved since the last <see cref="Reset"/>.</summary>
    public TimeSpan Offset
    {
        get
        {
            lock (sync)
                return now - start;
        }
    }

    public override DateTimeOffset GetUtcNow()
    {
        lock (sync)
            return now;
    }

    public override long GetTimestamp()
    {
        lock (sync)
            return System.GetTimestamp() + (long)(advanced.TotalSeconds * TimestampFrequency);
    }

    /// <summary>Moves the app's time forward (only forward: the app never sees time go back inside a test).</summary>
    public void Advance(TimeSpan by)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(by, TimeSpan.Zero);
        List<Timer> due;
        lock (sync)
        {
            now += by;
            advanced += by;
            due = timers.Where(t => t.Due <= now).ToList();
        }
        // Outside the lock: what waited may ask for the time
        foreach (var timer in due)
            timer.EndNow();
    }

    public override ITimer CreateTimer(TimerCallback callback, object state, TimeSpan dueTime, TimeSpan period)
    {
        var timer = new Timer(this, callback, state);
        timer.Change(dueTime, period);
        return timer;
    }

    /// <summary>
    /// Back to the real time, frozen there (between tests). Whole seconds: a stamp read back from PostgreSQL
    /// (microseconds) and a token time (<c>iat</c>/<c>exp</c>, seconds) then equal the clock exactly.
    /// </summary>
    public void Reset()
    {
        var real = System.GetUtcNow();
        lock (sync)
            start = now = new DateTimeOffset(real.Ticks - real.Ticks % TimeSpan.TicksPerSecond, TimeSpan.Zero);
    }

    private sealed class Timer : ITimer
    {
        private readonly TestClock clock;
        private readonly ITimer real;
        private TimeSpan period;

        public Timer(TestClock clock, TimerCallback callback, object state)
        {
            this.clock = clock;
            real = System.CreateTimer(given =>
            {
                lock (clock.sync)
                    Due = period > TimeSpan.Zero ? clock.now + period : null;
                callback(given);
            }, state, Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
        }

        /// <summary>On the test clock. Null: it isn't set.</summary>
        public DateTimeOffset? Due { get; private set; }

        public bool Change(TimeSpan dueTime, TimeSpan period)
        {
            lock (clock.sync)
            {
                this.period = period;
                Due = dueTime == Timeout.InfiniteTimeSpan ? null : clock.now + dueTime;
                clock.timers.Add(this);
            }
            return real.Change(dueTime, period);
        }

        public void EndNow()
        {
            lock (clock.sync)
                Due = period > TimeSpan.Zero ? clock.now + period : null;
            real.Change(TimeSpan.Zero, period);
        }

        public void Dispose()
        {
            lock (clock.sync)
                clock.timers.Remove(this);
            real.Dispose();
        }

        public ValueTask DisposeAsync()
        {
            Dispose();
            return ValueTask.CompletedTask;
        }
    }
}
