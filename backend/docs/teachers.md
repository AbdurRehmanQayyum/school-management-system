# W7 Teachers

W7 adds teacher profiles, assignments, Identity accounts and assignment-scoped teaching access. Salary is informational: this module does not generate payroll, payments or Finance expenses.

## Schema and compatibility

One migration, AddTeachers, creates exactly two tables in the teachers schema: Teacher and TeacherAssignment. Profiles have a school index, nullable date-only JoiningDate and numeric(18,2) Salary. Assignments have a unique (SchoolId, TeacherId, ClassId, SectionId, SubjectId) index and a partial unique (SchoolId, ClassId, SectionId) index where IsClassTeacher is true. SessionId is nullable.

The only change to prior schemas is the approved AspNetUsers.TeacherId FK target swap, from public.Teacher to teachers.Teacher. The existing unique TeacherId index and SET NULL delete behavior remain unchanged. ApplicationUser.Teacher now has the new entity type, so the existing ApplicationUserConfiguration relationship follows that type without further changes.

The public Teacher and TeacherAssignment stubs remain in place. Their legacy graph also includes public Section.ClassTeacherId, Homework.TeacherId and SalaryPayment.TeacherId, their EF configurations, and the original AppDbContext DbSets. These belong to the unchanged W1 scaffold. W7 uses TeachingTeachers/TeachingAssignments and the new IsClassTeacher assignment flag; it does not repurpose Section.ClassTeacherId or legacy payroll/homework tables.

The reverse-lookup audit found no Single/SingleOrDefault user lookup by TeacherId. W7 account lookups use school-scoped First/FirstOrDefault or Any. Self access resolves by unique JWT user ID and SchoolId, then reads the current database TeacherId. No query parameter can replace that link.

TEACHER was already in the shared Role enum and is ensured by the existing IdentityRoleSeeder used by setup and demo seed. No migration inserts roles. The approved AuthService change allows TEACHER through the existing login after the same password verification, lockout and activity checks. PARENT and PRINCIPAL login behavior is retained.

## Staff profile and assignment routes

These routes accept SUPER_ADMIN, ADMIN and legacy PRINCIPAL. TEACHER and PARENT cannot manage profiles or assignments.

| Method | Route | Result |
| --- | --- | --- |
| GET | /api/teachers | Paged profiles; search, isActive, page, pageSize |
| POST | /api/teachers | Create profile; 201 |
| GET | /api/teachers/{id} | Profile |
| PUT | /api/teachers/{id} | Replace editable profile fields |
| DELETE | /api/teachers/{id} | Delete only with no assignments and no linked user |
| GET | /api/teachers/{id}/assignments | Teacher's complete assignment list |
| PUT | /api/teachers/{id}/assignments | Atomic replace-all |
| DELETE | /api/teachers/{id}/assignments/{assignmentId} | Delete one owned assignment |
| GET | /api/teachers/assignments?classId=&sectionId= | Assignments by class-section |

Profile request:

~~~json
{
  "name": "Ayesha Farooq",
  "fatherName": null,
  "phone": "03001234567",
  "email": "ayesha@example.test",
  "designation": "Senior Teacher",
  "qualification": "B.Ed.",
  "joiningDate": "2026-04-01",
  "salary": 35000.25,
  "isActive": true
}
~~~

Name is required, maximum 200. FatherName, Email and Qualification: maximum 200; Phone: 20; Designation: 100. Optional blank strings become null. Email, when supplied, must be valid. JoiningDate is ISO date-only and may be null. Salary may be null or nonnegative, with up to 16 integer digits and two decimal places. IsActive defaults true on create.

Response fields match the request plus id, createdAt and updatedAt. All timestamps are UTC. PUT preserves CreatedAt. Set isActive=false through PUT for soft deactivation. This prevents teaching access even with an existing JWT; account activity is separately managed below. DELETE returns 409 while any assignment or user link exists, including an inactive account. Hard deletion is not an account lifecycle operation.

Profile lists use {items,total,page,pageSize}, default page 1/pageSize 20, maximum 100. Search is a case-insensitive name substring. Lists and all ID lookups are scoped by JWT SchoolId. Missing or foreign profiles/resources return 404.

Bulk replace body:

~~~json
{
  "items": [
    {
      "classId": "<class>",
      "sectionId": "<section>",
      "subjectId": "<subject>",
      "isClassTeacher": true,
      "sessionId": null
    }
  ]
}
~~~

