using SchoolManagement.Application.DTOs.Auth;

namespace SchoolManagement.Application.Interfaces.Authentication;

public interface IJwtTokenGenerator
{
    string Generate(JwtUser user);
}
