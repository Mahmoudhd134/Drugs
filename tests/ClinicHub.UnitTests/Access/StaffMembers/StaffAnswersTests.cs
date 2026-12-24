using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.Application.Features.Access.StaffMembers;
using ClinicHub.Application.Features.Foundation.Contract;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Shouldly;

namespace ClinicHub.UnitTests.Access.StaffMembers;

/// <summary>The answers about the staff that need no database; those that read rows: tests/ClinicHub.IntegrationTests/Access.</summary>
[Trait("Area", "access")]
public class StaffAnswersTests
{
    private sealed class Staff(params StaffName[] names) : IActiveStaff
    {
        public Task<IReadOnlyList<StaffName>> ListAsync(CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<StaffName>>(names);
        public Task<IReadOnlyList<StaffName>> ListWithStoppedAsync(CancellationToken cancellationToken = default) => ListAsync(cancellationToken);
    }

    private static async Task<IReadOnlyList<StaffName>> WhoSeesPatientsAsync(params StaffName[] names)
    {
        var clinic = new ClinicInMemory { Modules = services => services.Replace(ServiceDescriptor.Singleton<IActiveStaff>(new Staff(names))) };
        var answer = await clinic.AskAsync<ISeesPatients, Result<IReadOnlyList<StaffName>>>(x => x.ListAsync());
        answer.IsSuccess.ShouldBeTrue(answer.Error?.Code);
        return answer.Data;
    }

    // The order of real names is the database's work: tests/ClinicHub.IntegrationTests/Access/StaffAgreementTests
    [Fact]
    [Trait("Case", "STF-006")]
    public async Task Nobody_sees_patients_is_an_empty_list_and_no_error()
    {
        (await WhoSeesPatientsAsync()).ShouldBeEmpty();
        (await WhoSeesPatientsAsync(new StaffName(3, "باسم"), new StaffName(1, "Adam"))).Select(s => s.FullName).ShouldBe(["باسم", "Adam"]);
    }

    [Fact]
    [Trait("Case", "STF-019")]
    public async Task Who_began_to_read_visits_names_nobody_and_keeps_nothing() =>
        // ClinicInMemory's database throws when it is touched
        (await new ClinicInMemory().AskAsync<IBeganToReadVisits, IReadOnlyList<int>>(began => began.CheckAsync([3, 5]))).ShouldBeEmpty();
}