An empty list clears all assignments. At most 1000 rows are accepted. Duplicate class-section-subject combinations return 400. Class, section, subject and any session must belong to the JWT school (404 otherwise). Section and subject must belong to the selected class (400 otherwise).

Only one row in a school/class/section can be marked IsClassTeacher, even for the same teacher across different subjects or sessions. Conflicts return 409. Replacing another teacher's homeroom requires releasing the prior homeroom first. SessionId is not part of either uniqueness rule.

Replacement validates references before changing data, then uses one transaction for version update, removal and insertion. The profile UpdatedAt concurrency token coordinates concurrent replacements, account creation and deletion. Failed validation/conflicts leave the previous assignment set intact. The filtered unique index handles competing homeroom assignments. No advisory locks, counters or runtime raw SQL are added.

Assignment DTOs contain id, teacherId, classId/className, sectionId/sectionName, subjectId/subjectName, isClassTeacher, sessionId, createdAt and updatedAt.

## Teacher accounts: SUPER_ADMIN / ADMIN only

PRINCIPAL is deliberately not aliased to ADMIN on account routes.

| Method | Route | Result |
| --- | --- | --- |
| POST | /api/teachers/{teacherId}/account | Create linked TEACHER account; 201 |
| GET | /api/teachers/{teacherId}/account | Account metadata, never password |
| POST | /api/teachers/{accountId}/reset-password | New temporary password once |
| POST | /api/teachers/{accountId}/activate | Activate account |
| POST | /api/teachers/{accountId}/deactivate | Deactivate account |

AccountId means the Identity user ID, not the profile ID.

~~~json
{
  "username": "teacher.ayesha",
  "initialPassword": "Teacher123"
}
~~~

Omit initialPassword to generate a cryptographically random temporary credential. Existing Identity password and per-school normalized username validators apply. A same-school duplicate username returns 400; another school's username remains valid. A profile can have one user account, protected by the existing unique TeacherId index; another account creation returns 409.

Create returns {account,temporaryPassword}. Account metadata is {id,username,teacherId,teacherName,isActive,mustChangePassword,lastLoginAt}. Reset returns {id,temporaryPassword}, invalidates the old password, clears lockout, and sets MustChangePassword=true. Initial MustChangePassword defaults true; an explicit false override is supported for demo accounts.

Passwords persist only as Identity hashes. Plaintext appears solely in the create/reset response and never in GET, profile or self DTOs. Account responses use Cache-Control: no-store. Creation and password reset are transactional; profile version coordination prevents a concurrent delete from orphaning a new account.

Parents and teachers authenticate through POST /api/auth/login with {schoolCode,username,password}. Teacher responses and JWT role are TEACHER, and auth/me recognizes that role. Five failed password attempts retain the existing five-minute Identity lockout.

Account deactivation blocks login with 401 and blocks previously issued tokens from teaching access with 403. TeacherScopeResolver revalidates activity and links per request. Activating an account does not reactivate a separately inactive profile. As in W6, MustChangePassword records the existing flag; W7 does not add a password-change endpoint or a new JWT revocation system.

## Teacher self-service and scope

| GET route | Result |
| --- | --- |
| /api/teachers/me | {teacher,assignments} from current user link |
| /api/teachers/me/students?classId=&sectionId=&page=&pageSize= | Paged active current-section students, using W3 AttendanceStudentDto |

Me includes all assignments for profile/history display. Authorization uses only effective assignments: SessionId=null applies across sessions; otherwise the referenced school session must currently have IsActive=true. Session dates are not substituted for the W1 active-session flag.

Every scope query additionally checks SchoolId and verifies an active user, current TEACHER role membership, same-school teacher link and active profile. Role removal, link removal, profile deactivation or account deactivation therefore invalidates scope immediately for an existing token. Missing links return 403. Staff on self-service routes and parents on any teachers route receive 403.

TeacherScopeResolver is the single shared authorization service used by W3/W4/W6 integrations:

| Existing operation | Teacher authorization |
| --- | --- |
| Attendance POST mark, GET sheet/grid | Assigned class + section, any subject |
| Exams GET/POST {examSubjectId}/marks | Assigned class + subject, any section |
| Homework POST/PUT | Assigned class + section + subject |
| Homework GET | Assigned class-sections, across subjects; scope before paging |
| Announcements GET | Whole-school + assigned classes; scope before paging |

