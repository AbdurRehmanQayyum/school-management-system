using SchoolManagement.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("Payment");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Method).HasDefaultValue(PaymentMethod.CASH);
        builder.Property(x => x.Method).HasConversion<string>();
        builder.Property(x => x.PaidAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => x.ReceiptNo).IsUnique();
        builder.HasOne(x => x.Challan).WithMany(x => x.Payments).HasForeignKey(x => x.ChallanId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany(x => x.PaymentsReceived).HasForeignKey(x => x.ReceivedById).OnDelete(DeleteBehavior.SetNull);
    }
}
