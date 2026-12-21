using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Domain.Entities.SchoolWork;
using SchoolManagement.Infrastructure.Identity;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.SchoolWork;

public static class HomeworkPortalDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var users = services.GetRequiredService<UserManager<ApplicationUser>>();
        // The caller already ensures all Identity roles through the existing role seeder.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var adminId = await db.Users.Where(x => x.SchoolId == schoolId && x.NormalizedUserName == "ADMIN").Select(x => x.Id).SingleAsync(ct);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var sections = await db.Sections.Where(x => x.Class.Campus.SchoolId == schoolId).OrderBy(x => x.Class.Level).ThenBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
        var subjects = await db.Subjects.Where(x => x.Class.Campus.SchoolId == schoolId).OrderBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
        var homework = await db.AssignedHomework.Where(x => x.SchoolId == schoolId).ToListAsync(ct);
        foreach (var section in sections)
        {
            var choices = subjects.Where(x => x.ClassId == section.ClassId).Take(2).ToList();
            for (var index = 0; index < choices.Count; index++)
            {
                var subject = choices[index]; var title = index == 0 ? "DEMO: revision practice" : "DEMO: upcoming practice";
                if (homework.Any(x => x.ClassId == section.ClassId && x.SectionId == section.Id && x.SubjectId == subject.Id && x.Title == title)) continue;
                db.AssignedHomework.Add(new() { SchoolId = schoolId, ClassId = section.ClassId, SectionId = section.Id, SubjectId = subject.Id, Title = title, Description = $"Complete the {subject.Name} practice questions and bring your notebook.", AssignedDate = today.AddDays(index == 0 ? -4 : 0), DueDate = today.AddDays(index == 0 ? -1 : 3), CreatedByUserId = adminId });
            }
        }
        var announcements = await db.SchoolAnnouncements.Where(x => x.SchoolId == schoolId).ToListAsync(ct);
        (string Title, string Body, string? ClassId)[] notices = [
            ("DEMO: welcome to the parent portal", "View your child's homework, attendance, fees and published report cards here.", null),
            ("DEMO: school office hours", "The school office is open on weekdays. Please contact reception for appointments.", null),
            ("DEMO: class notebook reminder", "Please send the completed practice notebook to class.", sections.FirstOrDefault()?.ClassId)
        ];
        foreach (var notice in notices)
            if (!announcements.Any(x => x.Title == notice.Title && x.ClassId == notice.ClassId))
                db.SchoolAnnouncements.Add(new Announcement { SchoolId = schoolId, Title = notice.Title, Body = notice.Body, ClassId = notice.ClassId, CreatedByUserId = adminId });
        await db.SaveChangesAsync(ct);
        var students = await db.Students.Where(x => x.Campus.SchoolId == schoolId && x.AdmissionNo.StartsWith("DEMO-")).OrderBy(x => x.AdmissionNo).Take(3).ToListAsync(ct);
        for (var index = 0; index < students.Count; index++)
        {
            var username = $"parent{index + 1}"; var normalized = users.NormalizeName(username);
            // Existing accounts, passwords, activity flags and timestamps are never overwritten.
            if (await users.Users.AnyAsync(x => x.SchoolId == schoolId && x.NormalizedUserName == normalized, ct)) continue;
            var student = students[index];
            var parent = new ApplicationUser { SchoolId = schoolId, StudentId = student.Id, UserName = username, IsActive = true, MustChangePassword = false, LockoutEnabled = true };
            (await users.CreateAsync(parent, "parent123")).EnsureSucceeded();
            (await users.AddToRoleAsync(parent, "PARENT")).EnsureSucceeded();
            (await users.AddClaimAsync(parent, new Claim(ParentService.DisplayNameClaim, student.FatherName))).EnsureSucceeded();
        }
        await transaction.CommitAsync(ct);
    }
}