Scope violations return 403, not 404. Marks deliberately follow the requested class-subject rule: an assignment for a subject authorizes that class subject across sections. Existing W4 PUBLISHED locks still return 409 for teacher writes; W3/W4 calculations and persistence logic are unchanged.

Homework edits authorize both the existing row and requested new combination. A teacher cannot move someone else's assignment into their own scope or move their own work outside it. Teachers cannot delete homework or create/edit/delete announcements.

TeacherStaffWallMiddleware limits TEACHER tokens to the above teaching routes, teacher self-service, and existing auth/login and auth/me. Fees, Finance, Parent Accounts, students administration, other staff routes and the parent portal return 403. A token also containing ADMIN does not bypass the teacher wall. Existing ParentStaffWallMiddleware remains intact.

## Demo

School code DEMO:

| Username | Password | MustChangePassword |
| --- | --- | --- |
| teacher1 | teacher123 | false |
| teacher2 | teacher123 | false |

Five demo profiles have names, phones, designations, qualifications and informational salaries. Fifty assignments cover all five subjects in each of ten demo class-sections. Each section has one homeroom teacher and three additional subject teachers; one subject teacher covers two subjects. Demo assignments are session-independent.

Stable demo profile IDs and combination matching make repeat seeding preserve existing profile edits, assignment rows, account credentials, activity flags and audit timestamps. Seeding does not reset teacher passwords or reactivate accounts. No legacy stub data is rewritten.

## Verification and migration workflow

Build Release with zero warnings, migrate a fresh disposable database to AddHomework, dump schemas public/fees/attendance/exams/finance/homework, apply AddTeachers, dump again, then seed. The schema comparison must differ only in the AspNetUsers.TeacherId FK's target schema.

Run the W7 HTTP suite before its database/idempotence checks:

~~~powershell
$env:API_BASE_URL = 'http://localhost:5080'
node scripts/verify-teachers.mjs
node scripts/verify-teachers-database.mjs
node scripts/verify-with-teachers.mjs w1
node scripts/verify-with-teachers.mjs fees
node scripts/verify-with-teachers.mjs attendance
node scripts/verify-with-teachers.mjs exams
node scripts/verify-with-teachers.mjs finance
node scripts/verify-with-teachers.mjs homework
dotnet build --configuration Release
~~~

The database checker intentionally targets school_management_teachers_verify on port 55432. It checks the exact schema diff, legacy stub retention, indexes, demo coverage, byte-for-byte repeated seed stability, and inactive-session versus null-session authorization. Its inactive-session fixture is restored in finally. Runtime application code contains no new raw SQL.

Run suites serially. The authorization adapters leave original W1–W6 files untouched: W1 excludes additive Teachers routes only from its original fixed Swagger inventory; obsolete global-TEACHER read expectations now assert 403; W6's positive teacher-homework case uses an actual assigned teacher account. Every baseline business assertion remains. Additional ProblemDetails checks raised totals to W3 334 (329+5), W4 411 (408+3) and W5 362 (357+5); W1 151, W2 169 and W6 581 retain their counts.

Only after the disposable gate passes should AddTeachers and Development seed run on local school_management. Verify there are no pre-existing non-null legacy user TeacherId links before applying the FK swap; the W1 field was specified as unused. Retain public stubs. Rolling back requires resolving new teacher account links before restoring the old FK.

Verified on 27 December 2026:

| Suite | Passed | Failed |
| --- | ---: | ---: |
| W1 | 151 | 0 |
| W2 Fees | 169 | 0 |
| W3 Attendance | 334 (329 baseline + 5 authorization checks) | 0 |
| W4 Exams | 411 (408 baseline + 3 authorization checks) | 0 |
| W5 Finance | 362 (357 baseline + 5 authorization checks) | 0 |
| W6 | 581 | 0 |
| W7 Teachers HTTP | 429 | 0 |
| W7 schema / seed / session scope | 15 | 0 |

Release build: zero warnings and errors. EF reports no pending model changes. The schema comparison matched exactly the approved user-table FK target change. The account/delete concurrency test confirms that concurrent account creation cannot leave an orphaned user.

The local school_management preflight found zero legacy user TeacherId links. AddTeachers and the seed were then applied locally. The workspace API was restarted on localhost:5000 to load W7; teacher1 and teacher2 both passed login, linked-profile, assignment, scoped-roster and Fees-denial smoke checks. Eleven teacher route paths are present in development Swagger. The disposable verification API/database/cluster were stopped and removed; the updated local API remains running.
