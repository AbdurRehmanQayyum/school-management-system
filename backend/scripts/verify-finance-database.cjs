const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

// PostgreSQL fixture/fault-injection checks only. Production runtime uses EF.
// Refuse the working database: this script mutates only disposable test fixtures.
const database = process.env.FINANCE_VERIFY_DB ?? 'school_management_finance_verify';
if (!/^school_management_[a-z0-9_]+_verify$/.test(database)) throw Error('A disposable school_management_*_verify database is required.');
const port = process.env.FINANCE_VERIFY_PORT ?? '55432';
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
const psql = process.env.PSQL_PATH ?? 'E:/PostgreSQL/bin/psql.exe';
const args = ['-h', '127.0.0.1', '-p', port, '-U', 'postgres', '-d', database, '-tA', '-v', 'ON_ERROR_STOP=1', '-c'];
const sql = text => execFileSync(psql, [...args, text], { encoding: 'utf8' }).trim();
const literal = value => "'" + String(value).replaceAll("'", "''") + "'";
let checks = 0;
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
let token;
async function http(path, method = 'GET', body, expected = 200) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text(); equal(response.status, expected, `${method} ${path}: ${text.slice(0, 400)}`); return text ? JSON.parse(text) : null;
}
async function main() {
  equal(sql("SELECT count(*) FROM information_schema.tables WHERE table_schema='finance' AND table_type='BASE TABLE'"), '4', 'Four dedicated Finance tables');
  equal(sql("SELECT count(*) FROM information_schema.columns WHERE table_schema='finance' AND column_name='Amount' AND numeric_precision=18 AND numeric_scale=2"), '2', 'Exact numeric(18,2) storage');
  equal(sql("SELECT count(*) FROM pg_indexes WHERE schemaname='finance' AND indexname LIKE 'UX_%' AND indexdef LIKE 'CREATE UNIQUE INDEX%'"), '4', 'All required uniqueness constraints');
  equal(sql("SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='finance' AND c.contype='f'"), '7', 'School/category/account FKs present');
  const tables = ['ExpenseCategory', 'Expense', 'IncomeRecord', 'FinanceCounter'];
  const snapshot = () => Object.fromEntries(tables.map(table => [table, JSON.parse(sql(`SELECT COALESCE(json_agg(x ORDER BY x."Id")::text,'[]') FROM finance."${table}" x JOIN "School" s ON s."Id"=x."SchoolId" WHERE s."Code"='DEMO'`))]));
  const feeSnapshot = () => sql(`SELECT COALESCE(json_agg(x ORDER BY x."Id")::text,'[]') FROM fees."Payment" x JOIN "School" s ON s."Id"=x."SchoolId" WHERE s."Code"='DEMO'`);
  const initial = snapshot(), feesBefore = feeSnapshot();
  equal(tables.map(table => initial[table].length), [6, 18, 2, 2], 'Seed population');
  for (let repeat = 0; repeat < 2; repeat++) {
    execFileSync('dotnet', ['run', '--project', 'src/SchoolManagement.Api', '--configuration', 'Release', '--no-build', '--no-launch-profile', '--', 'seed'], { env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ConnectionStrings__Default: `Host=127.0.0.1;Port=${port};Database=${database};Username=postgres` }, stdio: 'pipe' });
    equal(snapshot(), initial, 'Repeated seed preserves Finance IDs, amounts, numbers, user references and all timestamps');
    equal(feeSnapshot(), feesBefore, 'Finance seeding never duplicates or modifies W2 fee income');
  }
  const auth = await http('/api/auth/setup', 'POST', { school: { name: 'Finance database checks', code: `FINDB_${Date.now()}` }, campusName: 'Main', principal: { name: 'Principal', username: 'admin', password: 'Integration12345' }, session: { name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' } });
  token = auth.token; const schoolId = auth.user.schoolId;
  equal(sql(`SELECT count(*) FROM "School" WHERE "Id"=${literal(schoolId)}`), '1', 'API and SQL point to the same disposable database');
  const counters = () => sql(`SELECT count(*) FROM finance."FinanceCounter" WHERE "SchoolId"=${literal(schoolId)}`);
  equal(counters(), '0', 'New school has no Finance counters');
  await http('/api/finance/reports/summary?year=2024&month=2'); await http('/api/finance/reports/profit-loss?year=2024');
  equal(counters(), '0', 'Read-only reports never initialize counters');
  const category = await http('/api/finance/expense-categories', 'POST', { name: 'Utilities' }, 201);
  const today = new Date().toISOString().slice(0, 10);
  const expenseBody = { categoryId: category.id, expenseDate: today, amount: 1.11 };
  const first = await http('/api/finance/expenses', 'POST', expenseBody, 201);
  const counterValue = type => sql(`SELECT "CurrentValue" FROM finance."FinanceCounter" WHERE "SchoolId"=${literal(schoolId)} AND "CounterType"=${literal(type)}`);
  const setCounter = (type, value) => sql(`UPDATE finance."FinanceCounter" SET "CurrentValue"=${Number(value)} WHERE "SchoolId"=${literal(schoolId)} AND "CounterType"=${literal(type)}`);
  // A stale counter forces a unique-voucher failure AFTER the increment.
  setCounter('VOUCHER', 0);
  await http('/api/finance/expenses', 'POST', expenseBody, 409);
  equal(counterValue('VOUCHER'), '0', 'Failed insert rolls back an already allocated number');
  equal(sql(`SELECT count(*) FROM finance."Expense" WHERE "SchoolId"=${literal(schoolId)}`), '1', 'Failed insert leaves no partial expense');
  setCounter('VOUCHER', 1);
  const second = await http('/api/finance/expenses', 'POST', expenseBody, 201);
  equal([first.voucherNo.split('-').at(-1), second.voucherNo.split('-').at(-1)], ['0001', '0002'], 'Allocation resumes without a gap');
  setCounter('INCOME', 2147483647);
  await http('/api/finance/incomes', 'POST', { source: 'Grant', incomeDate: today, amount: 2.22 }, 409);
  equal(counterValue('INCOME'), '2147483647', 'Exhaustion cannot wrap the integer counter');
  setCounter('INCOME', 0);
  const income = await http('/api/finance/incomes', 'POST', { source: 'Grant', incomeDate: today, amount: 2.22 }, 201);
  equal(income.incomeNo.split('-').at(-1), '0001', 'Exhaustion failure creates no income record or allocation');

  const campus = (await http('/api/campuses')).items[0];
  const cls = await http('/api/classes', 'POST', { campusId: campus.id, name: 'Class 1', level: 1 }, 201);
  const section = await http('/api/sections', 'POST', { classId: cls.id, name: 'A' }, 201);
  const student = await http('/api/students', 'POST', { campusId: campus.id, sectionId: section.id, admissionNo: 'BOUNDARY', name: 'Boundary Student', fatherName: 'Guardian' }, 201);
  const head = await http('/api/fees/heads', 'POST', { name: 'Boundary fee', code: 'BOUNDARY', amount: 10, frequency: 'MONTHLY' }, 201);
  await http(`/api/fees/plans/${student.id}`, 'PUT', { items: [{ feeHeadId: head.id }] });
  await http('/api/fees/bills/generate', 'POST', { mode: 'MONTHLY', year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) });
  const bill = (await http('/api/fees/bills')).items[0];
  const amounts = [1.11, 2.22, 4.44], instants = ['2024-02-29T00:00:00+00', '2024-02-29T23:59:59.999999+00', '2024-03-01T00:00:00+00'];
  for (let index = 0; index < amounts.length; index++) {
    const payment = await http('/api/fees/payments', 'POST', { studentId: student.id, amount: amounts[index], method: 'CASH', allocations: [{ billId: bill.id, amount: amounts[index] }] }, 201);
    // Fixture timestamps exercise exact UTC boundaries; the immutable W2 API is unchanged.
    sql(`UPDATE fees."Payment" SET "PaidAt"=${literal(instants[index])}::timestamptz WHERE "Id"=${literal(payment.id)} AND "SchoolId"=${literal(schoolId)}`);
  }
  equal((await http('/api/finance/reports/summary?from=2024-02-29&to=2024-02-29')).income.feeCollection, 3.33, 'Includes both midnight and the final microsecond of the UTC day');
  equal((await http('/api/finance/reports/summary?from=2024-03-01&to=2024-03-01')).income.feeCollection, 4.44, 'Exclusive next midnight prevents double counting');
  const annual = await http('/api/finance/reports/profit-loss?year=2024');
  equal([annual.months[1].feeCollection, annual.months[2].feeCollection, annual.totals.feeCollection], [3.33, 4.44, 7.77], 'Yearly UTC grouping matches summary boundaries');
  equal(sql(`SELECT count(*) FROM finance."IncomeRecord" WHERE "SchoolId"=${literal(schoolId)}`), '1', 'Fee collections never become other-income records');
  console.log(`PASS: ${checks} Finance database/HTTP checks; 0 failures. Seed repeats preserved all rows/timestamps; rollback, exhaustion and UTC boundaries verified.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
