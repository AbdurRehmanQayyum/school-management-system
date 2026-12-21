# W6 Parent accounts and portal

Parents use the existing `POST /api/auth/login` with `{schoolCode,username,password}`. Login retains W1 password verification, five-failure/five-minute lockout, account activity checks, LastLoginAt recording and JWT issuance. The response and signed JWT role are `PARENT`; `GET /api/auth/me` also returns PARENT. There is no new auth endpoint.

The existing role seeder now ensures PARENT through the shared Role enum. Roles are data, never migration inserts. A parent is an existing ApplicationUser with SchoolId and StudentId, plus the PARENT role. Multiple parents can point to the same student. Username uniqueness remains normalized and per school, including conflicts with staff accounts. Display names are stored in an existing Identity user claim (`displayName`); no extra profile column or table is needed.

## Parent management: SUPER_ADMIN / ADMIN only

**PRINCIPAL has no ADMIN alias on /api/parents and receives 403.** Teachers, students and parents also receive 403. Responses carry `Cache-Control: no-store`.

| Method | Route | Behavior |
| --- | --- | --- |
| POST | /api/parents | Create linked account; 201 |
| GET | /api/parents | Paged list; optional studentId |
| POST | /api/parents/{id}/reset-password | New temporary password |
| POST | /api/parents/{id}/deactivate | Block login and portal access |
| POST | /api/parents/{id}/activate | Restore account activity |

Create example:

```json
{
  "studentId": "<student-id>",
  "username": "father.ali",
  "displayName": "Muhammad Akram",
  "initialPassword": "parent123"
}
```

initialPassword is optional; omission generates a cryptographically random temporary password. Identity's existing password policy applies to supplied and generated passwords. displayName is required, maximum 200 characters. Username is required, maximum 256, and must satisfy the existing Identity username validator. The default MustChangePassword is true. Administrators can explicitly set `"mustChangePassword":false` for a demo account; production accounts should keep the default.

Create returns `{parent:{id,username,displayName,studentId,studentName,isActive,mustChangePassword,lastLoginAt},temporaryPassword}`. Deliver the credential from this response to the intended parent. The password is never stored in plaintext or returned by list, activate, deactivate, auth/me or portal endpoints. Only Identity's password hash persists. A reset returns `{id,temporaryPassword}` with a newly generated credential; the old password stops working, lockout is cleared, and MustChangePassword becomes true. This module records the existing password-change flag; it does not add a new password-change endpoint.

List accepts `studentId`, `page=1`, `pageSize=20` (maximum 100) and returns `{items,total,page,pageSize}`. Items have exactly the parent fields above, with no credential field. Foreign-school student IDs return 404. A missing/foreign parent ID returns 404 for all lifecycle commands. Duplicate normalized usernames in the same school return 400. The same username in another school remains valid.

Create, role assignment and display-name claim creation share one transaction. Password reset and flag changes also share a transaction. Account activity updates are single Identity updates. Reset does not introduce a new JWT revocation system; previously issued parent JWTs retain their normal expiry. Portal requests independently recheck current account activity, role and student link, so deactivation immediately blocks an existing token from reading portal data.

## Parent-only portal

Every /api/portal endpoint requires PARENT. Staff JWTs receive 403; anonymous calls receive 401. A PARENT JWT cannot access any other /api staff endpoint, including older W1–W5 GET routes; those return 403. The only non-portal exceptions are the existing auth/login and auth/me endpoints.

On **every request**, the server resolves the unique JWT subject and SchoolId to an active PARENT account, reads its current StudentId, and verifies the linked student's school and current class/section school. Missing/inactive/unlinked/foreign accounts receive 403. It never reverse-resolves a parent by StudentId.

No portal request DTO or route accepts a studentId. Unrecognized query parameters, including a forged studentId, classId or sectionId, cannot replace the linked child. Bill details additionally match both the linked child and school before loading W2 detail. Report cards additionally match published status, school and the child's current class before using W4 calculations.

