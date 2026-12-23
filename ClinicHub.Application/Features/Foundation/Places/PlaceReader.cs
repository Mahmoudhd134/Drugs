using ClinicHub.Application.Common.Access;
using ClinicHub.Application.Features.Foundation.Contract;

namespace ClinicHub.Application.Features.Foundation.Places;

/// <summary>Asks the announcers registered at a place.</summary>
internal sealed class PlaceReader : IPlaceReader
{
    public Task<IReadOnlyList<Announced<TAnswer>>> ReadAsync<TPlace, TQuestion, TAnswer>(TQuestion question, Part? only = null, CancellationToken cancellationToken = default) where TPlace : IAnnouncer<TQuestion, TAnswer> =>
        throw new NotImplementedException();
}
