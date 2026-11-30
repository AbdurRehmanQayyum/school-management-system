using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class AttendanceConfiguration : IEntityTypeConfiguration<Attendance>
{
    public void Configure(EntityTypeBuilder<Attendance> builder)
    {
        builder.ToTable("Attendance");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Status).HasConversion<string>();
        builder.HasIndex(x => new { x.SheetId, x.StudentId }).IsUnique();
        builder.HasOne(x => x.Sheet).WithMany(x => x.Rows).HasForeignKey(x => x.SheetId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Student).WithMany(x => x.Attendance).HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
    }
}
