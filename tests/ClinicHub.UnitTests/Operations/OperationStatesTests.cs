using ClinicHub.Application.Features.Operations.Contract;
using Shouldly;

namespace ClinicHub.UnitTests.Operations;

/// <summary>The states by name: the tables hold them and the web app's texts are found by them (<c>sendStates.*</c>, <c>timedStates.*</c>; their texts: <c>operationsTexts.test.ts</c>).</summary>
[Trait("Area", "operations")]
public class OperationStatesTests
{
    [Fact]
    [Trait("Case", "REQ-013")]
    public void A_message_has_its_six_states() =>
        Enum.GetNames<SendState>().ShouldBe(["Waiting", "Sent", "Delivered", "NotDelivered", "TooLate", "Unknown"], ignoreOrder: true);

    [Fact]
    [Trait("Case", "REQ-013")]
    public void A_task_has_its_six_states() =>
        Enum.GetNames<TimedState>().ShouldBe(["WaitingForItsTime", "Working", "Done", "NoLongerNeeded", "Missed", "Failed"], ignoreOrder: true);
}
