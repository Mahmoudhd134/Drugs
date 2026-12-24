using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace ClinicHub.Api.Shared;

/// <summary>
/// The background rounds' SQL isn't logged at Information: a few commands every minute, for as long as the application runs, would hide the rest. In code, so
/// it holds whatever the server's settings file says. Requests log as the settings say, and so do warnings and errors of a round.
/// </summary>
public static class BackgroundLogs
{
    private static readonly AsyncLocal<bool> InRound = new();

    /// <summary>For the rest of the calling flow.</summary>
    internal static void EnterRound() => InRound.Value = true;

    /// <summary>Each filter rule of the settings goes on choosing as before, and lets that SQL through no more.</summary>
    public static IServiceCollection AddQuietBackgroundLogs(this IServiceCollection services) =>
        services.PostConfigure<LoggerFilterOptions>(options =>
        {
            var rules = options.Rules.ToList();
            options.Rules.Clear();
            // First, so any other rule wins over it: what applies when none matches
            options.Rules.Add(Quiet(new LoggerFilterRule(null, null, options.MinLevel, null)));
            foreach (var rule in rules)
                options.Rules.Add(Quiet(rule));
        });

    private static LoggerFilterRule Quiet(LoggerFilterRule rule) =>
        new(rule.ProviderName, rule.CategoryName, rule.LogLevel, (provider, category, level) =>
            (rule.Filter is null || rule.Filter(provider, category, level))
            && !(InRound.Value && level == LogLevel.Information && category == DbLoggerCategory.Database.Command.Name));
}
