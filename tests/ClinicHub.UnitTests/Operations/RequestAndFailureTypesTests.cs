using ClinicHub.Application.Features.Operations.Contract;
using ClinicHub.Domain.Operations;
using ClinicHub.UnitTests.Operations.Examples.Features.Forms;
using Shouldly;

namespace ClinicHub.UnitTests.Operations
{
    /// <summary>A request can't be written without its key and times, and a failure has no place for a patient, a number, a text or a code: the real assemblies, and an example module with one fault at a time.</summary>
    [Trait("Area", "operations")]
    public class RequestAndFailureTypesTests
    {
        private static readonly List<Type> Real =
            [.. typeof(ISending).Assembly.GetTypes(), .. typeof(OutcomeReport).Assembly.GetTypes()];

        [Fact]
        [Trait("Case", "REQ-020")]
        public void Every_request_of_the_application_asks_for_its_key_and_its_times() =>
            RequestAndFailureTypes.RequestGaps(Real).ShouldBeEmpty();

        [Theory]
        [Trait("Case", "REQ-020")]
        [InlineData(typeof(MessageToSend), "Key", "Phone", "Text", "UsefulUntil")]
        [InlineData(typeof(CodeToSend), "Key", "Phone", "Code", "UsefulUntil")]
        [InlineData(typeof(TimedRequest), "Key", "Work", "DueAt", "UsefulUntil", "Subject")]
        [InlineData(typeof(EraseTestPatientFiles), "Key", "PatientId", "Records")]
        [InlineData(typeof(RequestKey), "Module", "Key")]
        public void A_request_has_one_way_to_be_written_and_it_asks_for_everything(Type request, params string[] asked)
        {
            var parameters = request.GetConstructors().ShouldHaveSingleItem().GetParameters();

            parameters.Select(p => p.Name).ShouldBe(asked);
            parameters.ShouldAllBe(p => !p.IsOptional);
        }

        [Theory]
        [Trait("Case", "REQ-020")]
        [InlineData(typeof(IGood), null)]
        [InlineData(typeof(ISendsWithoutKey), "Forms: MessageWithoutKey, asked through ISendsWithoutKey, can be written without a key")]
        [InlineData(typeof(ISendsWithKeyIfWanted), "Forms: MessageWithKeyIfWanted, asked through ISendsWithKeyIfWanted, can be written without a key")]
        [InlineData(typeof(ISendsWithoutExpiry), "Forms: MessageWithoutExpiry, asked through ISendsWithoutExpiry, can be written without UsefulUntil")]
        [InlineData(typeof(ISendsWithExpiryIfWanted), "Forms: MessageWithExpiryIfWanted, asked through ISendsWithExpiryIfWanted, can be written without UsefulUntil")]
        [InlineData(typeof(ISendsWithExpiryOrNull), "Forms: MessageWithExpiryOrNull, asked through ISendsWithExpiryOrNull, can be written without UsefulUntil")]
        [InlineData(typeof(ISendsWithAWayAround), "Forms: MessageWithAWayAround, asked through ISendsWithAWayAround, can be written without UsefulUntil")]
        [InlineData(typeof(IAsksWithoutTime), "Forms: TaskWithoutTime, asked through IAsksWithoutTime, can be written without DueAt")]
        [InlineData(typeof(IAsksWithoutExpiry), "Forms: TaskWithoutExpiry, asked through IAsksWithoutExpiry, can be written without UsefulUntil")]
        [InlineData(typeof(IErasesWithoutKey), "Forms: ErasingWithoutKey, asked through IErasesWithoutKey, can be written without a key")]
        public void A_request_that_can_be_written_without_its_key_or_a_time_is_refused_and_named(Type asks, string problem) =>
            RequestAndFailureTypes.RequestGaps([asks]).ShouldBe(problem is null ? [] : [problem]);

        [Fact]
        [Trait("Case", "REQ-021")]
        public void No_failure_of_the_application_has_a_place_for_more_than_its_kind_what_failed_the_clinic_and_the_time()
        {
            RequestAndFailureTypes.FailurePlaces(Real).ShouldBeEmpty();

            // The check did read them
            var read = RequestAndFailureTypes.FailureTypes(Real).ToList();
            read.ShouldContain(typeof(Outcome.Failure));
            read.ShouldContain(typeof(OutcomeReport));
        }

