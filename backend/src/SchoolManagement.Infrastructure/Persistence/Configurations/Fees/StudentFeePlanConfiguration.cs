using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class StudentFeePlanConfiguration : IEntityTypeConfiguration<StudentFeePlan>
{
    public void Configure(EntityTypeBuilder<StudentFeePlan> builder)
    {
        builder.ToTable("StudentFeePlan", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_StudentFeePlan");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.DiscountType).HasConversion<string>();
        builder.Property(x => x.DiscountValue).HasPrecision(18, 2);
        builder.HasIndex(x => x.SchoolId);
        builder.HasOne<SchoolManagement.Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.StudentId, x.FeeHeadId }).IsUnique();
        builder.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.FeeHead).WithMany().HasForeignKey(x => x.FeeHeadId).OnDelete(DeleteBehavior.Restrict);
    }
}
