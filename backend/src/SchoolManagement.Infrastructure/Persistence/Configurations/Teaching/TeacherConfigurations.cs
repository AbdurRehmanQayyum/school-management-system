using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Teaching;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Teaching;

public sealed class TeacherProfileConfiguration : IEntityTypeConfiguration<Teacher>
{
    public void Configure(EntityTypeBuilder<Teacher> builder)
    {
        builder.ToTable("Teacher", "teachers");
        builder.HasKey(x => x.Id).HasName("PK_Teachers_Teacher");
        builder.Property(x => x.Name).HasMaxLength(200).IsRequired();
        builder.Property(x => x.FatherName).HasMaxLength(200);
        builder.Property(x => x.Phone).HasMaxLength(20);
        builder.Property(x => x.Email).HasMaxLength(200);
        builder.Property(x => x.Designation).HasMaxLength(100);
        builder.Property(x => x.Qualification).HasMaxLength(200);
        builder.Property(x => x.Salary).HasPrecision(18, 2);
        builder.Property(x => x.UpdatedAt).IsConcurrencyToken();
        builder.HasIndex(x => x.SchoolId).HasDatabaseName("IX_Teachers_Teacher_SchoolId");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
    }
}
public sealed class TeachingAssignmentConfiguration : IEntityTypeConfiguration<TeacherAssignment>
{
    public void Configure(EntityTypeBuilder<TeacherAssignment> builder)
    {
        builder.ToTable("TeacherAssignment", "teachers");
        builder.HasKey(x => x.Id).HasName("PK_Teachers_TeacherAssignment");
        builder.HasIndex(x => new { x.SchoolId, x.TeacherId, x.ClassId, x.SectionId, x.SubjectId }).IsUnique().HasDatabaseName("UX_TeacherAssignment_Combination");
        builder.HasIndex(x => new { x.SchoolId, x.ClassId, x.SectionId }).IsUnique().HasFilter("\"IsClassTeacher\" = TRUE").HasDatabaseName("UX_TeacherAssignment_ClassTeacher");
        builder.HasIndex(x => new { x.SchoolId, x.ClassId, x.SectionId, x.SubjectId }).HasDatabaseName("IX_TeacherAssignment_GroupSubject");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Teacher).WithMany().HasForeignKey(x => x.TeacherId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Class).WithMany().HasForeignKey(x => x.ClassId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Section).WithMany().HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Session).WithMany().HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Restrict);
    }
}
