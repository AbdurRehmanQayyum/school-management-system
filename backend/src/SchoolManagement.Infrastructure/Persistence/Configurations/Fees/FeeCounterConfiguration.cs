using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class FeeCounterConfiguration : IEntityTypeConfiguration<FeeCounter>
{
    public void Configure(EntityTypeBuilder<FeeCounter> builder)
    {
        builder.ToTable("FeeCounter", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_FeeCounter");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.CounterType).HasConversion<string>();
        builder.HasIndex(x => x.SchoolId);
        builder.HasOne<SchoolManagement.Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.SchoolId, x.CounterType }).IsUnique().HasDatabaseName("UX_FeeCounter_School_Type");
    }
}
