using ClinicHub.Domain.Common;
using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Operations;

/// <summary>The clinic FK and filter come from <c>AppDbContext</c> (<see cref="IClinicOrNone"/>).</summary>
public class SendRequestConfiguration : IEntityTypeConfiguration<SendRequest>
{
    public void Configure(EntityTypeBuilder<SendRequest> builder)
    {
        builder.Property(x => x.Module).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Key).IsRequired().HasMaxLength(FieldLimits.KeyMaxLength);
        builder.Property(x => x.State).IsRequired().HasMaxLength(FieldLimits.CodeMaxLength);
        builder.Property(x => x.Failure).HasMaxLength(FieldLimits.CodeMaxLength);
        // The same key twice is one request, also without a clinic
        builder.HasIndex(x => new { x.ClinicId, x.Module, x.Key }).IsUnique().AreNullsDistinct(false);
        // For the round that looks for those left waiting: few of all the rows ever sent
        builder.HasIndex(x => x.CreatedAt).HasFilter("\"State\" = 'waiting'").HasDatabaseName("IX_SendRequests_Waiting");
    }
}
