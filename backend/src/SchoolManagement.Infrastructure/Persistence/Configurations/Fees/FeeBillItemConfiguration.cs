using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class FeeBillItemConfiguration : IEntityTypeConfiguration<FeeBillItem>
{
    public void Configure(EntityTypeBuilder<FeeBillItem> builder)
    {
        builder.ToTable("FeeBillItem", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_FeeBillItem");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.DiscountAmount).HasPrecision(18, 2);
        builder.Property(x => x.NetAmount).HasPrecision(18, 2);
        builder.HasOne(x => x.Bill).WithMany(x => x.Items).HasForeignKey(x => x.BillId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<FeeHead>().WithMany().HasForeignKey(x => x.FeeHeadId).OnDelete(DeleteBehavior.Restrict);
    }
}
