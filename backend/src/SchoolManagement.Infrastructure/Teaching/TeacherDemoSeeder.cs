using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SchoolManagement.Domain.Entities.Teaching;
using SchoolManagement.Infrastructure.Identity;
using SchoolManagement.Infrastructure.Persistence;

namespace SchoolManagement.Infrastructure.Teaching;

public static class TeacherDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services, string schoolId, CancellationToken ct)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var users = services.GetRequiredService<UserManager<ApplicationUser>>();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        (string Id, string Name, string Designation)[] definitions = [
            ("76a01e00000000000000000000000001", "Muhammad Imran", "Senior Teacher"),
            ("76a01e00000000000000000000000002", "Ayesha Farooq", "English Teacher"),
            ("76a01e00000000000000000000000003", "Usman Khalid", "Science Teacher"),
            ("76a01e00000000000000000000000004", "Sana Riaz", "Subject Teacher"),
            ("76a01e00000000000000000000000005", "Ahmed Tariq", "Subject Teacher")
        ];
        var profiles = new List<Teacher>();
        for (var index = 0; index < definitions.Length; index++)
        {
            var definition = definitions[index];
            var teacher = await db.TeachingTeachers.FirstOrDefaultAsync(x => x.SchoolId == schoolId && x.Id == definition.Id, ct);
            if (teacher is null)
            {
                teacher = new Teacher { SchoolId = schoolId, Name = definition.Name, Designation = definition.Designation, Phone = $"0300123400{index}", Qualification = "B.Ed.", JoiningDate = today.AddYears(-1), Salary = 30000m + index * 2500m };
                db.Entry(teacher).Property(x => x.Id).CurrentValue = definition.Id;
                db.TeachingTeachers.Add(teacher);
            }
            profiles.Add(teacher);
        }
        var sections = await db.Sections.Where(x => x.Class.Campus.SchoolId == schoolId).OrderBy(x => x.Class.Level).ThenBy(x => x.ClassId).ThenBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
        var subjects = await db.Subjects.Where(x => x.Class.Campus.SchoolId == schoolId).OrderBy(x => x.Name).ThenBy(x => x.Id).ToListAsync(ct);
        var assignments = await db.TeachingAssignments.Where(x => x.SchoolId == schoolId).ToListAsync(ct);
        for (var groupIndex = 0; groupIndex < sections.Count; groupIndex++)
        {
            var section = sections[groupIndex];
            var groupSubjects = subjects.Where(x => x.ClassId == section.ClassId).ToList();
            for (var subjectIndex = 0; subjectIndex < groupSubjects.Count; subjectIndex++)
            {
                // One homeroom teacher plus three subject teachers; all five subjects covered.
                int[] offsets = [0, 1, 2, 2, 3];
                var teacher = profiles[(groupIndex + offsets[subjectIndex % offsets.Length]) % profiles.Count];
                var subject = groupSubjects[subjectIndex];
                if (assignments.Any(x => x.TeacherId == teacher.Id && x.ClassId == section.ClassId && x.SectionId == section.Id && x.SubjectId == subject.Id)) continue;
                var classTeacher = subjectIndex == 0 && !assignments.Any(x => x.ClassId == section.ClassId && x.SectionId == section.Id && x.IsClassTeacher);
                var row = new TeacherAssignment { SchoolId = schoolId, TeacherId = teacher.Id, ClassId = section.ClassId, SectionId = section.Id, SubjectId = subject.Id, IsClassTeacher = classTeacher };
                db.TeachingAssignments.Add(row); assignments.Add(row);
            }
        }
        await db.SaveChangesAsync(ct);
        for (var index = 0; index < 2; index++)
        {
            var username = $"teacher{index + 1}"; var normalized = users.NormalizeName(username);
            // Stable profile IDs and usernames preserve edited profiles, assignments and credentials.
            if (await users.Users.AnyAsync(x => x.SchoolId == schoolId && x.NormalizedUserName == normalized, ct)) continue;
            var user = new ApplicationUser { SchoolId = schoolId, TeacherId = profiles[index].Id, UserName = username, IsActive = true, MustChangePassword = false, LockoutEnabled = true };
            (await users.CreateAsync(user, "teacher123")).EnsureSucceeded();
            (await users.AddToRoleAsync(user, "TEACHER")).EnsureSucceeded();
        }
        await transaction.CommitAsync(ct);
    }
}
