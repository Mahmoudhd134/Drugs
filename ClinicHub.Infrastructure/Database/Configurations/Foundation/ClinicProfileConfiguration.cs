using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Foundation;

public class ClinicProfileConfiguration : IEntityTypeConfiguration<ClinicProfile>
{
    public void Configure(EntityTypeBuilder<ClinicProfile> builder)
    {
        builder.Property(x => x.ShortName).HasMaxLength(FieldLimits.ClinicShortNameMaxLength);
        builder.Property(x => x.Phone).HasMaxLength(FieldLimits.PhoneMaxLength);
        builder.HasIndex(x => x.ClinicId).IsUnique();
    }
}
