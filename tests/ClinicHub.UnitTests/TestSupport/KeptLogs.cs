using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace ClinicHub.UnitTests.TestSupport;

/// <summary>What was logged, warnings and up, each with its exception: <c>services.AddSingleton&lt;ILoggerProvider&gt;(logs)</c>.</summary>
internal sealed class KeptLogs : ILoggerProvider, ILogger
{
    private readonly ConcurrentQueue<(LogLevel Level, string Text)> kept = new();

    public IReadOnlyList<string> Warnings => kept.Select(l => l.Text).ToList();
    public IReadOnlyList<string> Errors => kept.Where(l => l.Level >= LogLevel.Error).Select(l => l.Text).ToList();

    public ILogger CreateLogger(string categoryName) => this;
    public IDisposable BeginScope<TState>(TState state) => null;
    public bool IsEnabled(LogLevel logLevel) => true;
    public void Dispose() { }

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception exception, Func<TState, Exception, string> formatter)
    {
        if (logLevel >= LogLevel.Warning) kept.Enqueue((logLevel, $"{formatter(state, exception)} {exception}"));
    }
}
