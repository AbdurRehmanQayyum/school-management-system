using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class TeacherAssignmentConfiguration : IEntityTypeConfiguration<TeacherAssignment>
{
    public void Configure(EntityTypeBuilder<TeacherAssignment> builder)
    {
        builder.ToTable("TeacherAssignment");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => new { x.TeacherId, x.SectionId, x.SubjectId }).IsUnique();
        builder.HasOne(x => x.Teacher).WithMany(x => x.Assignments).HasForeignKey(x => x.TeacherId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Section).WithMany(x => x.Assignments).HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Subject).WithMany(x => x.Assignments).HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
    }
}
