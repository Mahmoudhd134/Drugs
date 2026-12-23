using ClinicHub.Domain.Common;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Operations;

public class TimedTaskConfiguration : IEntityTypeConfiguration<TimedTask>
{
    public void Configure(EntityTypeBuilder<TimedTask> builder)
    {
        builder.Property(x => x.Module).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Key).IsRequired().HasMaxLength(FieldLimits.KeyMaxLength);
        builder.Property(x => x.Work).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Subject).HasMaxLength(FieldLimits.KeyMaxLength);
        builder.Property(x => x.State).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Failure).HasMaxLength(FieldLimits.CodeMaxLength);
        builder.HasIndex(x => new { x.ClinicId, x.Module, x.Key }).IsUnique();
        builder.HasIndex(x => new { x.State, x.DueAt });
    }
}
