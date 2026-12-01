# Finance module W5

Migration `20261201165131_AddFinance` adds four tables in schema `finance`: `ExpenseCategory`, `Expense`, `IncomeRecord` and `FinanceCounter`. W1's unused public Expense table stays intact. Application owns contracts/DTOs; Infrastructure owns EF repositories, transactional numbering, service and seed; API controllers remain thin. No packages were added.

## Authentication and endpoints

All routes require a bearer token. Every lookup, list, mutation and report uses the JWT school. A foreign-school identifier returns 404, including category filters and category IDs in expense commands. Reads allow every authenticated role; writes require `SUPER_ADMIN` or `ADMIN`. Legacy `PRINCIPAL` receives the existing request-scoped ADMIN alias extended to `/api/finance`; W1–W4 authorization stays unchanged. Swagger remains Development-only.

| Method | Endpoint | Parameters/command |
|---|---|---|
| GET | `/api/finance/expense-categories` | Optional `isActive`, `page`, `pageSize` |
| POST | `/api/finance/expense-categories` | `{ "name": "Utilities", "isActive": true }` |
| PUT | `/api/finance/expense-categories/{id}` | Same category command |
| PATCH | `/api/finance/expense-categories/{id}/active` | `{ "isActive": false }` |
| DELETE | `/api/finance/expense-categories/{id}` | 409 if expenses reference it |
| GET | `/api/finance/expenses` | Optional `categoryId`, `from`, `to`, `page`, `pageSize` |
| POST | `/api/finance/expenses` | Expense command below |
| GET | `/api/finance/expenses/{id}` | Expense detail |
| PUT | `/api/finance/expenses/{id}` | Expense command; voucher number stays unchanged |
| DELETE | `/api/finance/expenses/{id}` | Corrections/deletion allowed |
| GET | `/api/finance/incomes` | Optional `from`, `to`, `page`, `pageSize` |
| POST | `/api/finance/incomes` | Income command below |
| GET | `/api/finance/incomes/{id}` | Income detail |
| PUT | `/api/finance/incomes/{id}` | Income command; income number stays unchanged |
| DELETE | `/api/finance/incomes/{id}` | Corrections/deletion allowed |
| GET | `/api/finance/reports/summary` | Either `year` + `month`, or `from` + `to` |
| GET | `/api/finance/reports/profit-loss` | Required `year` |

Paged lists use `{ items, total, page, pageSize }`, default page 1/size 20, maximum size 100. Filters apply before pagination. Expense/income lists sort by transaction date descending, creation time descending and ID; category lists sort by name and ID. Dates are ISO `YYYY-MM-DD`, enums serialize as strings, amounts are JSON numbers. New records return 201; other writes return 200; deletes return `{ "deleted": true }`. Validation, missing records and conflicts use RFC 7807 ProblemDetails with 400/404/409.

## Categories and bookkeeping commands

Categories have a name (required, up to 200 characters), active flag and audit timestamps. Names are unique per school. Referenced categories cannot be deleted; deactivate them instead. Inactive categories cannot be selected for a new expense or a category change. An existing expense may retain its inactive category during correction.

```json
{
  "categoryId": "category-id",
  "expenseDate": "2026-12-01",
  "amount": 20000.50,
  "description": "Electricity bill",
  "paidTo": "Electricity provider"
}
```

Expense responses include `id`, `categoryId`, `categoryName`, `voucherNo`, `expenseDate`, `amount`, `description`, `paidTo`, `createdByUserId`, `createdAt` and `updatedAt`. Description allows 500 characters; paidTo allows 200. Missing/null optional text clears it during update.

```json
{
  "source": "Donation",
  "incomeDate": "2026-12-01",
  "amount": 25000.00,
  "description": "Library donation"
}
```

Income responses include `id`, `incomeNo`, `source`, `incomeDate`, `amount`, `description`, `receivedByUserId`, `createdAt` and `updatedAt`. Source is required, up to 100 characters; description allows 500. IncomeRecords represent non-fee income. W2 payments are read directly for fee collection; Finance never copies or writes them.

Both amounts must be positive, no greater than 9999999999999999.99, with at most two decimals, matching numeric(18,2). Excess precision is rejected rather than rounded. Both transaction dates are required and cannot exceed today's UTC date; historical dates and weekends are allowed. List filters permit either bound independently; when both are supplied, from must not exceed to.

Expenses and IncomeRecords can be edited or deleted, unlike W2 payments. Original number, recording user and createdAt remain unchanged on update; updatedAt reflects correction time. User IDs come from JWT sub on creation. Accounts deleted later set the user reference null while retaining the record. School/category references restrict deletion.

## Numbering and transactions

Numbers use `{SCHOOLCODE}-V-{SEQ}` and `{SCHOOLCODE}-I-{SEQ}`, with at least four sequence digits, e.g. `DEMO-V-0001` and `DEMO-I-0001`. Counters are independent per school and type. Creating categories does not advance either sequence.

Every Finance write uses one EF transaction. Missing school counters initialize safely under competing first writes. An EF-generated no-op UPDATE locks the school's VOUCHER counter row before reading mutable bookkeeping data. Increment and record insertion then commit together. Rollback restores counter changes, so failed creations consume no number; concurrent creations have no duplicates or allocation gaps. Bounded retries cover counter initialization races, serialization failures and deadlocks. Exhaustion at Int32.MaxValue returns 409. Runtime code adds no raw SQL or locking hints.

Deleting a committed record leaves its historical number unused; numbers are never recycled or renumbered. Thus gap-free allocation refers to successful creations, not the remaining visible list after permitted deletions.

## Summary report

Use exactly one complete selector:

