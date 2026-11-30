# Attendance module W3

Attendance stores one student record per school and date in `attendance.StudentAttendance`. Migration `20261130175425_AddAttendance` adds that table, its indexes and foreign keys. W1's unused `Attendance` and `AttendanceSheet` tables remain intact. No packages or Identity roles were added.

## Authentication and routes

Every route requires a bearer token. All authenticated roles can read; marking requires `ADMIN` or `SUPER_ADMIN`. Legacy `PRINCIPAL` receives the same request-scoped `ADMIN` alias as Fees, on Attendance routes only. W1 authorization and the original Fees transformation are preserved.

| Method | Route | Query parameters |
|---|---|---|
| POST | `/api/attendance/mark` | JSON command below |
| GET | `/api/attendance/sheet` | Required `classId`, `sectionId`, `date` |
| GET | `/api/attendance/grid` | Required `classId`, `sectionId`, `year`, `month` |
| GET | `/api/attendance/absentees` | Required `date`; optional `classId`, `page`, `pageSize` |
| GET | `/api/attendance/students/{studentId}/summary` | Required `year`; optional `month` |
| GET | `/api/attendance/reports/low` | Required `from`, `to`; optional `classId`, `threshold`, `page`, `pageSize` |

JSON uses camelCase, ISO dates (`2024-02-01`), numeric percentages and string statuses: `PRESENT`, `ABSENT`, `LEAVE`, `LATE`. Today means the UTC date, matching Fees. Years are 1–9999 and months 1–12. Absentees and low-attendance reports use `{ items, total, page, pageSize }`, defaulting to page 1, size 20, maximum size 100.

Foreign-school identifiers return 404. A student in another section of the same school returns 400 when submitted for a new mark. Invalid dates, statuses, notes, periods, pagination and thresholds return RFC 7807 ProblemDetails. Swagger remains Development-only.

## Bulk marking

```json
{
  "classId": "class-id",
  "sectionId": "section-id",
  "date": "2024-02-01",
  "entries": [
    { "studentId": "student-id", "status": "LATE", "note": "Bus delay" }
  ]
}
```

The response is `{ "saved": 1, "updated": 0 }`. `saved` counts newly inserted rows; `updated` counts existing rows re-marked. A repeated command updates the existing row and refreshes its marker and timestamps. An omitted or null note clears the previous note. Notes have a 200-character limit; status is required, duplicate student IDs and empty entries are rejected.

Each command can mark a subset of the roster. It validates all entries and commits the complete batch in one serializable EF transaction, retrying serialization conflicts and competing inserts. The unique `(SchoolId, StudentId, Date)` index independently enforces one row per student-day. Attendance runtime code uses EF queries and transactions throughout.

Past dates, including weekends, are allowed for backfill. Future marking is rejected. New rows require current class-section membership in the JWT school. An existing row remains in its original class-section and can be re-marked there after promotion; marking that same student-date from a different group is rejected.

## Sheets and historical grids

Both responses contain `class: { id, name }` and `section: { id, name }`. A sheet also contains `date` and `students`, with each student shaped as:

```json
{
  "studentId": "student-id",
  "name": "Student name",
  "rollNo": 3,
  "status": null,
  "note": null,
  "isMarked": false
}
```

Students sort by roll number, with null rolls last, then name and ID. The roster combines currently active students with students who have historical marks in that group and period, including promoted students and students marked as left. Names, roll numbers and guardian details use current student information; class and section IDs come from the stored attendance snapshot.

A grid also includes `year`, `month` and every calendar day in `days: [{ day, date, isMarked }]`. A day's `isMarked` is true if at least one student has a persisted mark, even when other students remain unmarked. Each grid student has `studentId`, `name`, `rollNo`, `statuses`, `totals` and `percentage`. `statuses` is an object keyed by day number (`"1"`, `"2"`, …), including null for every unmarked day. Weekends and future dates are not automatically marked absent.

Class and section foreign keys restrict deletion of groups with historical records. The Student FK cascades on hard deletion, matching W1 attendance; W1 normally retains students through its LEFT status. Deleting a marking account sets `MarkedByUserId` null and retains attendance history.

## Totals and reports

Totals contain `present`, `absent`, `leave`, `late`, `markedDays` and their derived `percentage`. Grid students, summaries and low-report rows also expose `percentage` directly.

`markedDays = present + absent + leave + late`

`percentage = round((present + late) / markedDays × 100, 1)`

Rounding uses decimal arithmetic and midpoint ties away from zero. LEAVE remains in the denominator and does not count as present. An unmarked student has zero totals and percentage 0, with null day statuses. Summary returns `{ student, year, month, totals, percentage }`; omitting month aggregates the complete year across class-section changes.

Report student information is `{ studentId, admissionNo, name, rollNo, fatherName, phone, classId, className, sectionId, sectionName }`; `phone` comes from the W1 student's `mobile`. Absentees return `{ student, note }` for ABSENT only, ordered by class, section, roll, name and ID. LEAVE and LATE are excluded.

Low-attendance rows are `{ student, totals, percentage }`, ordered by percentage ascending then student ID. The date range includes both endpoints; `from` must be on or before `to`. Threshold defaults to 75 and accepts 0–100. Filtering compares the defined rounded percentage strictly below threshold, so exactly 75.0 is excluded at threshold 75. Students with no marks in the period are excluded from this report.

Class filters use saved class IDs. A low-report row aggregates one student across the selected period and displays their latest class-section snapshot within that selection. A class filter limits both the counted marks and that displayed snapshot to the selected class.

## Migration and demo data

From the backend root, with the intended PostgreSQL connection configured:

```powershell
dotnet tool restore
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet build --configuration Release
dotnet ef database update AddAttendance -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api --configuration Release
dotnet run --project src/SchoolManagement.Api --configuration Release --no-build -- seed
```

The migration was tested on a disposable database, including rollback and reapply, before being applied to the local development `school_management` database. The public and fees schemas were unchanged by the migration.

The demo seed fills missing attendance for every weekday of the current UTC month through today, for all 30 students in all 10 sections. Two deterministic follow-up cases provide one absence and one leave per day; selected students are late on Mondays. Overall attendance is 93.3%, with populated absentee and low-attendance reports. Existing marks, notes, marker IDs and audit timestamps are preserved on repeated seeding.

## Verification

Run only against a disposable, migrated and DEMO-seeded backend. These integration suites create test schools and attendance data. Set the same `Jwt__Secret` for API and tests if overriding the development secret.

```powershell
$env:API_BASE_URL = 'http://localhost:5080'
node scripts/verify-w1-with-attendance.mjs
node scripts/verify-fees.mjs
node scripts/verify-attendance.mjs
# Run scripts/verify-attendance-schema.sql with psql against that disposable DB.
```

All 151 original W1 assertions are retained; the new adapter removes only additive Fees and Attendance paths from W1's fixed Swagger inventory assertion. Results: W1 151 passed, Fees 169 passed, Attendance 329 passed; zero failures. The schema suite passed 16 checks, including an actual duplicate-insert rejection. Two repeat seed runs preserved all 630 existing demo records and timestamps. Release build completed with zero warnings and errors, and EF reports no pending model changes.
