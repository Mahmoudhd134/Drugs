using System.Net;
using System.Net.Http.Headers;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Days;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>The clinic's day by HTTP. Which day it is, night by night: ClinicDayTests (unit).</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class ClinicDayRouteTests(FoundationAppFixture app) : FoundationTest(app)
{
    private const string Route = "/api/v1/clinic-day";
    private static readonly TimeZoneInfo Cairo = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo");

    private DateOnly DateInCairo => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(Clock.GetUtcNow().UtcDateTime, Cairo));

    private static async Task<ClinicDayDto> DayAsync(ApiClient client) => await (await client.GetAsync(Route)).ReadAsync<ClinicDayDto>();

    /// <summary>A session that began at 6 PM on this day and still runs.</summary>
    private static SessionSpan RunningSince(DateOnly day) => new(TimeZoneInfo.ConvertTimeToUtc(day.ToDateTime(new TimeOnly(18, 0)), Cairo), null);

    [Fact]
    [Trait("Case", "DAY-008")]
    public async Task A_session_that_runs_in_one_clinic_moves_no_other_clinics_day()
    {
        var (first, second) = (await Data.Clinic().Trial(), await Data.Clinic().Trial());
        var yesterday = DateInCairo.AddDays(-1);
        Host.Factory.Services.GetRequiredService<ExampleSessionBook>().Keep(ExampleStaffAndDayModules.Booking, first.Id, yesterday, RunningSince(yesterday));

        (await DayAsync(await Login.OwnerAsync(first))).Today.ShouldBe(yesterday);
        (await DayAsync(await Login.OwnerAsync(second))).Today.ShouldBe(DateInCairo);
        // Also when a module asks
        foreach (var (clinic, day) in new[] { (first, yesterday), (second, DateInCairo) })
            (await Host.AsAsync<IClinicDay, Result<DateOnly>>(Caller.Of(clinic.Owner), x => x.TodayAsync())).ShouldSucceed().ShouldBe(day);
    }

    [Fact]
    [Trait("Case", "DAY-018")]
    public async Task Every_member_gets_the_servers_day_and_time_whatever_their_devices_clock()
    {
        var clinic = await Data.Clinic().Trial();
        // Another day than the machine's: only the server's own time can give it
        Clock.Advance(TimeSpan.FromDays(3));
        List<ApiClient> members = [await Login.WithPermissionsAsync(clinic)];
        foreach (var role in new[] { "Owner", "Manager", "Doctor", "Secretary", "Assistant" }) members.Add(await Login.WithRoleAsync(clinic, role));

        foreach (var member in members)
        {
            (await DayAsync(member)).ShouldBe(new ClinicDayDto(DateInCairo, Clock.GetUtcNow().UtcDateTime));

            // A device a day behind, in New York
            var late = Clock.GetUtcNow().AddDays(-1).ToOffset(TimeSpan.FromHours(-5));
            var request = new HttpRequestMessage(HttpMethod.Get, Route) { Headers = { Date = late } };
            request.Headers.AcceptLanguage.Add(new StringWithQualityHeaderValue("en-US"));
            (await (await member.SendAsync(request)).ReadAsync<ClinicDayDto>()).ShouldBe(new ClinicDayDto(DateInCairo, Clock.GetUtcNow().UtcDateTime));
        }
    }

    [Fact]
    [Trait("Case", "DAY-018")]
    public async Task In_an_ordinary_clinic_it_is_not_released()
    {
        await (await (await Login.OwnerAsync(await Data.Clinic())).GetAsync(Route)).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");

        (await DayAsync(await Login.OwnerAsync(await Data.Clinic().Trial()))).Today.ShouldBe(DateInCairo);
    }
}
