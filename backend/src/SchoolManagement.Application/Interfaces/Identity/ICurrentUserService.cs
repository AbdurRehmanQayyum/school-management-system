using SchoolManagement.Domain.Enums;

namespace SchoolManagement.Application.Interfaces.Identity;

public interface ICurrentUserService
{
    string UserId { get; }
    string SchoolId { get; }
    Role Role { get; }
}
