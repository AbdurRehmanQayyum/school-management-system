# W6 Homework and announcements

W6 adds two tables, `homework."Homework"` and `homework."Announcement"`, through the single `AddHomework` migration. Existing W1–W5 tables stay intact. The same migration replaces the unique `public."AspNetUsers"."StudentId"` index with a non-unique index so multiple parent accounts can link to one student. No parent link table, attachments, counters or numbering are introduced.

All routes require an existing bearer JWT. Staff roles for these two resources are `SUPER_ADMIN`, `ADMIN`, `PRINCIPAL` and `TEACHER`. `STUDENT` and `PARENT` receive 403. Parent management is a separate, stricter boundary; see [portal.md](portal.md).

## Homework

| Method | Route | Behavior |
| --- | --- | --- |
| GET | /api/homework | Paged list |
| POST | /api/homework | Create; 201 |
| PUT | /api/homework/{id} | Edit; 200 |
| DELETE | /api/homework/{id} | Delete; 200, `{"deleted":true}` |

GET accepts `classId`, `sectionId`, `subjectId`, `from`, `to`, `page` (default 1) and `pageSize` (default 20, maximum 100). Both dates are inclusive and filter **AssignedDate**, not DueDate. Staff lists sort assigned date descending, then creation time descending, then ID. Invalid paging and reversed ranges return 400. Foreign-school filter references return 404.

Create and edit share this body:

```json
{
  "classId": "<class-id>",
  "sectionId": "<section-id>",
  "subjectId": "<subject-id>",
  "title": "English reading",
  "description": "Read pages 1–5 and answer the practice questions.",
  "assignedDate": "2026-12-21",
  "dueDate": "2026-12-24"
}
```

Title is required, maximum 200 characters. Description is required, maximum 2000. Both dates are required; due date before assigned date returns 400. Equal dates are valid. There is also a database check constraint for date ordering. Section and subject must belong to the selected class (400 for mismatches); each referenced class, section and subject must belong to the JWT school (404 otherwise).

Response: `{id,classId,sectionId,subjectId,title,description,assignedDate,dueDate,createdByUserId,createdAt,updatedAt}`. IDs are GUID strings; dates use ISO date-only JSON; timestamps use UTC. School and creator are assigned server-side. Edits preserve creator and CreatedAt.

## Announcements

| Method | Route | Behavior |
| --- | --- | --- |
| GET | /api/announcements | Paged list; optional classId |
| POST | /api/announcements | Create and publish immediately; 201 |
| PUT | /api/announcements/{id} | Edit; 200 |
| DELETE | /api/announcements/{id} | Delete; 200 |

```json
{
  "title": "School office hours",
  "body": "Please contact reception to arrange an appointment.",
  "classId": null
}
```

Title is required, maximum 200 characters; body is required, maximum 4000. Null classId means whole school. A supplied class must belong to the JWT school or the request returns 404. Staff `classId` filtering is exact; it does not automatically include whole-school notices.

Response: `{id,title,body,classId,publishedAt,createdByUserId,createdAt,updatedAt}`. PublishedAt is server UTC on creation and is preserved on edit. Lists sort newest publication first, then creation time descending, then ID. Paging uses the same defaults and limits as homework.

## Tenant boundaries, persistence and errors

Every repository query includes SchoolId. Creates validate all referenced tenant resources. Updates and deletes resolve their row by both ID and SchoolId; foreign or missing rows return 404. Creating users must be active accounts in that school. Ordinary CRUD uses one SaveChanges call with no application lock or explicit transaction. No runtime raw SQL is added.

Errors use RFC 7807 `application/problem+json`: 400 validation, 401 missing/invalid authentication, 403 role denial, 404 missing/foreign resource, and 409 for a concurrent foreign-key conflict. Existing global error conventions are retained.

Indexes cover school/class/section/assigned-date filters, portal class-section/due-date ordering, school/subject/assigned-date filters, and school/class/publication ordering. Class, section and subject deletion is restricted while assignments reference them. Deleted creator accounts leave a null creator; deleting a class with class-scoped notices is restricted.

## Demo seed

Development seeding ensures two assignments for each of DEMO's ten class-sections, using two different subjects: one past-due revision item and one upcoming practice item relative to the first seed date. All use the seeded admin as creator. Three notices are seeded: two whole-school, one for the first demo class.

Existing seed rows are matched by stable class/section/subject/title keys and are never rewritten or rescheduled. Repeating a seed preserves audit timestamps and edits. As calendar time advances, an existing upcoming assignment naturally becomes overdue.

## Verification

Use a fresh disposable database and migrate to AddFinance first, capture the original schemas, then apply AddHomework and seed. `scripts/verify-homework-database.mjs` verifies schema changes, seeded roles and links, and byte-for-byte seed idempotence. It expects the disposable database `school_management_homework_verify` on port 55432 and the two schema dumps in `.verification/`.

Run the HTTP suites sequentially against the disposable API:

```powershell
$env:API_BASE_URL = 'http://localhost:5080'
node scripts/verify-w1-with-homework.mjs
node scripts/verify-fees.mjs
node scripts/verify-attendance.mjs
node scripts/verify-exams.mjs
node scripts/verify-finance.mjs
node scripts/verify-homework.mjs
dotnet build --configuration Release
```

The W1 adapter keeps every original HTTP assertion and excludes additive module routes only from W1's fixed Swagger inventory. The new HTTP suite creates isolated schools and real Identity accounts, fees, attendance and published exams. It tests same-school child isolation, account lifecycle, shared-student parents, staff/portal role walls, scoped CRUD, validation and demo results. Do not run integration fixture suites on the working school database.

To roll back AddHomework, first resolve multiple accounts linked to the same student: its Down migration restores the old unique StudentId index.

Verified on 21 December 2026 against the disposable database, with suites run sequentially:

| Suite | Passed | Failed |
| --- | ---: | ---: |
| W1 Identity / CRUD | 151 | 0 |
| W2 Fees | 169 | 0 |
| W3 Attendance | 329 | 0 |
| W4 Exams | 408 | 0 |
| W5 Finance | 357 | 0 |
| W6 Homework / Parents / Portal HTTP | 581 | 0 |
| W6 schema / seed idempotence | 9 | 0 |

Release build: zero warnings and zero errors. EF reports no pending model changes. The user-by-student audit found no existing reverse user lookup using Single/SingleOrDefault on StudentId; the portal resolves by unique JWT user ID, and parent lists tolerate multiple accounts for the same student.

After the disposable gate passed, AddHomework and the demo seed were applied to local school_management. All three local parent accounts passed smoke checks for login, linked child, current attendance, child-only bills, published report card and two homework items. Temporary verification servers were stopped afterward.
