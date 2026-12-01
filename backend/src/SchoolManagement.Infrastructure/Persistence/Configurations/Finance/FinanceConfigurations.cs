using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolManagement.Domain.Entities.Finance;
using SchoolManagement.Infrastructure.Identity;
using Expense = SchoolManagement.Domain.Entities.Finance.Expense;

namespace SchoolManagement.Infrastructure.Persistence.Configurations.Finance;

public sealed class ExpenseCategoryConfiguration : IEntityTypeConfiguration<ExpenseCategory>
{
    public void Configure(EntityTypeBuilder<ExpenseCategory> builder)
    {
        builder.ToTable("ExpenseCategory", "finance");
        builder.HasKey(x => x.Id).HasName("PK_Finance_ExpenseCategory");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Name).HasMaxLength(200);
        builder.HasIndex(x => new { x.SchoolId, x.Name }).IsUnique().HasDatabaseName("UX_ExpenseCategory_School_Name");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
    }
}
public sealed class ExpenseConfiguration : IEntityTypeConfiguration<Expense>
{
    public void Configure(EntityTypeBuilder<Expense> builder)
    {
        builder.ToTable("Expense", "finance");
        builder.HasKey(x => x.Id).HasName("PK_Finance_Expense");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.VoucherNo).HasMaxLength(100);
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.PaidTo).HasMaxLength(200);
        builder.HasIndex(x => new { x.SchoolId, x.VoucherNo }).IsUnique().HasDatabaseName("UX_Expense_School_Voucher");
        builder.HasIndex(x => new { x.SchoolId, x.ExpenseDate });
        builder.HasIndex(x => new { x.SchoolId, x.CategoryId, x.ExpenseDate });
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.SetNull);
    }
}
public sealed class IncomeRecordConfiguration : IEntityTypeConfiguration<IncomeRecord>
{
    public void Configure(EntityTypeBuilder<IncomeRecord> builder)
    {
        builder.ToTable("IncomeRecord", "finance");
        builder.HasKey(x => x.Id).HasName("PK_Finance_IncomeRecord");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.IncomeNo).HasMaxLength(100);
        builder.Property(x => x.Source).HasMaxLength(100);
        builder.Property(x => x.Amount).HasPrecision(18, 2);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.HasIndex(x => new { x.SchoolId, x.IncomeNo }).IsUnique().HasDatabaseName("UX_IncomeRecord_School_Number");
        builder.HasIndex(x => new { x.SchoolId, x.IncomeDate });
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.ReceivedByUserId).OnDelete(DeleteBehavior.SetNull);
    }
}
public sealed class FinanceCounterConfiguration : IEntityTypeConfiguration<FinanceCounter>
{
    public void Configure(EntityTypeBuilder<FinanceCounter> builder)
    {
        builder.ToTable("FinanceCounter", "finance");
        builder.HasKey(x => x.Id).HasName("PK_Finance_FinanceCounter");
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.CounterType).HasConversion<string>();
        builder.HasIndex(x => new { x.SchoolId, x.CounterType }).IsUnique().HasDatabaseName("UX_FinanceCounter_School_Type");
        builder.HasOne<Domain.Entities.School>().WithMany().HasForeignKey(x => x.SchoolId).OnDelete(DeleteBehavior.Restrict);
    }
}