        [Theory]
        [Trait("Case", "REQ-021")]
        [InlineData(typeof(GoodFailure), null)]
        [InlineData(typeof(FailureOfAPatient), "Forms: FailureOfAPatient has a place for PatientId (Int32)")]
        [InlineData(typeof(FailureWithANumber), "Forms: FailureWithANumber has a place for Phone (String)")]
        [InlineData(typeof(FailureWithAText), "Forms: FailureWithAText has a place for Text (String)")]
        [InlineData(typeof(FailureWithACode), "Forms: FailureWithACode has a place for Code (String)")]
        [InlineData(typeof(FailureWithItsException), "Forms: FailureWithItsException has a place for Cause (Exception)")]
        [InlineData(typeof(FailureWithAField), "Forms: FailureWithAField has a place for Phone (String)")]
        [InlineData(typeof(NotSent), "Forms: NotSent has a place for Phone (String)")]
        public void A_failure_with_a_place_for_a_patient_a_number_a_text_or_a_code_is_refused_and_named(Type failure, string problem) =>
            RequestAndFailureTypes.FailurePlaces([failure]).ShouldBe(problem is null ? [] : [problem]);
    }
}

// An example module, with one fault in each type
namespace ClinicHub.UnitTests.Operations.Examples.Features.Forms
{
    public record GoodMessage(RequestKey Key, string Text, DateTime UsefulUntil);
    public record GoodTask(RequestKey Key, DateTime DueAt, DateTime UsefulUntil);

    public interface IGood
    {
        Task<SendAnswer> SendAsync(GoodMessage message, CancellationToken cancellationToken = default);
        Task<TimedAnswer> AskAsync(GoodTask task);
        Task<TimedAnswer> GetAsync(RequestKey key);
        Task<string> OfAnotherKindAsync(string text);
    }

    public record MessageWithoutKey(string Text, DateTime UsefulUntil);
    public interface ISendsWithoutKey { Task<SendAnswer> SendAsync(MessageWithoutKey message); }

    public record MessageWithKeyIfWanted(DateTime UsefulUntil, RequestKey Key = null);
    public interface ISendsWithKeyIfWanted { Task<SendAnswer> SendAsync(MessageWithKeyIfWanted message); }

    public record MessageWithoutExpiry(RequestKey Key, string Text);
    public interface ISendsWithoutExpiry { Task<SendAnswer> SendAsync(MessageWithoutExpiry message); }

    public record MessageWithExpiryIfWanted(RequestKey Key, DateTime UsefulUntil = default);
    public interface ISendsWithExpiryIfWanted { Task<SendAnswer> SendAsync(MessageWithExpiryIfWanted message); }

    public record MessageWithExpiryOrNull(RequestKey Key, DateTime? UsefulUntil);
    public interface ISendsWithExpiryOrNull { Task<SendAnswer> SendAsync(MessageWithExpiryOrNull message); }

    public record MessageWithAWayAround(RequestKey Key, DateTime UsefulUntil)
    {
        public MessageWithAWayAround(RequestKey key) : this(key, default) { }
    }
    public interface ISendsWithAWayAround { Task<SendAnswer> SendAsync(MessageWithAWayAround message); }

    public record TaskWithoutTime(RequestKey Key, DateTime UsefulUntil);
    public interface IAsksWithoutTime { Task<TimedAnswer> AskAsync(TaskWithoutTime task); }

    public record TaskWithoutExpiry(RequestKey Key, DateTime DueAt);
    public interface IAsksWithoutExpiry { Task<TimedAnswer> AskAsync(TaskWithoutExpiry task); }

    public record ErasingWithoutKey(int PatientId);
    public interface IErasesWithoutKey { Task<EraseAnswer> EraseAsync(ErasingWithoutKey request); }

    public record GoodFailure(string What, FailureKind Kind, FailureLevel Level, int? ClinicId, DateTime At);
    public record FailureOfAPatient(FailureKind Kind, int PatientId);
    public record FailureWithANumber(FailureKind Kind, string Phone);
    public record FailureWithAText(FailureKind Kind, string Text);
    public record FailureWithACode(FailureKind Kind, string Code);
    public record FailureWithItsException(FailureKind Kind, Exception Cause);
    public class FailureWithAField { public string Phone; }
    /// <summary>By what it is, not by its name.</summary>
    public record NotSent(string What, string Phone) : Outcome(What);
}
