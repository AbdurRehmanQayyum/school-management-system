using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class MarksEntryConfiguration : IEntityTypeConfiguration<MarksEntry>
{
    public void Configure(EntityTypeBuilder<MarksEntry> builder)
    {
        builder.ToTable("MarksEntry");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.TotalMarks).HasDefaultValue(100);
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => new { x.ExamId, x.StudentId, x.SubjectId }).IsUnique();
        builder.HasOne(x => x.Exam).WithMany(x => x.Marks).HasForeignKey(x => x.ExamId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Student).WithMany(x => x.Marks).HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Subject).WithMany(x => x.Marks).HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
    }
}
