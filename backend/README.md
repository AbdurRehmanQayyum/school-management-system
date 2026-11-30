# School Management System — Backend W1

.NET 10 Web API for a multi-tenant school SaaS. Phase 1 implements school setup, principal JWT login, campuses, classes, sections, subjects, students, and school settings. All 22 business tables and seven ASP.NET Core Identity tables are mapped in the replacement initial PostgreSQL migration. Later-phase features have tables and entities only.

The auth layer now uses ASP.NET Core Identity + JWT. See [the Identity migration guide](docs/identity-migration.md) for the exact changes, table-count correction, database reset and re-seed commands, and `GET /api/auth/me`.

## Files and architecture

See [FILES.txt](FILES.txt) for the complete file inventory, organized by the required folder tree.

```text
SchoolManagement.sln
Directory.Build.props              # net10.0, nullable, Release warnings as errors
global.json                       # .NET 10 SDK selection
dotnet-tools.json                  # solution-local EF CLI 10.0.12
.editorconfig
.gitignore
src/
  SchoolManagement.Domain/
    Entities/                     # 22 business classes; no persistence annotations
    Enums/                        # all eight schema enums
    Exceptions/                   # domain + four HTTP-mapped exception types
  SchoolManagement.Application/
    Interfaces/
      Services/                   # nine contracts, including auth/setup/session
      Repositories/               # seven repository contracts
      Identity/                   # authenticated user/school/role
      Authentication/             # persistence-independent JWT contract
    DTOs/                         # records, grouped by feature; shared pagination
    Services/                     # business/session implementations + response mapping
  SchoolManagement.Infrastructure/
    Persistence/
      AppDbContext.cs
      Configurations/             # one Fluent API configuration per entity
      Migrations/                 # Initial, designer, and snapshot
      Repositories/               # seven asynchronous implementations
      DemoSeeder.cs
    Authentication/               # JWT and HTTP claims
    Identity/                     # ApplicationUser, auth/setup, validators, roles
    DependencyInjection.cs
  SchoolManagement.Api/
    Controllers/                  # seven controllers; service contracts only
    Middleware/                   # RFC 7807 errors and auth-failure logging
    Validation/                   # FluentValidation validators + async action filter
    Properties/launchSettings.json
    appsettings.json
    appsettings.Development.json  # local only; gitignored
    appsettings.Development.example.json
    Program.cs
scripts/
  verify-api.mjs
  verify-production.mjs
  verify-schema.sql
```

Each project includes a dependency-direction comment in its project file. Domain has no dependencies. Application references Domain only and has no package dependencies. Infrastructure implements persistence and authentication contracts. API controllers inject application service interfaces, and application services use repository and identity/authentication contracts.

## Run locally (PowerShell)

Prerequisites: .NET 10 SDK, PostgreSQL, and PostgreSQL's `psql` on PATH (or use its full path / pgAdmin).

From the repository root:

```powershell
dotnet restore
dotnet tool restore
```

`src/SchoolManagement.Api/appsettings.Development.json` has already been created locally with a random JWT secret and the requested connection-string placeholder. Replace `YOUR_PASSWORD` with your local PostgreSQL password. Leave this file untracked. For a fresh checkout, copy the example first:

```powershell
Copy-Item src/SchoolManagement.Api/appsettings.Development.example.json src/SchoolManagement.Api/appsettings.Development.json
```

After copying the example, replace its JWT marker with a randomly generated secret of at least 32 bytes. This command can generate one without writing it into a tracked file:

```powershell
dotnet user-secrets set 'Jwt:Secret' ([Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))) --project src/SchoolManagement.Api
```

Create the database manually:

```powershell
psql -h localhost -p 5432 -U postgres -d postgres -c 'CREATE DATABASE school_management;'
```

