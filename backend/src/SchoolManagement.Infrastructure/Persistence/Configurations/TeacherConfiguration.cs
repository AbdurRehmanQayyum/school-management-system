using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class TeacherConfiguration : IEntityTypeConfiguration<Teacher>
{
    public void Configure(EntityTypeBuilder<Teacher> builder)
    {
        builder.ToTable("Teacher");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.JoiningDate).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.Salary).HasDefaultValue(0);
        builder.Property(x => x.Status).HasDefaultValue(TeacherStatus.ACTIVE);
        builder.Property(x => x.Status).HasConversion<string>();
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasOne(x => x.Campus).WithMany(x => x.Teachers).HasForeignKey(x => x.CampusId).OnDelete(DeleteBehavior.Cascade);
    }
}
