using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Infrastructure.Identity;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.AttendanceTracking;

public sealed class StudentAttendanceConfiguration : IEntityTypeConfiguration<StudentAttendance>
{
    public void Configure(EntityTypeBuilder<StudentAttendance> builder)
    {
        builder.ToTable("StudentAttendance", "attendance");
        builder.HasKey(x => x.Id).HasName("PK_Attendance_StudentAttendance");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Date).HasColumnType("date");
        builder.Property(x => x.Status).HasConversion<string>();
        builder.Property(x => x.Note).HasMaxLength(200);
        builder.HasIndex(x => new { x.SchoolId, x.StudentId, x.Date }).IsUnique().HasDatabaseName("UX_StudentAttendance_School_Student_Date");
        builder.HasIndex(x => new { x.SchoolId, x.ClassId, x.SectionId, x.Date }).HasDatabaseName("IX_StudentAttendance_School_Class_Section_Date");
        builder.HasOne<School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        // Match W1's student-dependent attendance lifecycle; class/section
        // deletion is restricted so promotion cannot erase historical groups.
        builder.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Class).WithMany().HasForeignKey(x => x.ClassId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Section).WithMany().HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.MarkedByUserId).OnDelete(DeleteBehavior.SetNull);
    }
}
