using ClinicHub.Application.Common.Results;
using ClinicHub.Application.Common.Validation;
using ClinicHub.Domain.Common;
using FluentValidation;

namespace ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;

/// <summary>In the order of the page: short name, phone, address. A save without its operation, or with nothing to save, is a mistake of the page: first.</summary>
internal sealed class SaveClinicProfileCommandValidator : AbstractValidator<SaveClinicProfileCommand>
{
    public SaveClinicProfileCommandValidator()
    {
        RuleFor(x => x.Operation).NotEmpty().WithError(CommonErrors.InvalidRequest);
        RuleFor(x => x).Must(x => x.ShortName is not null || x.Phone is not null || x.Address is not null).WithError(CommonErrors.InvalidRequest);
        RuleFor(x => x.ShortName)
            .Must(IsClean).WithError(CommonErrors.InvalidText)
            .Must(change => IsWithin(change, FieldLimits.ClinicShortNameMaxLength)).WithError(FoundationErrors.ShortNameTooLong);
        RuleFor(x => x.Phone).Must(change => ProfileText.TryPhone(change?.Value, out _)).WithError(FoundationErrors.ClinicPhoneInvalid);
        RuleFor(x => x.Address)
            .Must(IsClean).WithError(CommonErrors.InvalidText)
            .Must(change => IsWithin(change, FieldLimits.ClinicAddressMaxLength)).WithError(FoundationErrors.AddressTooLong);
    }

    /// <summary>The rule of every name: no line breaks, control characters or marks that turn the text round.</summary>
    private static bool IsClean(ProfileChange change) =>
        ProfileText.Of(change?.Value) is not { } text || !ValidationExtensions.HasInvalidNameCharacter(text);

    private static bool IsWithin(ProfileChange change, int length) => !(ProfileText.Of(change?.Value)?.Length > length);
}
