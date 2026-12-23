using ClinicHub.Api.Shared;
using ClinicHub.Application.Common.Settings;
using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Application.Features.Operations.Temporary;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>Which copy this is: a real one unless it is written, and what doesn't depend on it.</summary>
[Trait("Area", "operations")]
public class DeploymentSettingsTests
{
    /// <summary>The settings files the API ships, copied next to the tests with it.</summary>
    private static DeploymentSettings From(params string[] files)
    {
        var builder = new ConfigurationBuilder().SetBasePath(AppContext.BaseDirectory);
        foreach (var file in files)
            builder.AddJsonFile(file, optional: false);
        return (builder.Build().Get<AppSettings>() ?? new AppSettings()).Deployment;
    }

    [Fact]
    [Trait("Case", "REQ-004")]
    public void A_copy_whose_setting_is_not_written_is_a_real_one()
    {
        From().IsTrialCopy.ShouldBeFalse();
        From("appsettings.json").IsTrialCopy.ShouldBeFalse();
    }

    [Fact]
    [Trait("Case", "REQ-004")]
    public void The_development_settings_make_it_a_trial_copy() =>
        From("appsettings.json", "appsettings.Development.json").IsTrialCopy.ShouldBeTrue();

    [Theory]
    [Trait("Case", "REQ-043")]
    [InlineData(true)]
    [InlineData(false)]
    public async Task There_is_no_backup_yet_in_either_copy(bool isTrial)
    {
        await using var services = new ServiceCollection()
            .AddSingleton(new DeploymentSettings { IsTrialCopy = isTrial })
            .AddScoped<IBackups, TemporaryBackups>()
            .BuildServiceProvider();

        (await services.GetRequiredService<IBackups>().LastAsync()).ShouldBeNull();
    }
}
