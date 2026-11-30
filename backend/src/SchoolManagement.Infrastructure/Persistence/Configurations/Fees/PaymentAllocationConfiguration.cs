using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class PaymentAllocationConfiguration : IEntityTypeConfiguration<PaymentAllocation>
{
    public void Configure(EntityTypeBuilder<PaymentAllocation> builder)
    {
        builder.ToTable("PaymentAllocation", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_PaymentAllocation");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.HasIndex(x => new { x.PaymentId, x.BillId }).IsUnique();
        builder.HasOne(x => x.Payment).WithMany(x => x.Allocations).HasForeignKey(x => x.PaymentId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Bill).WithMany(x => x.Allocations).HasForeignKey(x => x.BillId).OnDelete(DeleteBehavior.Restrict);
    }
}
