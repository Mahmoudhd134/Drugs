using ClinicHub.Application.Common.Amounts;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>Amounts of money added by the application and by the database.</summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class AmountsAddedTests(FoundationAppFixture app) : FoundationTest(app)
{
    [Fact]
    [Trait("Case", "CLIN-035")]
    public async Task A_thousand_times_ten_piastres_is_exactly_a_hundred()
    {
        var amounts = Money.Split(100m, 1000).ToArray();
        amounts.ShouldAllBe(a => a == 0.10m);

        amounts.Sum().ShouldBe(100m);
        // As the application sends them: a numeric for each
        (await App.QueryDbAsync(db => db.Database.SqlQuery<decimal>($"""SELECT sum(a) AS "Value" FROM unnest({amounts}) AS a""").SingleAsync())).ShouldBe(100m);

        // What floating point would have said
        var floating = amounts.Select(a => (double)a).ToArray();
        floating.Aggregate(0d, (sum, a) => sum + a).ShouldNotBe(100d);
    }
}