Or run `CREATE DATABASE school_management;` in pgAdmin. Then apply the committed migration, seed, and start:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet ef database update -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api
dotnet run --project src/SchoolManagement.Api -- seed
dotnet run --project src/SchoolManagement.Api
```

Swagger UI: **http://localhost:5000/swagger**. The `http` launch profile sets Development and port 5000. The migration is already committed; do not generate Initial again. Future migration creation should use `-o Persistence/Migrations` to preserve the required directory.

The explicit seed command is idempotent and transactional, uses a PostgreSQL advisory lock for concurrent runs, and is restricted to Development. It does not seed on ordinary startup. DEMO has Main Campus, active session `2025-26` (2025-04-01 through 2026-03-31), classes 1–5, sections A/B, 25 subjects, and 30 students. The session dates deliberately match the supplied seed specification.

Login using `POST /api/auth/login`:

```json
{
  "schoolCode": "DEMO",
  "username": "admin",
  "password": "admin12345"
}
```

Copy the returned `token` into Swagger's **Authorize** dialog. Tokens use HS256, issuer `SchoolManagement.Api`, audience `SchoolManagement.Client`, and an eight-hour lifetime. Claims are `sub`, `schoolId`, `role`, and `username`. Passwords use ASP.NET Core Identity?s built-in password hasher and require 8 characters plus a digit. The existing 72-byte request limit is retained for compatibility. Failed login locks an account for five minutes after five attempts.

To create another school, use the public `POST /api/auth/setup`:

```json
{
  "school": {
    "name": "Iqra School",
    "code": "IQRA",
    "ownerName": "Muhammad Ahmed",
    "phone": "03001234567",
    "address": "Lahore, Pakistan"
  },
  "campusName": "Main Campus",
  "principal": {
    "name": "Muhammad Ahmed",
    "username": "admin",
    "password": "ChooseAStrongPassword123"
  },
  "session": {
    "name": "2026-27",
    "startDate": "2026-04-01",
    "endDate": "2027-03-31"
  }
}
```

## API behavior

All routes are under `/api`; Swagger documents all 25 operations. Setup/login are public. This phase's management routes require PRINCIPAL; teacher/student login and scoped portals are deferred as requested. School codes are trimmed and normalized to uppercase; Identity usernames normalize case-insensitively and are unique within each school.

All lists return `{ items, total, page, pageSize }`, default to page 1 / 20 items, and allow at most 100 items per page. Classes can be listed for all campuses in the authenticated school, or filtered by `campusId`. Sections/subjects require `classId`. Students support `sectionId`, `status`, and case-insensitive search across student name, father name, and admission number.

All protected repository queries explicitly scope to the token's school. Foreign-school IDs return 404. Parent IDs are checked on creation and update. A student's section must belong to their campus, and a section's class teacher must belong to its campus. Public school-code lookups are the intentional tenant-discovery operations required for setup/login.

PATCH merges provided non-null values; omitted or null values leave fields unchanged. Status-only student patches work, including `{ "status": "LEFT" }`. Numeric money fields are integer rupees. Date-only fields accept `YYYY-MM-DD`; supplied admission timestamps must be UTC (`Z`). Enums are JSON strings and numeric enum inputs are rejected. All mutations pass through async FluentValidation before calling services. Field errors are returned in the RFC 7807 `errors` object.

Classes/sections with enrolled students cannot be deleted because the specified relationships use RESTRICT. Uniqueness and relationship conflicts return 409. Successful deletes return `{ "deleted": true }`. Unexpected errors log the full exception and return a generic 500 response. Authentication failures are logged without request credentials or tokens.

IDs are generated in code as GUID strings. EF uses string enum conversions and `date` / `timestamp with time zone` columns. Created/updated timestamps are maintained by both synchronous and asynchronous SaveChanges overrides. The context inspects EF metadata for audit properties, keeping Domain free of persistence interfaces.

## Production configuration

Provide secrets through deployment configuration, environment variables, or an appropriate secret store. `appsettings.json` contains no credentials. Required environment variables include:

```text
ASPNETCORE_ENVIRONMENT=Production
ConnectionStrings__Default=Host=...;Port=5432;Database=school_management;Username=...;Password=...
Jwt__Secret=<random secret of at least 32 bytes>
Cors__AllowedOrigins__0=https://your-deployed-frontend.example
```

Additional frontend origins use indexes `1`, `2`, etc. Production startup rejects an empty frontend allowlist, wildcard origins, or non-HTTPS origins. Development CORS allows only `http://localhost:3000`. Both allow any methods/headers and credentials. Swagger is mapped only in Development. Terminate HTTPS at the production ingress/reverse proxy.

## Verification

```powershell
dotnet build SchoolManagement.sln -c Release -warnaserror
dotnet ef migrations has-pending-model-changes -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api
```

Run the API against a **disposable**, migrated and DEMO-seeded database, then use Node 18+ to execute the acceptance suite. It creates isolated test schools and student records; it does not delete them or alter DEMO.

```powershell
$env:API_BASE_URL = 'http://localhost:5000'
node scripts/verify-api.mjs
psql -h localhost -p 5432 -U postgres -d school_management -f scripts/verify-schema.sql
```

If JWT signing is configured through user secrets rather than the local JSON file, pass the same secret as `Jwt__Secret` when running the API acceptance suite. It uses the secret only to exercise expired/wrong-audience/wrong-role tokens.

`verify-production.mjs` expects a separately running Production instance at `http://127.0.0.1:5081` configured with frontend origin `https://school.example.test`; `API_BASE_URL` can override the API address. It verifies authentication, Development-only Swagger, and the production CORS allowlist.

Verified after Identity migration on a separate PostgreSQL 18 instance bound to 127.0.0.1:55432: fresh migration, repeatable Identity seed, 151 API assertions, 119 unchanged frontend HTTP assertions, and schema checks (29 business/Identity tables, 46 foreign keys, all original business indexes, integer money, date-only values and UTC timestamps). All 171 columns and 37 foreign-key definitions in non-user business tables match the W1 schema. The regular developer database was not reset because its configured password remains YOUR_PASSWORD.

## Specification choices

Identity-specific architecture choices and unavoidable internal contract adjustments are explained in [the migration guide](docs/identity-migration.md).

- FluentValidation lives in API to honor Application's no-external-library rule.
- Audit metadata replaces the suggested `IAuditable` interface because Domain is explicitly required to have no interfaces.
- The seed is a one-time CLI command, one of the requested alternatives; there is no public seed endpoint.
- All W1 management routes are principal-only because teacher/student login and assignment-scoped access are outside this phase.
- DTO PATCH fields use non-null merge semantics as described above; explicit null-clearing is not implemented.
