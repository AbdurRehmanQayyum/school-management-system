using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class FeeChallanConfiguration : IEntityTypeConfiguration<FeeChallan>
{
    public void Configure(EntityTypeBuilder<FeeChallan> builder)
    {
        builder.ToTable("FeeChallan");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Discount).HasDefaultValue(0);
        builder.Property(x => x.LateFine).HasDefaultValue(0);
        builder.Property(x => x.Status).HasDefaultValue(ChallanStatus.UNPAID);
        builder.Property(x => x.Status).HasConversion<string>();
        builder.Property(x => x.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.Property(x => x.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => x.ChallanNo).IsUnique();
        builder.HasIndex(x => new { x.StudentId, x.SessionId, x.Month }).IsUnique();
        builder.HasIndex(x => x.Status);
        builder.HasOne(x => x.Student).WithMany(x => x.Challans).HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Session).WithMany(x => x.Challans).HasForeignKey(x => x.SessionId).OnDelete(DeleteBehavior.Cascade);
    }
}
