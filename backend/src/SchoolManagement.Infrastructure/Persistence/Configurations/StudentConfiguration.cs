using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class StudentConfiguration : IEntityTypeConfiguration<Student>
{
    public void Configure(EntityTypeBuilder<Student> builder)
    {
        builder.ToTable("Student");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.AdmissionDate).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.MonthlyDiscount).HasDefaultValue(0);
        builder.Property(x => x.Status).HasDefaultValue(StudentStatus.ACTIVE);
        builder.Property(x => x.Status).HasConversion<string>();
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => new { x.CampusId, x.AdmissionNo }).IsUnique();
        builder.HasIndex(x => new { x.SectionId, x.RollNo }).IsUnique();
        builder.HasIndex(x => x.Status);
        builder.HasOne(x => x.Campus).WithMany(x => x.Students).HasForeignKey(x => x.CampusId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Section).WithMany(x => x.Students).HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Restrict);
    }
}
