using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Foundation;

public class ClinicLookConfiguration : IEntityTypeConfiguration<ClinicLook>
{
    public void Configure(EntityTypeBuilder<ClinicLook> builder)
    {
        builder.Property(x => x.Theme).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Color).HasMaxLength(FieldLimits.ColorLength);
        builder.HasIndex(x => x.ClinicId).IsUnique();
    }
}
