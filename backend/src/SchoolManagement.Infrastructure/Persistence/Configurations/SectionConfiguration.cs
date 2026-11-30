using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class SectionConfiguration : IEntityTypeConfiguration<Section>
{
    public void Configure(EntityTypeBuilder<Section> builder)
    {
        builder.ToTable("Section");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasIndex(x => new { x.ClassId, x.Name }).IsUnique();
        builder.HasOne(x => x.Class).WithMany(x => x.Sections).HasForeignKey(x => x.ClassId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.ClassTeacher).WithMany(x => x.SectionsAsClassTeacher).HasForeignKey(x => x.ClassTeacherId).OnDelete(DeleteBehavior.SetNull);
    }
}
