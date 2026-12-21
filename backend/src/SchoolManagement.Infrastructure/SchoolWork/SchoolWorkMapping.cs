using SchoolManagement.Application.DTOs.Homework;
using SchoolManagement.Domain.Entities.SchoolWork;

namespace SchoolManagement.Infrastructure.SchoolWork;

internal static class SchoolWorkMapping
{
    internal static HomeworkDto Homework(Homework x) => new(x.Id, x.ClassId, x.SectionId, x.SubjectId, x.Title, x.Description, x.AssignedDate, x.DueDate, x.CreatedByUserId, x.CreatedAt, x.UpdatedAt);
    internal static AnnouncementDto Announcement(Announcement x) => new(x.Id, x.Title, x.Body, x.ClassId, x.PublishedAt, x.CreatedByUserId, x.CreatedAt, x.UpdatedAt);
}