```text
GET /api/finance/reports/summary?year=2026&month=12
GET /api/finance/reports/summary?from=2026-12-01&to=2026-12-31
```

Partial selectors, mixed selectors, reversed ranges, invalid years/months and invalid dates return 400. Years 1–9999 and months 1–12 are supported. Calendar selectors include the entire month, including leap days. Report ranges may include future dates; they simply contain no future transaction data.

```json
{
  "from": "2026-12-01",
  "to": "2026-12-31",
  "income": { "feeCollection": 23.45, "otherIncome": 100.25, "total": 123.70 },
  "expenses": {
    "total": 80.30,
    "byCategory": [
      { "categoryId": "salary-id", "name": "Salaries", "total": 60.10 },
      { "categoryId": "utilities-id", "name": "Utilities", "total": 20.20 }
    ]
  },
  "net": 43.40
}
```

`feeCollection = sum(fees.Payment.Amount where PaidAt falls in the UTC date range)`

`otherIncome = sum(finance.IncomeRecord.Amount by IncomeDate)`

`expenses.total = sum(finance.Expense.Amount by ExpenseDate)`

`income.total = feeCollection + otherIncome`

`net = income.total - expenses.total`

Date bounds are inclusive. PaidAt filtering uses UTC midnight at from and an exclusive UTC midnight after to, including every fraction of the final day. The maximum supported date is handled without date overflow. Bills, allocations and unpaid balances are not revenue; each W2 Payment contributes once, regardless of allocation count. Expense breakdown includes only categories with records in range and uses current category names. Corrections/deletions affect subsequent reports immediately.

Reports run their EF aggregate queries in one repeatable-read snapshot, so fee, income and expense figures are mutually consistent while writes occur. They do not create counters or any stored report rows. Decimal arithmetic uses the persisted two-decimal amounts, without floating-point calculation or intermediate percentage rounding. Empty amounts are zero. Clients may format numeric JSON values to two decimal places; trailing zeros do not change the numeric contract.

## Annual profit/loss

`GET /api/finance/reports/profit-loss?year=2026` returns `{ year, months, totals }`. `months` always has twelve ordered rows, month 1 through 12. Each is `{ month, feeCollection, otherIncome, expenses, net }`; empty months contain numeric zeros. `totals` contains the same four money fields summed across the year. Monthly figures follow the summary rules, including UTC PaidAt boundaries, and net may be negative.

## Exam session-name addition

The existing `exams.Exam` model has no session FK. A read-only, school-scoped lookup matches its startDate to AcademicSession's inclusive start/end dates. If sessions overlap, the latest startDate wins, then ID provides stable ordering. No match returns null, rather than attaching an unrelated active session. Exam lists resolve page sessions in one query.

`sessionName` now appears in ExamDto (list, detail, commands, embedded subject/sheet/report exam), each report-card list row and the detailed report's root. There is no schema change to W4. See [exams.md](exams.md).

## Migration, seed and verification

With the intended Development connection configured:

```powershell
dotnet ef database update --project src/SchoolManagement.Infrastructure --startup-project src/SchoolManagement.Api --configuration Release
dotnet run --project src/SchoolManagement.Api --configuration Release --no-launch-profile -- seed
```

Finance seeding adds Salaries, Utilities, Maintenance, Stationery, Transport and Misc. The current UTC month and preceding two months each receive six expenses on their first day: salaries 150000, utilities 20000 plus deterministic variation, and smaller costs in the remaining categories. Donation 25000 is recorded in the current month and Hall Rent 15000 in the preceding month. The standard fixture has 6 categories, 18 expenses, 2 IncomeRecords and 2 counters, all attributed to the seeded admin.

The specified expenses exceed W2's small seeded collections. As approved, the demo preserves those amounts and shows the resulting loss; it does not invent revenue or change Fees data to force a profit. Seeding fills missing category/month and source/month entries, preserves existing rows and timestamps, respects inactive categories and never deletes older months. Existing numbers and counter values remain unchanged on repeated runs.

Run regression fixtures only against a disposable, migrated and seeded API:

```powershell
$env:API_BASE_URL = 'http://localhost:5080'
node scripts/verify-w1-with-finance.mjs
node scripts/verify-fees.mjs
node scripts/verify-attendance.mjs
node scripts/verify-exams.mjs
node scripts/verify-finance.mjs
node scripts/verify-finance-database.cjs
dotnet build --configuration Release --no-restore
```

The new W1 adapter preserves all original assertions and excludes additive module paths from its fixed Swagger inventory. W1–W4 scripts remain unchanged. Finance tests cover validation, CRUD/audits, immutable numbers, referenced/inactive categories, per-school and concurrent counters, live fee-derived reports, leap days, zero months and annual totals, tenant/role checks, session names and the seed smoke. Disposable verification also checks schema preservation, repeat seed stability, rollback after number allocation, exhaustion and UTC payment boundaries.

`verify-finance-database.cjs` defaults to PostgreSQL 127.0.0.1:55432 and `school_management_finance_verify`; override with `FINANCE_VERIFY_PORT`, `FINANCE_VERIFY_DB` and `PSQL_PATH` if needed. It refuses database names outside `school_management_*_verify`. SQL is used only for test fixtures and fault injection; application runtime uses transactional EF. Run the suites sequentially so the existing W4 serializable stress tests do not compete with unrelated fixture setup writes.

Recorded verification: W1 **151**, W2 **169**, W3 **329**, W4 **408**, Finance **357** HTTP assertions and **44** additional database/HTTP checks passed, with zero failures. Release build: zero warnings and errors. Existing public/fees/attendance/exams schema dumps are equivalent before and after AddFinance, and EF reports no pending model changes.
