using ClinicHub.Domain.Operations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClinicHub.Infrastructure.Database.Configurations.Operations;

public class SelfCheckRowConfiguration : IEntityTypeConfiguration<SelfCheckRow>
{
    public void Configure(EntityTypeBuilder<SelfCheckRow> builder)
    {
        builder.ToTable("SelfCheck", table => table.HasCheckConstraint("CK_SelfCheck_OneRow", "\"Id\" = 1"));
        builder.Property(x => x.Id).ValueGeneratedNever();
    }
}
