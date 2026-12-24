using System.Net;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.Application.Features.Foundation.Saving;
using ClinicHub.Application.Features.Foundation.Saving.Queries.GetSavedChange;
using ClinicHub.IntegrationTests.Foundation.TestHost;
using ClinicHub.IntegrationTests.Harness.Assertions;
using ClinicHub.IntegrationTests.Harness.Builders;
using ClinicHub.IntegrationTests.Harness.Clients;
using MediatR;
using Shouldly;

namespace ClinicHub.IntegrationTests.Foundation;

/// <summary>
/// "Was it saved?" by HTTP, and what a module may not send to <see cref="ISavedChanges"/>. How two people and two presses meet: ClinicProfileTests.
/// </summary>
[Collection(FoundationCollection.Name)]
[Trait("Area", "access")]
public class SavedChangesTests(FoundationAppFixture app) : FoundationTest(app)
{
    private static string Route(Guid operation) => $"/api/v1/saved-changes/{operation}";

    [Fact]
    [Trait("Case", "CLIN-041")]
    public async Task In_an_ordinary_clinic_the_template_and_the_platform_whether_it_was_saved_is_not_released()
    {
        // The operation is a real one: nobody outside its clinic hears of it, not even that it isn't there
        var operation = Guid.NewGuid();
        var member = await Login.WithPermissionsAsync(await Data.Clinic().Trial());
        var owner = await Login.OwnerAsync(await Data.Clinic().Trial());
        await (await owner.SaveProfileAsync(phone: new("01000000099", 0), operation: operation)).ShouldBeOkAsync();

        await (await (await Login.OwnerAsync(await Data.Clinic())).GetAsync(Route(operation))).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");
        await (await (await Login.SuperAdminInTemplateAsync()).GetAsync(Route(operation))).ShouldBeProblemAsync(HttpStatusCode.Forbidden, "notReleased");

        // By HTTP the platform is stopped before the question, as at every route of a clinic
        await (await (await Login.SuperAdminAsync()).GetAsync(Route(operation))).ShouldBeAsync(HttpStatusCode.Forbidden);
        (await Host.AsAsync<ISender, Result<SavedChangeDto>>(await Host.SuperAdminAsync(inTemplate: false), sender => sender.Send(new GetSavedChangeQuery(operation))))
            .ShouldBeRefused(HttpStatusCode.Forbidden, "notReleased");

        (await (await owner.GetAsync(Route(operation))).ReadAsync<SavedChangeDto>()).Saved.ShouldBeTrue();
        (await (await member.GetAsync(Route(operation))).ReadAsync<SavedChangeDto>()).Saved.ShouldBeFalse("a member who holds nothing may ask, in their own clinic");
    }

    // ---- What a module sends ----

    private static readonly Subject Thing = new("examples", "thing:1");
    private static readonly PieceSeen Price = new("price", 0);

    private Task<Result<SavedState>> SaveAsync(ClinicHandle clinic, Guid operation, params PieceSeen[] pieces) =>
        Host.AsAsync<ISavedChanges, Result<SavedState>>(Caller.Of(clinic.Owner), saved => saved.SaveAsync(Thing, pieces, operation));

    public static TheoryData<string> Mistakes => ["no pieces", "null pieces", "a piece twice", "a piece without a name", "a name of 51 letters", "an empty operation"];

    [Theory]
    [Trait("Case", "CLIN-042")]
    [MemberData(nameof(Mistakes))]
    public async Task A_modules_mistake_throws_and_nothing_is_kept(string mistake)
    {
        var clinic = await Data.Clinic().Trial();
        var operation = mistake == "an empty operation" ? Guid.Empty : Guid.NewGuid();
        PieceSeen[] pieces = mistake switch
        {
            "no pieces" => [],
            "null pieces" => null,
            "a piece twice" => [Price, new PieceSeen("name", 0), Price],
            "a piece without a name" => [Price, new PieceSeen(" ", 0)],
            "a name of 51 letters" => [Price, new PieceSeen(new string('a', 51), 0)],
            _ => [Price],
        };

        await Should.ThrowAsync<ArgumentException>(() => SaveAsync(clinic, operation, pieces));

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldAllBe(row => !row.StartsWith("saved"));
        (await SaveAsync(clinic, Guid.NewGuid(), Price, new PieceSeen(new string('a', 50), 0))).ShouldSucceed().ShouldBe(SavedState.Saved);
    }

    [Theory]
    [Trait("Case", "CLIN-042")]
    [InlineData(0)]
    [InlineData(2)]
    [InlineData(-1)]
    [InlineData(int.MaxValue)]
    public async Task A_number_that_was_not_the_last_is_someone_elses_change_whatever_it_is(int seen)
    {
        var clinic = await Data.Clinic().Trial();
        (await SaveAsync(clinic, Guid.NewGuid(), Price)).ShouldSucceed();
        var before = await Host.DetailsRowsAsync(clinic.Id);

        (await SaveAsync(clinic, Guid.NewGuid(), new PieceSeen("price", seen))).ShouldBeRefused(HttpStatusCode.Conflict, "changedByOther");

        (await Host.DetailsRowsAsync(clinic.Id)).ShouldBe(before);
        (await SaveAsync(clinic, Guid.NewGuid(), new PieceSeen("price", 1))).ShouldSucceed().ShouldBe(SavedState.Saved);
    }
}
