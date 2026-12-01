# Examinations module W4

Migration `20261201154358_AddExams` adds `ExamType`, `Exam`, `ExamSubject`, `ExamMark` and `GradeScale` in the PostgreSQL `exams` schema. W1's unused exam tables remain unchanged. Application interfaces and DTOs live in Application; EF repositories, transactions, service and seeder live in Infrastructure. No packages or Identity roles were added.

Finance W5 adds read-only `sessionName` to exam list/detail responses and every embedded ExamDto, report-card list rows and detailed report-card roots. A school-scoped lookup matches exam startDate to the existing AcademicSession's inclusive date range. If multiple sessions match, the latest session startDate wins, then ID breaks ties. With no matching session, the field is null; an unrelated active session is never substituted. Lists use one lookup for the page, with no new column, FK or exam migration. The seeded `Midterm 2025-26` resolves `2025-26`, so clients can display the actual session instead of a hard-coded unavailable label.

## Authentication and endpoints

Every endpoint requires a bearer token and scopes identifiers to its JWT school. Reads, including report cards and marks sheets, accept any authenticated role. Writes require `SUPER_ADMIN` or `ADMIN`; legacy `PRINCIPAL` receives the same request-scoped `ADMIN` alias used by Fees and Attendance, extended to `/api/exams`. W1 authorization is unchanged. Foreign-school identifiers return 404.

| Method | Endpoint | Parameters or command |
|---|---|---|
| GET | `/api/exams/types` | Optional `isActive`, `page`, `pageSize` |
| POST | `/api/exams/types` | `{ "name": "Midterm", "isActive": true }` |
| PUT | `/api/exams/types/{id}` | Same type command |
| PATCH | `/api/exams/types/{id}/active` | `{ "isActive": false }` |
| DELETE | `/api/exams/types/{id}` | Only unreferenced types |
| GET | `/api/exams` | Optional `status`, `typeId`, `page`, `pageSize` |
| POST | `/api/exams` | Exam command below |
| GET | `/api/exams/{id}` | Exam details |
| PUT | `/api/exams/{id}` | Exam command below |
| DELETE | `/api/exams/{id}` | DRAFT without marks only |
| POST | `/api/exams/{id}/status` | `{ "status": "ONGOING" }` |
| GET | `/api/exams/{id}/subjects` | Required `classId` |
| POST | `/api/exams/{id}/subjects` | Assignment command below |
| PUT | `/api/exams/{id}/subjects/{examSubjectId}` | `{ "totalMarks": 100, "passingMarks": 40, "examDate": "2026-12-02" }` |
| DELETE | `/api/exams/{id}/subjects/{examSubjectId}` | DRAFT only; cascades that row's marks |
| GET | `/api/exams/{examSubjectId}/marks` | Marks sheet |
| POST | `/api/exams/{examSubjectId}/marks` | Bulk marks command below |
| GET | `/api/exams/{id}/report-cards` | Required `classId`; optional `page`, `pageSize` |
| GET | `/api/exams/{id}/report-cards/{studentId}` | Detailed student card |
| GET | `/api/exams/grades` | Ordered array of grade rows |
| POST | `/api/exams/grades` | Grade command below |
| PUT | `/api/exams/grades/{id}` | Same grade command |
| DELETE | `/api/exams/grades/{id}` | Always allowed; cards recompute |

Type, exam and report-card lists use `{ items, total, page, pageSize }`. Default page is 1 and page size 20; maximum size is 100. Grades and assigned subjects are not paged. JSON uses camelCase, ISO dates, numeric marks/percentages and string statuses. POST creates types, exams and grades with 201; other successful writes return 200. Deletes return `{ "deleted": true }`. Errors use RFC 7807 ProblemDetails: invalid input 400, missing/foreign-school records 404, state/uniqueness/grade-overlap conflicts 409. Swagger remains Development-only.

## Types, exams and subject assignment

