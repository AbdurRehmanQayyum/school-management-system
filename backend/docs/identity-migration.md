# ASP.NET Core Identity migration

The backend now uses ASP.NET Core Identity with the existing JWT bearer contract. Login/setup response shapes, JWT claim names, issuer, audience, algorithm, expiry, non-auth endpoints, validation and CORS remain compatible with W1.

The replacement migration is **`20261124143015_Initial`** in `src/SchoolManagement.Infrastructure/Persistence/Migrations/`. This is a fresh-schema reset, not an incremental migration of existing BCrypt users.

## Reset the local database and seed

First replace `YOUR_PASSWORD` in `src/SchoolManagement.Api/appsettings.Development.json` with the real PostgreSQL password. Stop any running backend process and close connections to `school_management` before dropping it.

From the backend root, using `psql` on PATH or `E:\PostgreSQL\bin\psql.exe`:

```powershell
dotnet restore
dotnet tool restore
$env:ASPNETCORE_ENVIRONMENT = 'Development'

psql -h localhost -p 5432 -U postgres -d postgres -c 'DROP DATABASE IF EXISTS school_management;'
psql -h localhost -p 5432 -U postgres -d postgres -c 'CREATE DATABASE school_management;'

dotnet ef database update -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api
dotnet run --project src/SchoolManagement.Api -- seed
dotnet run --project src/SchoolManagement.Api
```

The old migration has already been removed from the source folder and the replacement Initial is committed as source. Do not run `migrations add Initial` again. The prior migration is retained only in the ignored `.verification/identity-before/Migrations` directory for comparison.

DEMO credentials remain `DEMO / admin / admin12345`. Sign out of existing frontend sessions after resetting the database because newly seeded school/user IDs differ.

The configured development password was still the placeholder during implementation, and authentication to the normal PostgreSQL instance failed. The regular `school_management` database was therefore not dropped or reset. Verification used a separate local PostgreSQL instance on port 55432 and database `school_management_identity_verify`.

## Model and service changes

- `Infrastructure/Identity/ApplicationUser` inherits `IdentityUser<string>` and carries the existing SchoolId, TeacherId, StudentId, flags and timestamps.
- `AppDbContext` uses the explicit string-key base `IdentityDbContext<ApplicationUser, IdentityRole<string>, string>` and calls `base.OnModelCreating` before applying configurations. The one-parameter context base requires the non-generic `IdentityUser` subclass and cannot be paired directly with the requested `IdentityUser<string>` declaration.
- Domain remains free of Identity/EF types and package references. Application continues to reference Domain only, with no external libraries.
- `AuthService` and `SetupService` implementations live in Infrastructure because they depend on Identity managers and the EF transaction. Their public service contracts remain in Application, and login/setup signatures and HTTP DTOs are retained.
- `JwtUser` is an Application record containing the four token-subject fields. It replaces the deleted Domain.User parameter in `IJwtTokenGenerator`; token generation logic and claims remain unchanged. `CurrentUserService` is unchanged.
- `ISchoolRepository.CreateSetupAsync` no longer accepts a Domain.User. It persists school/campus/session within SetupService's transaction; UserManager and role assignment participate in that same context/transaction. All other repository behavior is unchanged.
- Identity-dependent navigation properties were removed from eight Domain classes with user approval. Five EF mappings now point to ApplicationUser; all original foreign-key scalar fields and relationship delete behaviors remain. The user-side convenience collections live on ApplicationUser.

## Identity behavior

`AddIdentityCore` registers roles, EF stores, SignInManager and default token providers. It registers no Identity UI or cookie authentication handlers. JWT bearer remains the explicit authenticate/challenge scheme. Login uses `CheckPasswordSignInAsync(..., lockoutOnFailure: true)` and never calls cookie-producing sign-in methods.

Passwords require at least 8 characters and one digit. Uppercase, lowercase and punctuation are not required. Identity's built-in password hasher replaces BCrypt. The existing FluentValidation request rules, including the 72-byte password cap, remain unchanged for API compatibility; Identity policy failures map to `errors["principal.password"]`.

Five failed attempts lock an account for five minutes. Lockout failures use the same generic login response. Successful sign-in resets the failed-attempt counter. The IsActive flag is checked before login, and LastLoginAt is saved through UserManager.

Usernames normalize using Identity's normalizer and are unique **within a school**. The old global UserNameIndex is non-unique, and `(SchoolId, NormalizedUserName)` has a unique index. `SchoolUserValidator` replaces the global default duplicate-name validator while retaining username-character validation. All login/seed/current-user lookups scope explicitly by SchoolId; they do not call global `FindByNameAsync`.

