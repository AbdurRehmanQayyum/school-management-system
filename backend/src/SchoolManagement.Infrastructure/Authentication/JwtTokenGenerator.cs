using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using SchoolManagement.Application.Interfaces.Authentication;
using SchoolManagement.Application.DTOs.Auth;

namespace SchoolManagement.Infrastructure.Authentication;

public sealed class JwtTokenGenerator(IConfiguration configuration) : IJwtTokenGenerator
{
    public string Generate(JwtUser user)
    {
        var secret = configuration["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt:Secret is required.");
        var now = DateTime.UtcNow;
        var token = new JwtSecurityToken(issuer: "SchoolManagement.Api", audience: "SchoolManagement.Client", claims: [new Claim("sub", user.Id), new Claim("schoolId", user.SchoolId), new Claim("role", user.Role.ToString()), new Claim("username", user.Username)], notBefore: now, expires: now.AddHours(8), signingCredentials: new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret)), SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
