using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Infrastructure.Identity;
using Exam = SchoolManagement.Domain.Entities.Exams.Exam;
using ExamType = SchoolManagement.Domain.Entities.Exams.ExamType;
using SchoolManagement.Domain.Entities.Exams;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Exams;

public sealed class ExamTypeConfiguration : IEntityTypeConfiguration<ExamType>
{
    public void Configure(EntityTypeBuilder<ExamType> builder)
    {
        builder.ToTable("ExamType", "exams");
        builder.HasKey(x => x.Id).HasName("PK_Exams_ExamType");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(200);
        builder.HasIndex(x => new { x.SchoolId, x.Name }).IsUnique().HasDatabaseName("UX_ExamType_School_Name");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
    }
}
public sealed class ExamConfiguration : IEntityTypeConfiguration<Exam>
{
    public void Configure(EntityTypeBuilder<Exam> builder)
    {
        builder.ToTable("Exam", "exams");
        builder.HasKey(x => x.Id).HasName("PK_Exams_Exam");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Title).HasMaxLength(200);
        builder.Property(x => x.Status).HasConversion<string>();
        builder.HasIndex(x => new { x.SchoolId, x.ExamTypeId, x.Title }).IsUnique().HasDatabaseName("UX_Exam_School_Type_Title");
        builder.HasIndex(x => new { x.SchoolId, x.Status, x.StartDate });
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.ExamType).WithMany().HasForeignKey(x => x.ExamTypeId).OnDelete(DeleteBehavior.Restrict);
    }
}
public sealed class ExamSubjectConfiguration : IEntityTypeConfiguration<ExamSubject>
{
    public void Configure(EntityTypeBuilder<ExamSubject> builder)
    {
        builder.ToTable("ExamSubject", "exams");
        builder.HasKey(x => x.Id).HasName("PK_Exams_ExamSubject");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasIndex(x => new { x.ExamId, x.ClassId, x.SubjectId }).IsUnique().HasDatabaseName("UX_ExamSubject_Exam_Class_Subject");
        builder.HasIndex(x => new { x.SchoolId, x.ExamId, x.ClassId });
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Exam).WithMany().HasForeignKey(x => x.ExamId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Class).WithMany().HasForeignKey(x => x.ClassId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Subject).WithMany().HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Restrict);
    }
}
public sealed class ExamMarkConfiguration : IEntityTypeConfiguration<ExamMark>
{
    public void Configure(EntityTypeBuilder<ExamMark> builder)
    {
        builder.ToTable("ExamMark", "exams");
        builder.HasKey(x => x.Id).HasName("PK_Exams_ExamMark");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.MarksObtained).HasPrecision(5, 2);
        builder.Property(x => x.IsAbsent).HasDefaultValue(false);
        builder.Property(x => x.Remarks).HasMaxLength(200);
        builder.HasIndex(x => new { x.ExamSubjectId, x.StudentId }).IsUnique().HasDatabaseName("UX_ExamMark_Subject_Student");
        builder.HasIndex(x => new { x.SchoolId, x.ExamId, x.StudentId });
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Exam).WithMany().HasForeignKey(x => x.ExamId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.ExamSubject).WithMany().HasForeignKey(x => x.ExamSubjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.EnteredByUserId).OnDelete(DeleteBehavior.SetNull);
    }
}
public sealed class GradeScaleConfiguration : IEntityTypeConfiguration<GradeScale>
{
    public void Configure(EntityTypeBuilder<GradeScale> builder)
    {
        builder.ToTable("GradeScale", "exams");
        builder.HasKey(x => x.Id).HasName("PK_Exams_GradeScale");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.GradeName).HasMaxLength(50);
        builder.Property(x => x.MinPercent).HasPrecision(5, 2);
        builder.Property(x => x.MaxPercent).HasPrecision(5, 2);
        builder.Property(x => x.Remarks).HasMaxLength(1000);
        builder.HasIndex(x => new { x.SchoolId, x.GradeName }).IsUnique().HasDatabaseName("UX_GradeScale_School_Name");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
    }
}
