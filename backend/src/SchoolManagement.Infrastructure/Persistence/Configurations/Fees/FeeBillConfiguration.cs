using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class FeeBillConfiguration : IEntityTypeConfiguration<FeeBill>
{
    public void Configure(EntityTypeBuilder<FeeBill> builder)
    {
        builder.ToTable("FeeBill", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_FeeBill");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Frequency).HasConversion<string>();
        builder.Property(x => x.Status).HasConversion<string>();
        builder.Property(x => x.GrossAmount).HasPrecision(18, 2);
        builder.Property(x => x.DiscountAmount).HasPrecision(18, 2);
        builder.Property(x => x.NetAmount).HasPrecision(18, 2);
        builder.Property(x => x.PaidAmount).HasPrecision(18, 2);
        builder.HasIndex(x => x.SchoolId);
        builder.HasOne<SchoolManagement.Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.SchoolId, x.BillNo }).IsUnique();
        builder.HasIndex(x => new { x.SchoolId, x.StudentId, x.Year, x.Month }).IsUnique().HasFilter("\"Frequency\" = 'MONTHLY'");
        builder.HasIndex(x => new { x.SchoolId, x.StudentId }).IsUnique().HasFilter("\"Frequency\" = 'ONE_TIME'").HasDatabaseName("UX_FeeBill_OneTimeStudent");
        builder.HasIndex(x => new { x.SchoolId, x.DueDate, x.Status });
        builder.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
    }
}
