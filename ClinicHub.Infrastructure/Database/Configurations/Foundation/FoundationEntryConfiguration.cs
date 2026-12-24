using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Foundation;

public class FoundationEntryConfiguration : IEntityTypeConfiguration<FoundationEntry>
{
    public void Configure(EntityTypeBuilder<FoundationEntry> builder)
    {
        builder.Property(x => x.Kind).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Subject).HasMaxLength(FieldLimits.KeyMaxLength);
        builder.Property(x => x.Data).IsRequired().HasColumnType("jsonb");
        builder.Property(x => x.State).HasMaxLength(FieldLimits.CodeMaxLength);
        builder.HasIndex(x => new { x.ClinicId, x.Kind, x.At });
        // Two people publishing at the same moment never get the same number, and a thing has one draft
        builder.HasIndex(x => new { x.ClinicId, x.Subject, x.Number }).IsUnique()
            .HasFilter($"\"Kind\" = '{FoundationEntryKind.Version}'").HasDatabaseName("IX_FoundationEntries_Version");
        builder.HasIndex(x => new { x.ClinicId, x.Subject }).IsUnique()
            .HasFilter($"\"Kind\" = '{FoundationEntryKind.Draft}'").HasDatabaseName("IX_FoundationEntries_Draft");
        // One open item and one waiting approval for a subject. FoundationRows names both filters in its inserts
        builder.HasIndex(x => new { x.ClinicId, x.Subject }, "IX_FoundationEntries_Waiting").IsUnique()
            .HasFilter($"\"Kind\" = '{FoundationEntryKind.Waiting}'");
        builder.HasIndex(x => new { x.ClinicId, x.Subject }, "IX_FoundationEntries_Approval").IsUnique()
            .HasFilter($"\"Kind\" = '{FoundationEntryKind.Approval}' AND \"State\" = '{FoundationApprovalState.Waiting}'");
    }
}