Exam types and grades are configurable per school. Creating a school does not create default grade rows. A referenced type cannot be deleted (409); deactivate it instead. Inactive types cannot be used for a new exam or a type reassignment. Existing exams may retain their inactive type.

Create or update an exam with:

```json
{
  "typeId": "exam-type-id",
  "title": "Midterm 2026",
  "startDate": "2026-12-01",
  "endDate": "2026-12-05"
}
```

Start date is required; end date is optional and cannot precede it. New exams always start DRAFT. Status transitions are `DRAFT → ONGOING → PUBLISHED`; repeating the current status is idempotent. Skipping or reversing a transition returns 409. Report cards are available only for PUBLISHED exams; requesting an unpublished exam's cards returns 409.

Published exams lock their metadata, assignments, subject settings and marks. Grade scales remain editable and reports recompute on read. Exam deletion requires DRAFT with no marks. Subject deletion requires DRAFT and removes that subject's marks. While editable, a subject's total cannot be reduced below already entered marks (409). Total and passing marks must be positive integers, with passing no greater than total.

Assign every subject currently configured for a class:

```json
{ "classId": "class-id" }
```

For a subset, add `"subjectIds": ["subject-id"]`. An explicit empty or duplicate list is invalid. Every selected subject must belong to the selected class. Assignment creates missing rows with total 100 and passing 40, preserving existing settings and marks; response is `{ "created": 5, "reused": 0, "items": [...] }`. Concurrent or repeated assignment reuses the same unique exam/class/subject rows.

## Marks sheets and bulk entry

The sheet contains `examSubjectId`, `exam`, `class: { id, name }`, `subject: { id, name }`, `totalMarks`, `passingMarks` and `students`. Students are ordered by roll number (null last), section, name and ID. Each row contains `studentId`, `name`, `rollNo`, `sectionId`, `sectionName`, `marks`, `isAbsent` and `remarks`. Unentered marks are null.

```json
{
  "examSubjectId": "exam-subject-id",
  "entries": [
    { "studentId": "student-one-id", "marks": 89.99, "remarks": "Good progress" },
    { "studentId": "student-two-id", "marks": 0, "isAbsent": true }
  ]
}
```

The route and body examSubjectId must match. `marks` is required, including for absences. **An absent entry with nonzero marks is rejected with 400.** Valid absence means exactly zero marks. Absence is shown on the report card and excluded from both obtained and possible totals.

Entries must be nonempty with distinct student IDs. Each mark must be between zero and the subject total, fit decimal(5,2) (maximum 999.99), and have at most two fractional digits; marks are never silently rounded. Remarks allow 200 characters. A negative or above-total mark returns ProblemDetails naming the student. The whole batch validates before saving, so one invalid entry leaves every mark unchanged.

Response is `{ "saved": 2, "updated": 0 }`. `saved` counts inserted rows and `updated` counts re-entered rows. Re-entry replaces marks, absence and remarks; omitted/null remarks clear the old note. `EnteredByUserId` comes from JWT `sub`. Every write uses a serializable EF transaction with bounded retries for serialization/deadlock conflicts and competing mark/subject inserts. No runtime SQL was added.

The sheet/report roster combines currently active students in that class with students who already have marks there, including promoted/LEFT students. Existing marks remain editable in their original exam class until publication. New entries require membership in the subject's class, and one student cannot have marks in two classes within an exam. Names, guardian information, roll and section reflect current student records; class comes from the exam assignment. The model does not store historical name/section snapshots.

## Grades and computed report cards

```json
{
  "gradeName": "A+",
  "minPercent": 90,
  "maxPercent": 100,
  "sortOrder": 0,
  "remarks": "Excellent"
}
```

Ranges are inclusive, within 0–100, and allow two decimals. Endpoints cannot overlap another row in the same school: `[80,90]` conflicts with `[90,100]`. Overlap returns 409, including concurrent attempts. Gaps are allowed. Grade names are unique per school, limited to 50 characters; remarks allow 1000. GET grades sorts by sortOrder, descending minimum and name. Deleting or changing a grade immediately affects existing published cards.

