using ClinicHub.Domain.Common;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Operations;

/// <summary>The clinic FK and filter come from <c>AppDbContext</c> (<see cref="IClinicOrNone"/>).</summary>
public class OutcomeReportConfiguration : IEntityTypeConfiguration<OutcomeReport>
{
    public void Configure(EntityTypeBuilder<OutcomeReport> builder)
    {
        builder.Property(x => x.What).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Level).HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Failure).HasMaxLength(FieldLimits.CodeMaxLength);
        builder.HasIndex(x => x.At);
    }
}
