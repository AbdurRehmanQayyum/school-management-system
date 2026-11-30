using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class FeeChallanItemConfiguration : IEntityTypeConfiguration<FeeChallanItem>
{
    public void Configure(EntityTypeBuilder<FeeChallanItem> builder)
    {
        builder.ToTable("FeeChallanItem");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasOne(x => x.Challan).WithMany(x => x.Items).HasForeignKey(x => x.ChallanId).OnDelete(DeleteBehavior.Cascade);
    }
}
