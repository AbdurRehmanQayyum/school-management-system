# Fees module (W2)

The module adds seven tables under the PostgreSQL `fees` schema, with one additive migration: **`20261130162900_AddFees`**. It leaves W1 tables, auth, DTOs, controllers and services intact. No new packages or Identity tables were added.

## Run

From the backend root, with the configured PostgreSQL connection:

```powershell
dotnet restore
dotnet tool restore
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet ef database update -p src/SchoolManagement.Infrastructure -s src/SchoolManagement.Api
dotnet run --project src/SchoolManagement.Api -- seed
dotnet run --project src/SchoolManagement.Api
```

The configured local database was migrated and seeded during implementation. The seed is repeatable: it fills missing DEMO fee heads/plans, generates the current month's bills idempotently, and records the two sample payments only once per month. Existing Identity credentials are not changed. This checkout's seed credentials remain **DEMO / admin / admin12345**, rather than the `admin123` stated in the new brief.

Use Development Swagger at `http://localhost:5000/swagger`; authorize with the JWT returned by `/api/auth/login`.

## Routes

All endpoints require a bearer token. Writes require `SUPER_ADMIN` or `ADMIN`.

| Method | Route | Purpose |
|---|---|---|
| GET / POST | `/api/fees/heads` | Paged head list / create |
| GET / PUT / DELETE | `/api/fees/heads/{id}` | Head CRUD |
| PATCH | `/api/fees/heads/{id}/active` | Set `{ "isActive": false }` or true |
| GET / PUT | `/api/fees/plans/{studentId}` | Read / replace `{ "items": [...] }` |
| POST | `/api/fees/bills/generate` | Monthly or one-time generation |
| GET | `/api/fees/bills` | Filtered, paged bill list |
| GET | `/api/fees/bills/{id}` | `{ bill, items, allocations }` |
| POST | `/api/fees/bills/{id}/waive` | Waive bill; existing money/allocations retained |
| GET / POST | `/api/fees/payments` | Paged receipts / record a payment |
| GET | `/api/fees/payments/{id}` | Receipt with student and allocations |
| GET | `/api/fees/reports/defaulters` | Grouped, paged overdue report |

Lists use `{ items, total, page, pageSize }`, defaults 1/20 and maximum page size 100. Heads accept `isActive`; bills accept `studentId`, `classId`, `year`, `month`, `status`; payments accept `studentId`, `year`, `month`; defaulters accept `classId`, `year`, `month`, `asOf`. Referenced foreign-school students, classes, heads, bills and payments return 404.

Examples:

```json
// POST /api/fees/heads
{
  "name": "Tuition",
  "code": "TUITION",
  "classId": null,
  "amount": 3500.00,
  "frequency": "MONTHLY",
  "isActive": true
}
```

```json
// PUT /api/fees/plans/{studentId}
{
  "items": [
    { "feeHeadId": "tuition-id", "discountType": "NONE", "discountValue": 0 },
    { "feeHeadId": "transport-id", "discountType": "PERCENT", "discountValue": 10, "discountReason": "Concession" }
  ]
}
```

```json
// POST /api/fees/bills/generate
{ "mode": "MONTHLY", "year": 2026, "month": 11 }
```

```json
// POST /api/fees/bills/generate
{ "mode": "ONE_TIME", "studentId": "student-id" }
```

```json
// POST /api/fees/payments: omit allocations for oldest-due-first allocation
{
  "studentId": "student-id",
  "amount": 2500.00,
  "method": "CASH",
  "note": "First installment"
}
```

Explicit payment allocation is an optional array `allocations: [{ "billId": "bill-id", "amount": 2500.00 }]`. Every allocation must be positive, unique per bill, owned by the same student/school, and within that bill's balance; the sum must equal the payment amount. No unallocated credit, payment edits, payment deletes, or soft deletes are exposed. Supported payment methods are CASH, BANK, CHEQUE and ONLINE.

## Data and money rules