The seed ensures PRINCIPAL, TEACHER and STUDENT roles through RoleManager and creates/assigns the DEMO principal through UserManager. It uses transaction-scoped advisory locks and is repeatable without resetting existing users' passwords or lockout state. Setup also ensures these roles, so registering a school works before the optional DEMO seed has been run.

## GET /api/auth/me

Requires a valid JWT bearer token. The response is:

```json
{
  "id": "user-id",
  "username": "admin",
  "role": "PRINCIPAL",
  "schoolId": "school-id",
  "schoolName": "Demo School",
  "activeSession": { "id": "session-id", "name": "2025-26" }
}
```

ActiveSession is null when the school has no active session. User lookup matches both token user ID and school ID, checks IsActive, and reads the role from Identity. Missing/inactive/mismatched users return 401. A small Application SessionService reads the existing school-scoped ISessionRepository. No new session-management endpoints are introduced.

This endpoint is available for the frontend's SessionBadge integration. This backend-only refactor leaves the frontend source unchanged.

## Table-count correction

Standard role-enabled Identity creates **seven** tables, not six:

```text
AspNetUsers
AspNetRoles
AspNetUserRoles
AspNetUserClaims
AspNetRoleClaims
AspNetUserLogins
AspNetUserTokens
```

Replacing the old User table results in **22 business + 7 Identity = 29 tables**, excluding `__EFMigrationsHistory`. Dropping AspNetRoleClaims merely to reach 28 would remove part of the standard Identity model. The schema checks use the actual standard model. Email/NormalizedEmail remain present as standard Identity columns; unique email is disabled and email login is not implemented.

Only `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 10.0.12 was added directly. BCrypt.Net-Next was removed. No Identity UI package is installed; configuration binder support was already available through the existing framework/dependencies.

## Files

Added:

- `Application/DTOs/Auth/JwtUser.cs`, `CurrentUserDto.cs`
- `Application/Interfaces/Services/ISessionService.cs`, `Application/Services/SessionService.cs`
- `Infrastructure/Identity/ApplicationUser.cs`, `AuthService.cs`, `SetupService.cs`, `SchoolUserValidator.cs`, `IdentityResultExtensions.cs`, `IdentityRoleSeeder.cs`
- `Infrastructure/Persistence/Configurations/ApplicationUserConfiguration.cs`
- replacement `20261124143015_Initial.cs`, designer and model snapshot
- this migration/run guide

Deleted/replaced:

- `Domain/Entities/User.cs`
- `Application/Interfaces/Authentication/IPasswordHasher.cs`, `Interfaces/Repositories/IUserRepository.cs`
- `Application/Services/AuthService.cs`, `SetupService.cs` (implementations relocated)
- `Infrastructure/Authentication/PasswordHasher.cs`
- `Infrastructure/Persistence/Repositories/UserRepository.cs`, `Configurations/UserConfiguration.cs`
- the old `20261124125500_Initial` migration and designer

Modified:

- auth/JWT/school-bootstrap contracts and JWT generator's parameter type
- AppDbContext, auth DI/Program registrations, DemoSeeder, AuthController
- the eight auth navigation declarations and five corresponding EF mappings
- Infrastructure project/package locks, API transitive lock file
- `scripts/verify-api.mjs`, `scripts/verify-schema.sql`, README and file inventory

## Verification

```powershell
dotnet build SchoolManagement.sln -c Release -warnaserror
dotnet ef migrations has-pending-model-changes -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api
```

Against a disposable migrated/seeded database, before creating test users:

```powershell
psql -h localhost -U postgres -d school_management -v seed_only=true -f scripts/verify-schema.sql
```

With the API running:

```powershell
node scripts/verify-api.mjs
psql -h localhost -U postgres -d school_management -f scripts/verify-schema.sql
```

The optional seed_only check asserts exactly one user and one role assignment immediately after a fresh seed. Normal schema verification can run after API tests create additional isolated schools/users.

Verified on PostgreSQL 18: fresh migration, repeatable seed (3 roles/1 principal), 151 API assertions preserving W1 coverage, Identity/password/lockout tests, and schema checks. The unchanged frontend also passed all 119 HTTP integration assertions. A catalog comparison against the old W1 verification database confirmed that all 171 columns and 37 foreign-key definitions of the 22 non-user business tables are unchanged, including delete behavior (with User references now targeting AspNetUsers). The replacement migration has no pending model changes.
