using SchoolManagement.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class AttendanceSheetConfiguration : IEntityTypeConfiguration<AttendanceSheet>
{
    public void Configure(EntityTypeBuilder<AttendanceSheet> builder)
    {
        builder.ToTable("AttendanceSheet");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Status).HasDefaultValue(SheetStatus.DRAFT);
        builder.Property(x => x.Status).HasConversion<string>();
        builder.HasIndex(x => new { x.SectionId, x.Date }).IsUnique();
        builder.HasOne(x => x.Section).WithMany(x => x.Sheets).HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany(x => x.SheetsMarked).HasForeignKey(x => x.MarkedById).OnDelete(DeleteBehavior.SetNull);
    }
}
