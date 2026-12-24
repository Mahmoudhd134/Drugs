using ClinicHub.Api.Errors;
using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Common.Behaviors;
using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Features.Access.Authorization;
using ClinicHub.Application.Features.Access.Contract;
using ClinicHub.UnitTests.TestSupport;
using Microsoft.AspNetCore.Http;
using Shouldly;

namespace ClinicHub.UnitTests.Common.Behaviors;

/// <summary>What a refused act answers (foundation tech § Acts, the table of reasons), whatever the check says.</summary>
[Trait("Area", "access")]
public class ActBehaviorTests
{
    private sealed record Books : ICommand, IHasAct
    {
        public static Act Act { get; } = new() { Who = new ActWho.EveryStaffMember(), Feature = Feature.Base, Part = Part.DayList };
    }

    private sealed record WithoutAct : ICommand;

    private sealed class Answers(ActAnswer answer) : IActCheck
    {
        public List<Act> Asked { get; } = [];

        public Task<ActAnswer> CheckAsync(Act act, CancellationToken cancellationToken = default)
        {
            Asked.Add(act);
            return Task.FromResult(answer);
        }
    }

    private static async Task<(Result Result, bool Ran)> SendAsync<TRequest>(TRequest request, IActCheck check)
    {
        var ran = false;
        var result = await new ActBehavior<TRequest, Result>(check, new RunningActs(new ClinicInMemory())).Handle(request, _ =>
        {
            ran = true;
            return Task.FromResult(Result.Success());
        }, CancellationToken.None);
        return (result, ran);
    }

    [Theory]
    [Trait("Case", "ACT-050")]
    [InlineData(ActRefusal.Clinic, "clinicSuspended")]
    [InlineData(ActRefusal.Account, "noAccess")]
    [InlineData(ActRefusal.Release, "notReleased")]
    [InlineData(ActRefusal.Feature, "featureClosed")]
    [InlineData(ActRefusal.Permission, "forbidden")]
    public async Task A_refused_act_does_not_run_and_answers_403_with_the_code_of_the_reason(ActRefusal refusal, string code)
    {
        var (result, ran) = await SendAsync(new Books(), new Answers(new ActAnswer(ActVerdict.No, refusal)));

        ran.ShouldBeFalse();
        result.Errors.Select(e => e.Code).ShouldBe([code]);
        ApiProblemFactory.Create(new DefaultHttpContext(), result.Errors).Status.ShouldBe(403);
    }

    [Theory]
    [InlineData(ActVerdict.Yes)]
    [InlineData(ActVerdict.YesOwnOnly)]
    public async Task An_allowed_act_runs(ActVerdict verdict)
    {
        var check = new Answers(new ActAnswer(verdict));

        var (result, ran) = await SendAsync(new Books(), check);

        (result.IsSuccess, ran).ShouldBe((true, true));
        check.Asked.ShouldBe([Books.Act]);
    }

    [Fact]
    public async Task A_command_without_an_act_passes_unasked()
    {
        var check = new Answers(new ActAnswer(ActVerdict.No, ActRefusal.Permission));

        (await SendAsync(new WithoutAct(), check)).Ran.ShouldBeTrue();
        check.Asked.ShouldBeEmpty();
    }
}
