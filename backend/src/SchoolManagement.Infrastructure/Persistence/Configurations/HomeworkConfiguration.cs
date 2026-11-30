using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class HomeworkConfiguration : IEntityTypeConfiguration<Homework>
{
    public void Configure(EntityTypeBuilder<Homework> builder)
    {
        builder.ToTable("Homework");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => new { x.SectionId, x.AssignedDate });
        builder.HasOne(x => x.Session).WithMany(x => x.Homework).HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Section).WithMany(x => x.Homework).HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Subject).WithMany(x => x.Homework).HasForeignKey(x => x.SubjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Teacher).WithMany(x => x.Homework).HasForeignKey(x => x.TeacherId).OnDelete(DeleteBehavior.Cascade);
    }
}
