using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Infrastructure.Identity;

namespace SchoolManagement.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ApplicationUser, IdentityRole<string>, string>(options)
{
    public DbSet<School> Schools => Set<School>();
    public DbSet<Campus> Campuses => Set<Campus>();
    public DbSet<AcademicSession> AcademicSessions => Set<AcademicSession>();
    public DbSet<Class> Classes => Set<Class>();
    public DbSet<Section> Sections => Set<Section>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Teacher> Teachers => Set<Teacher>();
    public DbSet<TeacherAssignment> TeacherAssignments => Set<TeacherAssignment>();
    public DbSet<FeeHead> FeeHeads => Set<FeeHead>();
    public DbSet<FeeChallan> FeeChallans => Set<FeeChallan>();
    public DbSet<FeeChallanItem> FeeChallanItems => Set<FeeChallanItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<AttendanceSheet> AttendanceSheets => Set<AttendanceSheet>();
    public DbSet<Attendance> Attendances => Set<Attendance>();
    public DbSet<ExamType> ExamTypes => Set<ExamType>();
    public DbSet<Exam> Exams => Set<Exam>();
    public DbSet<MarksEntry> MarksEntrys => Set<MarksEntry>();
    public DbSet<SalaryPayment> SalaryPayments => Set<SalaryPayment>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Homework> Homeworks => Set<Homework>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Domain.Entities.Fees.FeeHead> BillingFeeHeads => Set<Domain.Entities.Fees.FeeHead>();
    public DbSet<Domain.Entities.Fees.StudentFeePlan> StudentFeePlans => Set<Domain.Entities.Fees.StudentFeePlan>();
    public DbSet<Domain.Entities.Fees.FeeBill> FeeBills => Set<Domain.Entities.Fees.FeeBill>();
    public DbSet<Domain.Entities.Fees.FeeBillItem> FeeBillItems => Set<Domain.Entities.Fees.FeeBillItem>();
    public DbSet<Domain.Entities.Fees.Payment> FeePayments => Set<Domain.Entities.Fees.Payment>();
    public DbSet<Domain.Entities.Fees.PaymentAllocation> PaymentAllocations => Set<Domain.Entities.Fees.PaymentAllocation>();
    public DbSet<Domain.Entities.Fees.FeeCounter> FeeCounters => Set<Domain.Entities.Fees.FeeCounter>();
    public DbSet<StudentAttendance> StudentAttendances => Set<StudentAttendance>();
    public DbSet<Domain.Entities.Exams.ExamType> ExaminationTypes => Set<Domain.Entities.Exams.ExamType>();
    public DbSet<Domain.Entities.Exams.Exam> Examinations => Set<Domain.Entities.Exams.Exam>();
    public DbSet<Domain.Entities.Exams.ExamSubject> ExamSubjects => Set<Domain.Entities.Exams.ExamSubject>();
    public DbSet<Domain.Entities.Exams.ExamMark> ExamMarks => Set<Domain.Entities.Exams.ExamMark>();
    public DbSet<Domain.Entities.Exams.GradeScale> GradeScales => Set<Domain.Entities.Exams.GradeScale>();
    public DbSet<Domain.Entities.Finance.ExpenseCategory> ExpenseCategories => Set<Domain.Entities.Finance.ExpenseCategory>();
    public DbSet<Domain.Entities.Finance.Expense> FinanceExpenses => Set<Domain.Entities.Finance.Expense>();
    public DbSet<Domain.Entities.Finance.IncomeRecord> IncomeRecords => Set<Domain.Entities.Finance.IncomeRecord>();
    public DbSet<Domain.Entities.Finance.FinanceCounter> FinanceCounters => Set<Domain.Entities.Finance.FinanceCounter>();
    public DbSet<Domain.Entities.SchoolWork.Homework> AssignedHomework => Set<Domain.Entities.SchoolWork.Homework>();
    public DbSet<Domain.Entities.SchoolWork.Announcement> SchoolAnnouncements => Set<Domain.Entities.SchoolWork.Announcement>();
    public DbSet<Domain.Entities.Teaching.Teacher> TeachingTeachers => Set<Domain.Entities.Teaching.Teacher>();
    public DbSet<Domain.Entities.Teaching.TeacherAssignment> TeachingAssignments => Set<Domain.Entities.Teaching.TeacherAssignment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    // Audit through EF metadata so Domain needs no persistence-specific interface.
    private void ApplyAuditTimestamps()
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries().Where(x => x.State is EntityState.Added or EntityState.Modified))
        {
            if (entry.State == EntityState.Added && entry.Metadata.FindProperty("CreatedAt") is not null) entry.Property("CreatedAt").CurrentValue = now;
            if (entry.Metadata.FindProperty("UpdatedAt") is not null) entry.Property("UpdatedAt").CurrentValue = now;
            if (entry.State == EntityState.Modified && entry.Metadata.FindProperty("CreatedAt") is not null) entry.Property("CreatedAt").IsModified = false;
        }
    }
    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ApplyAuditTimestamps();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }
    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        ApplyAuditTimestamps();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }
}
