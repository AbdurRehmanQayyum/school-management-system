using SchoolManagement.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Infrastructure.Persistence.Configurations;

public sealed class SalaryPaymentConfiguration : IEntityTypeConfiguration<SalaryPayment>
{
    public void Configure(EntityTypeBuilder<SalaryPayment> builder)
    {
        builder.ToTable("SalaryPayment");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Method).HasDefaultValue(PaymentMethod.CASH);
        builder.Property(x => x.Method).HasConversion<string>();
        builder.Property(x => x.PaidAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasIndex(x => new { x.TeacherId, x.Month }).IsUnique();
        builder.HasOne(x => x.Teacher).WithMany(x => x.SalaryPayments).HasForeignKey(x => x.TeacherId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany(x => x.SalariesPaid).HasForeignKey(x => x.PaidById).OnDelete(DeleteBehavior.SetNull);
    }
}
