using ClinicHub.Application.Common.Messaging;
using ClinicHub.Application.Common.Results;

namespace ClinicHub.Application.Features.Foundation.Profiles.Commands.SaveClinicProfile;

internal sealed class SaveClinicProfileCommandHandler : ICommandHandler<SaveClinicProfileCommand, ClinicProfileDto>
{
    public Task<Result<ClinicProfileDto>> Handle(SaveClinicProfileCommand command, CancellationToken cancellationToken) => throw new NotImplementedException();
}
