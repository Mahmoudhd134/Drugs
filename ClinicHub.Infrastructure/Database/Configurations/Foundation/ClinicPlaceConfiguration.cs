using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Foundation;

public class ClinicPlaceConfiguration : IEntityTypeConfiguration<ClinicPlace>
{
    public void Configure(EntityTypeBuilder<ClinicPlace> builder)
    {
        builder.Property(x => x.Address).HasMaxLength(FieldLimits.ClinicAddressMaxLength);
        builder.HasIndex(x => x.ClinicId, "IX_ClinicPlaces_First").IsUnique().HasFilter("\"IsFirst\"");
        // Target of the (PlaceId, ClinicId) keys of what belongs to a place
        builder.HasAlternateKey(x => new { x.Id, x.ClinicId });
    }
}
