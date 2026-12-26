using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SchoolManagement.Domain.Entities;
using SchoolManagement.Domain.Enums;
using SchoolManagement.Infrastructure.Identity;

namespace SchoolManagement.Infrastructure.Persistence;

public static class DemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("DemoSeeder");
        var users = services.GetRequiredService<UserManager<ApplicationUser>>();
        var roles = services.GetRequiredService<RoleManager<IdentityRole<string>>>();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Transaction-scoped advisory lock makes repeated/concurrent seed runs idempotent.
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(735190241)", cancellationToken);
        await IdentityRoleSeeder.EnsureAsync(roles, db, cancellationToken);
        var existingSchool = await db.Schools.SingleOrDefaultAsync(x => x.Code == "DEMO", cancellationToken);
        if (existingSchool is not null)
        {
            await EnsurePrincipalAsync(users, existingSchool, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            await Fees.FeeDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            await AttendanceTracking.AttendanceDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            await Exams.ExamDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            await Finance.FinanceDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            await SchoolWork.HomeworkPortalDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            await Teaching.TeacherDemoSeeder.SeedAsync(services, existingSchool.Id, cancellationToken);
            logger.LogInformation("DEMO already exists; Identity roles and principal ensured, school data unchanged.");
            return;
        }
        var school = new School { Name = "Demo School", Code = "DEMO", OwnerName = "Muhammad Ahmed" };
        var campus = new Campus { SchoolId = school.Id, Name = "Main Campus" };
        var session = new AcademicSession { SchoolId = school.Id, Name = "2025-26", StartDate = new DateOnly(2025, 4, 1), EndDate = new DateOnly(2026, 3, 31), IsActive = true };
        db.AddRange(school, campus, session);
        string[] names = ["Muhammad Ali", "Ahmed Raza", "Hassan Ahmed", "Ayesha Khan", "Fatima Zahra", "Zainab Ali", "Usman Tariq", "Bilal Hussain", "Hamza Shah", "Maryam Iqbal", "Hafsa Noor", "Iqra Aslam", "Abdullah Saeed", "Ibrahim Khalid", "Yousuf Malik", "Khadija Ahmed", "Hania Salman", "Alina Farooq", "Saad Javed", "Umar Farooq", "Talha Nadeem", "Maham Arif", "Eman Shahid", "Areeba Naeem", "Daniyal Ashraf", "Huzaifa Asif", "Mustafa Kamran", "Anaya Rizwan", "Sana Imran", "Noor Fatima"];
        string[] fathers = ["Muhammad Akram", "Tariq Mahmood", "Shahid Iqbal", "Imran Ahmed", "Khalid Hussain", "Aslam Khan", "Javed Iqbal", "Nadeem Asif", "Rizwan Ali", "Salman Farooq"];
        var index = 0;
        for (var level = 1; level <= 5; level++)
        {
            var schoolClass = new Class { CampusId = campus.Id, Name = $"Class {level}", Level = level };
            db.Classes.Add(schoolClass);
            foreach (var subject in new[] { "English", "Urdu", "Math", "Science", "Islamiat" }) db.Subjects.Add(new Subject { ClassId = schoolClass.Id, Name = subject });
            foreach (var sectionName in new[] { "A", "B" })
            {
                var section = new Section { ClassId = schoolClass.Id, Name = sectionName };
                db.Sections.Add(section);
                for (var roll = 1; roll <= 3; roll++)
                {
                    db.Students.Add(new Student { CampusId = campus.Id, SectionId = section.Id, AdmissionNo = $"DEMO-{index + 1:000}", RollNo = roll, Name = names[index], FatherName = fathers[index % fathers.Length], DateOfBirth = new DateOnly(2019 - level, index % 12 + 1, index % 27 + 1), Mobile = $"0300{1234500 + index}", Address = "Lahore, Pakistan" });
                    index++;
                }
            }
        }
        await db.SaveChangesAsync(cancellationToken);
        await EnsurePrincipalAsync(users, school, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        await Fees.FeeDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        await AttendanceTracking.AttendanceDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        await Exams.ExamDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        await Finance.FinanceDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        await SchoolWork.HomeworkPortalDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        await Teaching.TeacherDemoSeeder.SeedAsync(services, school.Id, cancellationToken);
        logger.LogInformation("Seeded DEMO: 5 classes, 10 sections, 25 subjects and 30 students.");
    }

    private static async Task EnsurePrincipalAsync(UserManager<ApplicationUser> users, School school, CancellationToken cancellationToken)
    {
        var normalized = users.NormalizeName("admin");
        var admin = await users.Users.SingleOrDefaultAsync(user => user.SchoolId == school.Id && user.NormalizedUserName == normalized, cancellationToken);
        if (admin is null)
        {
            admin = new ApplicationUser { SchoolId = school.Id, UserName = "admin", MustChangePassword = false, IsActive = true, LockoutEnabled = true };
            (await users.CreateAsync(admin, "admin12345")).EnsureSucceeded();
        }
        if (!await users.IsInRoleAsync(admin, nameof(Role.PRINCIPAL)))
            (await users.AddToRoleAsync(admin, nameof(Role.PRINCIPAL))).EnsureSucceeded();
    }
}
