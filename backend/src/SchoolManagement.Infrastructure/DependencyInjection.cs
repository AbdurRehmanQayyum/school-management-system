using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SchoolManagement.Application.Interfaces.Authentication;
using SchoolManagement.Application.Interfaces.Identity;
using SchoolManagement.Application.Interfaces.Repositories;
using SchoolManagement.Infrastructure.Authentication;
using SchoolManagement.Infrastructure.Persistence;
using SchoolManagement.Infrastructure.Persistence.Repositories;
using SchoolManagement.Infrastructure.Identity;
using Microsoft.AspNetCore.Authentication;
using SchoolManagement.Application.Interfaces.Services;
using SchoolManagement.Infrastructure.Fees;
using SchoolManagement.Infrastructure.Persistence.Repositories.Fees;
using SchoolManagement.Infrastructure.AttendanceTracking;
using SchoolManagement.Infrastructure.Persistence.Repositories.AttendanceTracking;
using SchoolManagement.Infrastructure.Exams;
using SchoolManagement.Infrastructure.Persistence.Repositories.Exams;
using SchoolManagement.Infrastructure.Finance;
using SchoolManagement.Infrastructure.Persistence.Repositories.Finance;

namespace SchoolManagement.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        // DbContext
        services.AddDbContext<AppDbContext>(options => options.UseNpgsql(configuration.GetConnectionString("Default") ?? throw new InvalidOperationException("ConnectionStrings:Default is required.")));

        // Repositories
        services.AddScoped<IStudentRepository, StudentRepository>();
        services.AddScoped<IClassRepository, ClassRepository>();
        services.AddScoped<ISectionRepository, SectionRepository>();
        services.AddScoped<ISubjectRepository, SubjectRepository>();
        services.AddScoped<ICampusRepository, CampusRepository>();
        services.AddScoped<ISchoolRepository, SchoolRepository>();
        services.AddScoped<ISessionRepository, SessionRepository>();
        services.AddScoped<IFeeHeadRepository, FeeHeadRepository>();
        services.AddScoped<IBillRepository, BillRepository>();
        services.AddScoped<IPaymentRepository, PaymentRepository>();
        services.AddScoped<IFeeUnitOfWork, FeeUnitOfWork>();
        services.AddScoped<IFeeService, FeeService>();
        services.AddScoped<IClaimsTransformation, FinanceRoleClaimsTransformation>();
        services.AddScoped<IAttendanceRepository, AttendanceRepository>();
        services.AddScoped<IAttendanceService, AttendanceService>();
        services.AddScoped<IExamRepository, ExamRepository>();
        services.AddScoped<IExamUnitOfWork, ExamUnitOfWork>();
        services.AddScoped<IExamService, ExamService>();
        services.AddScoped<IExamSessionLookup, ExamSessionLookup>();
        services.AddScoped<IFinanceRepository, FinanceRepository>();
        services.AddScoped<IFinanceUnitOfWork, FinanceUnitOfWork>();
        services.AddScoped<IFinanceService, FinanceService>();
        services.AddScoped<IHomeworkRepository, Persistence.Repositories.SchoolWork.HomeworkRepository>();
        services.AddScoped<IAnnouncementRepository, Persistence.Repositories.SchoolWork.AnnouncementRepository>();
        services.AddScoped<IParentRepository, Persistence.Repositories.SchoolWork.ParentRepository>();
        services.AddScoped<IPortalRepository, Persistence.Repositories.SchoolWork.PortalRepository>();
        services.AddScoped<IHomeworkService, SchoolWork.HomeworkService>();
        services.AddScoped<IAnnouncementService, SchoolWork.AnnouncementService>();
        services.AddScoped<IParentService, ParentService>();
        services.AddScoped<IPortalService, SchoolWork.PortalService>();
        services.AddScoped<ITeacherRepository, Persistence.Repositories.Teaching.TeacherRepository>();
        services.AddScoped<ITeacherScopeRepository, Persistence.Repositories.Teaching.TeacherScopeRepository>();
        services.AddScoped<ITeacherService, Teaching.TeacherService>();
        services.AddScoped<ITeacherScopeResolver, Teaching.TeacherScopeResolver>();
        services.AddScoped<ITeacherAccountService, TeacherAccountService>();

        // Identity core + role stores; CheckPasswordSignInAsync never issues cookies.
        services.AddIdentityCore<ApplicationUser>(options =>
        {
            options.Password.RequiredLength = 8;
            options.Password.RequireDigit = true;
            options.Password.RequireNonAlphanumeric = false;
            options.Password.RequireUppercase = false;
            options.Password.RequireLowercase = false;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.AllowedForNewUsers = true;
            options.User.RequireUniqueEmail = false;
        })
            .AddRoles<IdentityRole<string>>()
            .AddSignInManager()
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();
        services.RemoveAll<IUserValidator<ApplicationUser>>();
        services.AddScoped<IUserValidator<ApplicationUser>, SchoolUserValidator>();

        // Cross-cutting
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        return services;
    }
}