All paged endpoints return `{items,total,page,pageSize}`; defaults are page 1 and pageSize 20, maximum 100. Portal responses use `Cache-Control: no-store`.

| GET route | Parameters | Response |
| --- | --- | --- |
| /api/portal/overview | None | Student, current-month attendance, outstanding fees, latest published card summary |
| /api/portal/bills | year, month, status, page, pageSize | Paged W2 BillDto |
| /api/portal/bills/{id} | None | W2 BillDetailDto; another child's bill returns 404 |
| /api/portal/attendance | Required year and month | W3 StudentAttendanceSummaryDto |
| /api/portal/report-cards | page, pageSize | Paged full W4 ReportCardDto |
| /api/portal/report-cards/{examId} | None | Full W4 card for linked child |
| /api/portal/homework | from, to, page, pageSize | Paged homework for current class-section |
| /api/portal/announcements | page, pageSize | School-wide + current-class announcements |

Overview returns:

```json
{
  "student": {
    "studentId": "<linked-child>",
    "admissionNo": "DEMO-001",
    "name": "Muhammad Ali",
    "fatherName": "Muhammad Akram",
    "phone": "03001234500",
    "classId": "<class-id>",
    "className": "Class 1",
    "sectionId": "<section-id>",
    "sectionName": "A",
    "rollNo": 1
  },
  "attendancePercentage": 90,
  "outstandingFees": 3000,
  "latestReportCard": {
    "examId": "<published-exam>",
    "examTitle": "Midterm 2025-26",
    "percentage": 78,
    "grade": "B",
    "position": 2,
    "classSize": 6
  }
}
```

Numbers above illustrate the shape; the API computes actual values. W3 attendance is `100 * (PRESENT + LATE) / (PRESENT + LATE + ABSENT + LEAVE)`, rounded to one decimal away from zero; unmarked days are excluded and an unmarked month is zero. The current month uses UTC, matching W3 seed and query conventions.

Outstanding fees sum NetAmount minus PaidAmount on the child's UNPAID and PARTIALLY_PAID W2 bills across all periods; waived and paid bills are excluded. No billed total or other child's balance is counted.

Report lists include only PUBLISHED exams assigned to the child's current class, newest exam start date first, then creation time and ID. Each full card is calculated by the existing W4 service, preserving class-wide rankings, grade rules and sessionName. LatestReportCard is the first such card summarized, or null if there are none. A draft, other class, missing or foreign-school exam ID returns 404. No class roster or other student's card is returned.

Homework ranges filter AssignedDate inclusively; results order DueDate ascending, then ID. Both class and section come from the student's current enrollment, so a transfer changes visibility immediately. Announcements include null ClassId (whole school) plus the child's current ClassId, newest PublishedAt first. Foreign-school and other-class notices remain excluded.

Errors follow the existing RFC 7807 response conventions. Invalid ranges/paging/year/month return 400; child resource lookups return 404; role/account boundary violations return 403.

## Development demo

School code: `DEMO`.

| Username | Password | Linked student |
| --- | --- | --- |
| parent1 | parent123 | DEMO-001 |
| parent2 | parent123 | DEMO-002 |
| parent3 | parent123 | DEMO-003 |

Demo parent accounts have MustChangePassword=false. Each has actual seeded W2 bills, current-month W3 attendance, a published W4 report card, two class-section homework items and visible announcements. Existing accounts and credentials are not reset by repeated seeding.

Run the existing Development seed command after applying AddHomework:

```powershell
dotnet run --project src/SchoolManagement.Api --configuration Release --no-build --no-launch-profile -- seed
```

See [homework.md](homework.md) for migration and integration-suite verification. The W6 suite specifically checks same-school children A and B with different bills, attendance, report cards and homework, attempts query overrides, and verifies that two parents linked to A both work.