For each card:

```text
obtained = sum(non-absent entered marks)
possible = sum(non-absent subject totals)
percentage = round(obtained / possible × 100, 2, midpoint away from zero)
```

Grade lookup uses the rounded percentage. Thus 90 maps to A+, 89.99 to A with the seeded ranges; 179.99/200 rounds to 90.00 before lookup. Missing grade coverage returns `—`. An all-absent card has possible 0, percentage 0 and grade `—`.

Unentered subjects remain visible with null marks, null percentage, grade `—` and null `isPassed`. They contribute zero obtained and their full total possible; `unenteredCount` distinguishes them from zero marks and absences. Entered non-absent rows expose `isPassed` by comparing marks with passing marks; the overall grade is based on percentage, without a per-subject-failure override.

Class positions use **total obtained**, descending, with standard competition ranking: totals 180, 180, 160 have positions 1, 1, 3. Equal obtained totals share position even if absence changes possible totals. Student ID gives stable ordering within ties. Ranking and classSize use the complete class roster before pagination.

Report list items contain `student`, `obtained`, `possible`, `percentage`, `grade`, `position`, `absentCount` and `unenteredCount`. Detailed cards contain `student`, `exam`, `subjects`, `totals`, `absentCount` and `unenteredCount`. Student info includes ID, admission number, name, fatherName, phone, class, section and roll. Each subject contains subject ID/name, totalMarks, passingMarks, marksObtained, isAbsent, percentage, grade, isPassed and remarks. Totals include obtained, possible, percentage, grade, position and classSize. Cards are computed and never persisted.

## Persistence, migration and seed

Unique indexes enforce school/type name, school/type/exam title, exam/class/subject, examSubject/student and school/grade name. Marks and grade bounds use numeric(5,2); exam dates use date. School, type, class and subject references restrict deletion; deleting an exam/assignment cascades its marks, student hard deletion cascades marks, and deleting an entering account sets its marker null, matching existing conventions. Service rules enforce the state and tenant restrictions above.

With the intended Development connection configured, from the backend root:

```powershell
dotnet ef database update --project src/SchoolManagement.Infrastructure --startup-project src/SchoolManagement.Api --configuration Release
dotnet run --project src/SchoolManagement.Api --configuration Release --no-launch-profile -- seed
```

The demo seed creates Midterm/Final types, six grades (A+ 90–100, A 80–89.99, B 70–79.99, C 60–69.99, D 50–59.99, F 0–49.99), and a published `Midterm {active-session-name}`. It uses the existing W1 active academic session, preserving that session even if its dates are historical. The requested Exam model has no session FK; its title and dates associate the demo exam with that session.

Every demo class receives all its subjects with total 100/passing 40. The standard fixture has 25 assignments, 150 marks and 30 populated cards. Deterministic marks spread across grades, with a failing student and one absent subject entry per class, attributed to the seeded admin. Repeated seed runs preserve existing marks and published exams; missing compatible default grades/types are filled without overwriting custom rows.

## Verification

Run against a disposable, migrated, seeded API (never run fixture suites against the local working database):

```powershell
$env:API_BASE_URL = 'http://localhost:5080'
node scripts/verify-w1-with-exams.mjs
node scripts/verify-fees.mjs
node scripts/verify-attendance.mjs
node scripts/verify-exams.mjs
dotnet build --configuration Release --no-restore
```

The W1 adapter preserves all original assertions while excluding additive module routes from its original fixed Swagger inventory. W2/W3 scripts remain unchanged. Verified counts: W1 151, W2 169, W3 329 and W4 408 assertions, zero failures; Release build has zero warnings/errors. W4 covers validation and atomicity, upsert/re-entry/concurrency, publish locks, grade boundaries/overlaps, totals/rounding, ties/paging, absence/unentered behavior, deletion rules, roles, cross-school access and demo report cards. Disposable migration verification also confirmed the public, fees and attendance schemas remained unchanged.
