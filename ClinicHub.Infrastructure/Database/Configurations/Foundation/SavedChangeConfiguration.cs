using ClinicHub.Domain.Common;
using ClinicHub.Domain.Foundation;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Foundation;

public class SavedChangeConfiguration : IEntityTypeConfiguration<SavedChange>
{
    public void Configure(EntityTypeBuilder<SavedChange> builder)
    {
        // DbContext has a member of this name, so the set is SavedChangeRows
        builder.ToTable("SavedChanges");
        builder.Property(x => x.Subject).IsRequired().HasMaxLength(FieldLimits.KeyMaxLength);
        builder.Property(x => x.Piece).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        // Of two people who had the same change open, one gets the next number
        builder.HasIndex(x => new { x.ClinicId, x.Subject, x.Piece, x.Number }).IsUnique();
        // The same press twice is one change
        builder.HasIndex(x => new { x.ClinicId, x.Operation, x.Subject, x.Piece }).IsUnique();
    }
}
