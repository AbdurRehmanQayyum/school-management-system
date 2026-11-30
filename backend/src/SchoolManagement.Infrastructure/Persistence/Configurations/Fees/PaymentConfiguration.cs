using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Fees;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Fees;

public sealed class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("Payment", "fees");
        builder.HasKey(x => x.Id).HasName("PK_Fees_Payment");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.Method).HasConversion<string>();
        builder.HasIndex(x => x.SchoolId);
        builder.HasOne<SchoolManagement.Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.SchoolId, x.ReceiptNo }).IsUnique();
        builder.HasIndex(x => new { x.SchoolId, x.PaidAt });
        builder.HasOne(x => x.Student).WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<SchoolManagement.Infrastructure.Identity.ApplicationUser>().WithMany().HasForeignKey(x => x.ReceivedByUserId).OnDelete(DeleteBehavior.SetNull);
    }
}