- New money and discount columns use `decimal(18,2)`. Amounts with more than two decimal places, negative amounts and values outside the database range return 400. Zero-value fee heads are permitted; payment/allocation amounts must be positive.
- Discounts round half away from zero, then clamp to the head amount. FIXED discounts above the amount and PERCENT discounts of 100 or more yield zero effective cost. NONE requires a zero discount value.
- Bill items store head name/code/amount/discount snapshots. Editing heads or replacing plans affects later generation only. The legacy student `MonthlyDiscount` is not additionally applied to the new per-head discount system.
- Only ACTIVE students with assigned, active heads of the requested frequency are eligible. A class-specific head can only be assigned to students in that class; a null ClassId applies school-wide. Inactive heads are excluded from generation.
- Monthly uniqueness is enforced by a filtered index on SchoolId/StudentId/Year/Month. Admission bills carry ONE_TIME frequency and coexist with monthly bills for the same period. One-time generation is idempotent for enrollment: one admission bill per student, including when retried in another month. New one-time charging workflows beyond enrollment are outside W2.
- Default due date is the tenth of the requested month. `dueDate` overrides it. Default one-time year/month and report `asOf` use the current UTC date. Defaulters use strict `DueDate < asOf`, unpaid/partially-paid status, and outstanding balance, grouped and sorted in PostgreSQL before pagination.
- Zero-net bills are immediately PAID. Waiving marks the bill WAIVED without rewriting its historical totals or payments; waived bills cannot receive further allocations.
- Fee heads referenced by a plan **or historical bill item** cannot be deleted (409); deactivate them instead. This preserves historical foreign keys.

## Transactions, numbering and concurrency

Each fee mutation runs in a database transaction. EF `ExecuteUpdateAsync` performs a same-value update on the school's BILL counter row, obtaining PostgreSQL's transaction-duration row lock before mutable plans and balances are read. Receipt counter increments happen in the same transaction. No raw SQL or provider SQL locking hints were introduced.

All financial writes for one school follow the same lock order, preventing generation/payment/waiver/plan-change races. Different schools use independent rows. Counter initialization races and database deadlocks have bounded retries. Validation failures and failed generation batches roll back the data and counters together.

Bill numbers are `{SCHOOLCODE}-{YYYYMM}-{SEQ:D4}`; receipts are `{SCHOOLCODE}-R-{SEQ:D4}`. Sequences are school-wide, not reset monthly, matching FeeCounter's SchoolId/CounterType key. Failed payments/generation do not leave gaps. Payment allocations restrict parent deletes; bill items cascade with their bill.

## Compatibility and layering choices

This checkout differs from the assumptions in the brief:

- W1 has PRINCIPAL/TEACHER/STUDENT, not ADMIN/SUPER_ADMIN. A new claims transformation provides the ADMIN alias to a legacy PRINCIPAL **only on `/api/fees` requests**. W1 tokens, persisted roles and authorization elsewhere are unchanged. ADMIN and SUPER_ADMIN role claims are also accepted on Fees writes; teacher/student writes return 403.
- W1 contains unused integer-money FeeHead, FeeChallan and Payment stubs. Replacing them would require changing protected W1 models and relationships. The new Domain entities live under `Entities/Fees`, and the new tables under `fees`; no live new Fees endpoint uses those legacy stubs.
- FluentValidation stays in `Api/Validation/Fees` so Application retains its no-external-library rule. DTOs, service/repository contracts and the fee unit-of-work contract are in Application. Implementations are in Infrastructure; the controller injects only IFeeService.
- Only three existing W1 source files changed: AppDbContext (DbSets), DependencyInjection (new registrations), and DemoSeeder (calls into the new fee seeder after its W1 transaction commits). The existing Initial migration is unchanged; AddFees and its model snapshot are the only migration changes.

## Verification

Use a **disposable**, migrated and seeded database for HTTP suites; they create isolated test schools and financial records:

```powershell
$env:API_BASE_URL = 'http://localhost:5000'
node scripts/verify-fees.mjs
node scripts/verify-w1-with-fees.mjs
psql -h localhost -U postgres -d school_management -f scripts/verify-schema.sql
psql -h localhost -U postgres -d school_management -f scripts/verify-fees-schema.sql
```

The W1 adapter executes the original `verify-api.mjs` without changing its file. It limits that script's fixed Swagger inventory assertion to W1 paths so adding Fees endpoints does not invalidate the inventory count; all original HTTP/business assertions still run.

Recorded results: **169 Fees HTTP assertions passed; 151 W1 assertions passed; zero failures.** Both schema suites passed. Coverage includes discount rounding/floor, idempotent and concurrent generation, monthly/admission coexistence, unchanged snapshots, partial/full transitions, oldest-first allocation, overpayment, immutable payment routes, waived debt, tenant-independent/gap-free numbering, cross-school 404s, atomic plan replacement, and generation rollback after an earlier bill number was allocated. Repeat seeding and the Release build with warnings as errors also passed.

DEMO data includes Admission 15000 (ONE_TIME), Tuition 3500, Exam Fee 500, Transport 1000 (MONTHLY), transport concessions on a few students, admission assignments for two students, current-month bills, one full payment and one partial payment. The seed uses an overdue due-date override if run before the tenth so the defaulters report has data on day one.
