import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Real HTTP/PostgreSQL integration suite. Use only a disposable migrated/seeded API.
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
let passed = 0;
const check = (value, message) => { assert.ok(value, message); passed++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); passed++; };
async function req(path, { method = 'GET', token, body, status = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  check((Array.isArray(status) ? status : [status]).includes(response.status), `${method} ${path}: ${response.status} ${text.slice(0, 600)}`);
  if (response.status >= 400 && response.status !== 405) check(response.headers.get('content-type')?.includes('application/problem+json'), `${path}: errors use RFC 7807`);
  return { status: response.status, data: text ? JSON.parse(text) : null };
}
const post = (path, body, token, status = 200) => req(path, { method: 'POST', body, token, status }).then(x => x.data);
const tag = randomUUID().replaceAll('-', '').slice(0, 12), today = new Date().toISOString().slice(0, 10), now = new Date(`${today}T00:00:00Z`);
const year = now.getUTCFullYear(), month = now.getUTCMonth() + 1;
const day = offset => new Date(now.getTime() + offset * 86400000).toISOString().slice(0, 10);
async function school(prefix) {
  const code = `${prefix}_${tag}`.toUpperCase();
  const result = await post('/api/auth/setup', { school: { name: `Finance ${prefix}`, code }, campusName: 'Main', principal: { name: 'Principal', username: 'admin', password: 'Integration12345' }, session: { name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' } });
  return { ...result, code };
}
const a = await school('FINA'), b = await school('FINB'), c = await school('FINC');
const token = a.token;
const category = (name, jwt = token, extra = {}, status = 201) => post('/api/finance/expense-categories', { name, ...extra }, jwt, status);
const salary = await category('Salaries'), utilities = await category('Utilities'), foreignCategory = await category('Foreign', b.token);
const expenseBody = (amount = 10.25, categoryId = salary.id, expenseDate = today, extra = {}) => ({ categoryId, expenseDate, amount, description: 'Office costs', paidTo: 'Supplier', ...extra });
const incomeBody = (amount = 20.50, incomeDate = today, extra = {}) => ({ source: 'Donation', incomeDate, amount, description: 'Other income', ...extra });
const expense = (body = expenseBody(), jwt = token, status = 201) => post('/api/finance/expenses', body, jwt, status);
const income = (body = incomeBody(), jwt = token, status = 201) => post('/api/finance/incomes', body, jwt, status);
const summary = (query, jwt = token, status = 200) => req(`/api/finance/reports/summary?${query}`, { token: jwt, status }).then(x => x.data);
const annual = (y, jwt = token, status = 200) => req(`/api/finance/reports/profit-loss?year=${y}`, { token: jwt, status }).then(x => x.data);

const paths = Object.entries((await req('/swagger/v1/swagger.json')).data.paths).filter(([path]) => path.startsWith('/api/finance'));
equal([paths.length, paths.reduce((sum, [, methods]) => sum + Object.keys(methods).length, 0)], [9, 17], 'Swagger includes all Finance routes');
for (const path of ['/api/finance/expense-categories', '/api/finance/expenses', '/api/finance/incomes', `/api/finance/reports/summary?year=${year}&month=${month}`, `/api/finance/reports/profit-loss?year=${year}`]) await req(path, { status: 401 });
await post('/api/finance/expenses', expenseBody(), undefined, 401);
equal((await req('/api/finance/expense-categories?pageSize=1', { token })).data.total, 2, 'Category paging uses the shared contract');
await category('Salaries', token, {}, 409); await category('', token, {}, 400);
const spare = await category('Spare');
await req(`/api/finance/expense-categories/${spare.id}`, { method: 'PUT', token, body: { name: 'Renamed', isActive: true } });
await req(`/api/finance/expense-categories/${spare.id}/active`, { method: 'PATCH', token, body: { isActive: false } });
equal((await req('/api/finance/expense-categories?isActive=false', { token })).data.items.map(x => x.name), ['Renamed'], 'Category toggle/filter works');
await req(`/api/finance/expense-categories/${spare.id}/active`, { method: 'PATCH', token, body: {}, status: 400 });
await expense(expenseBody(5, spare.id), token, 400);
await req(`/api/finance/expense-categories/${spare.id}`, { method: 'DELETE', token });
for (const amount of [0, -1, 0.001, 10000000000000000]) { await expense(expenseBody(amount), token, 400); await income(incomeBody(amount), token, 400); }
await expense(expenseBody(5, salary.id, day(1)), token, 400); await income(incomeBody(5, day(1)), token, 400);
await expense({ categoryId: salary.id, amount: 5 }, token, 400); await income({ source: 'Grant', amount: 5 }, token, 400);
await expense(expenseBody(5, salary.id, today, { paidTo: 'x'.repeat(201) }), token, 400);
await expense(expenseBody(5, salary.id, today, { description: 'x'.repeat(501) }), token, 400);
await income(incomeBody(5, today, { source: 'x'.repeat(101) }), token, 400);
await income(incomeBody(5, today, { source: '' }), token, 400);
await income(incomeBody(5, today, { description: 'x'.repeat(501) }), token, 400);
const first = await expense(expenseBody(60.10)), second = await expense(expenseBody(20.20, utilities.id));
const donation = await income(incomeBody(100.25));
equal([first.voucherNo, second.voucherNo, donation.incomeNo], [`${a.code}-V-0001`, `${a.code}-V-0002`, `${a.code}-I-0001`], 'Rejected commands consume no numbers; voucher and income sequences are independent');
equal([first.createdByUserId, donation.receivedByUserId], [a.user.id, a.user.id], 'Recording users come from JWT sub');
const originalExpense = (await req(`/api/finance/expenses/${first.id}`, { token })).data;
const originalIncome = (await req(`/api/finance/incomes/${donation.id}`, { token })).data;
equal(originalExpense.voucherNo, first.voucherNo, 'Expense detail resolves its number');
equal(originalIncome.incomeNo, donation.incomeNo, 'Income detail resolves its number');
await req(`/api/finance/expense-categories/${salary.id}`, { method: 'DELETE', token, status: 409 });

const campus = (await req('/api/campuses', { token })).data.items[0];
const cls = await post('/api/classes', { campusId: campus.id, name: 'Finance class', level: 1 }, token, 201);
const section = await post('/api/sections', { classId: cls.id, name: 'A' }, token, 201);
const student = await post('/api/students', { campusId: campus.id, sectionId: section.id, admissionNo: 'FIN-1', name: 'Finance Student', fatherName: 'Guardian' }, token, 201);
const head = await post('/api/fees/heads', { name: 'Finance fee', code: 'FINTUITION', amount: 123.45, frequency: 'MONTHLY' }, token, 201);
await req(`/api/fees/plans/${student.id}`, { method: 'PUT', token, body: { items: [{ feeHeadId: head.id }] } });
await post('/api/fees/bills/generate', { mode: 'MONTHLY', year, month }, token);
const bill = (await req('/api/fees/bills', { token })).data.items[0];
const payments = [];
for (const amount of [0.10, 0.20, 23.15]) payments.push(await post('/api/fees/payments', { studentId: student.id, amount, method: 'CASH', allocations: [{ billId: bill.id, amount }] }, token, 201));
const daily = await summary(`from=${today}&to=${today}`);
equal(daily.income, { feeCollection: 23.45, otherIncome: 100.25, total: 123.70 }, 'Summary reads actual W2 payments once, plus separate non-fee income');
equal([daily.expenses.total, daily.net], [80.30, 43.40], 'Summary uses exact decimal arithmetic');
equal(daily.expenses.byCategory.map(x => [x.name, x.total]), [['Salaries', 60.10], ['Utilities', 20.20]], 'Expense breakdown groups by current category');
equal((await req('/api/finance/incomes', { token })).data.total, 1, 'Fee payments do not create IncomeRecords');
await req(`/api/fees/payments/${payments[0].id}`, { method: 'PUT', token, body: {}, status: 405 });
await req(`/api/fees/payments/${payments[0].id}`, { method: 'DELETE', token, status: 405 });
const outsideExpense = await expense(expenseBody(50.50, salary.id, day(-1))), outsideIncome = await income(incomeBody(10, day(-1)));
equal((await summary(`from=${today}&to=${today}`)).net, 43.40, 'Inclusive day filter excludes records on the preceding date');
equal((await summary(`from=${day(-1)}&to=${day(-1)}`)).income.feeCollection, 0, 'Fee income is filtered by PaidAt, not bills or allocations');
const inRange = (await req(`/api/finance/expenses?categoryId=${salary.id}&from=${today}&to=${today}&pageSize=1`, { token })).data;
equal([inRange.items.length, inRange.total, inRange.page, inRange.pageSize], [1, 1, 1, 1], 'Expense category/date filters apply before pagination');
equal((await req(`/api/finance/incomes?from=${today}&to=${today}`, { token })).data.total, 1, 'Income date filters exclude prior-day income');
const updated = (await req(`/api/finance/expenses/${first.id}`, { method: 'PUT', token, body: expenseBody(70.15, salary.id, today, { voucherNo: 'FORGED', createdByUserId: b.user.id, description: 'Corrected', paidTo: 'Corrected payee' }) })).data;
equal([updated.voucherNo, updated.createdByUserId, updated.createdAt, updated.amount], [first.voucherNo, first.createdByUserId, originalExpense.createdAt, 70.15], 'Expense corrections preserve number, creator and creation timestamp');
check(updated.updatedAt >= first.updatedAt, 'Expense corrections update audit timestamp');
equal((await summary(`from=${today}&to=${today}`)).net, 33.35, 'Expense corrections recompute reports');
const updatedIncome = (await req(`/api/finance/incomes/${donation.id}`, { method: 'PUT', token, body: incomeBody(110.30, today, { source: 'Grant', description: null, incomeNo: 'FORGED', receivedByUserId: b.user.id }) })).data;
equal([updatedIncome.incomeNo, updatedIncome.receivedByUserId, updatedIncome.createdAt, updatedIncome.description], [donation.incomeNo, donation.receivedByUserId, originalIncome.createdAt, null], 'Income CRUD preserves immutable identifiers and allows clearing description');
equal((await summary(`from=${today}&to=${today}`)).net, 43.40, 'Income corrections recompute reports');
await req(`/api/finance/expenses/${second.id}`, { method: 'DELETE', token }); await req(`/api/finance/expenses/${second.id}`, { token, status: 404 });
equal((await summary(`from=${today}&to=${today}`)).expenses.total, 70.15, 'Expense deletion is allowed and affects reports');
await req(`/api/finance/incomes/${outsideIncome.id}`, { method: 'DELETE', token }); await req(`/api/finance/incomes/${outsideIncome.id}`, { token, status: 404 });
await req(`/api/finance/expense-categories/${utilities.id}`, { method: 'DELETE', token });
await req(`/api/finance/expense-categories/${salary.id}/active`, { method: 'PATCH', token, body: { isActive: false } });
await expense(expenseBody(), token, 400);
await req(`/api/finance/expenses/${first.id}`, { method: 'PUT', token, body: expenseBody(70.15) });
await req(`/api/finance/expense-categories/${salary.id}/active`, { method: 'PATCH', token, body: { isActive: true } });
const third = await expense(); equal(third.voucherNo, `${a.code}-V-0004`, 'Deleting an expense never reuses its number');
const nextIncome = await income(); equal(nextIncome.incomeNo, `${a.code}-I-0003`, 'Deleting an income never reuses its number');

const concurrentExpenses = await Promise.all(Array.from({ length: 16 }, (_, index) => expense(expenseBody(index + 1))));
const concurrentIncomes = await Promise.all(Array.from({ length: 16 }, (_, index) => income(incomeBody(index + 1, today, { source: `Grant ${index}` }))));
const numbers = (rows, field) => rows.map(x => Number(x[field].split('-').at(-1))).sort((x, y) => x - y);
equal(numbers(concurrentExpenses, 'voucherNo'), Array.from({ length: 16 }, (_, i) => i + 5), 'Concurrent vouchers commit with no gaps/duplicates');
equal(numbers(concurrentIncomes, 'incomeNo'), Array.from({ length: 16 }, (_, i) => i + 4), 'Concurrent income numbers commit with no gaps/duplicates');
const firstCounterRace = await Promise.all(Array.from({ length: 12 }, () => income(incomeBody(1.01), c.token)));
equal(numbers(firstCounterRace, 'incomeNo'), Array.from({ length: 12 }, (_, i) => i + 1), 'Concurrent first writes initialize the school counter safely');
const foreignExpense = await expense(expenseBody(1, foreignCategory.id), b.token), foreignIncome = await income(incomeBody(1), b.token);
equal([foreignExpense.voucherNo, foreignIncome.incomeNo], [`${b.code}-V-0001`, `${b.code}-I-0001`], 'Counters and prefixes are isolated per school');
for (const [path, method = 'GET', body] of [
  [`/api/finance/expenses/${foreignExpense.id}`], [`/api/finance/expenses/${foreignExpense.id}`, 'PUT', expenseBody()], [`/api/finance/expenses/${foreignExpense.id}`, 'DELETE'],
  [`/api/finance/incomes/${foreignIncome.id}`], [`/api/finance/incomes/${foreignIncome.id}`, 'PUT', incomeBody()], [`/api/finance/incomes/${foreignIncome.id}`, 'DELETE'],
  [`/api/finance/expense-categories/${foreignCategory.id}`, 'PUT', { name: 'No', isActive: true }], [`/api/finance/expense-categories/${foreignCategory.id}`, 'DELETE'], [`/api/finance/expense-categories/${foreignCategory.id}/active`, 'PATCH', { isActive: true }],
  ['/api/finance/expenses', 'POST', expenseBody(1, foreignCategory.id)], [`/api/finance/expenses/${first.id}`, 'PUT', expenseBody(1, foreignCategory.id)], [`/api/finance/expenses?categoryId=${foreignCategory.id}`]
]) await req(path, { token, method, body, status: 404 });
equal((await req('/api/finance/expenses', { token: b.token })).data.total, 1, 'Expense lists are scoped');
equal((await summary(`from=${today}&to=${today}`, b.token)).net, 0, 'Summary never leaks other schools');

// Leap-day and zero-month report fixtures use a historical period independent of today.
await expense(expenseBody(0.10, salary.id, '2024-02-28')); await expense(expenseBody(0.20, salary.id, '2024-02-29')); await income(incomeBody(1.01, '2024-02-29'));
equal((await summary('year=2024&month=2')).income, { feeCollection: 0, otherIncome: 1.01, total: 1.01 }, 'Calendar month includes leap day');
equal((await summary('year=2024&month=2')).net, 0.71, 'Leap-month net is exact to two decimals');
const profit = await annual(2024);
equal([profit.year, profit.months.length, profit.months.map(x => x.month)], [2024, 12, Array.from({ length: 12 }, (_, index) => index + 1)], 'Profit/loss returns every month January–December');
equal(profit.months[1], { month: 2, feeCollection: 0, otherIncome: 1.01, expenses: 0.30, net: 0.71 }, 'Monthly report uses the same report math');
check(profit.months.filter(x => x.month !== 2).every(x => x.feeCollection === 0 && x.otherIncome === 0 && x.expenses === 0 && x.net === 0), 'Empty months contain numeric zeros');
equal(profit.totals, { feeCollection: 0, otherIncome: 1.01, expenses: 0.30, net: 0.71 }, 'Annual totals equal the sum of all twelve rows');
const currentProfit = await annual(year);
for (const row of currentProfit.months) { const same = await summary(`year=${year}&month=${row.month}`); equal([row.feeCollection, row.otherIncome, row.expenses, row.net], [same.income.feeCollection, same.income.otherIncome, same.expenses.total, same.net], 'Every month agrees with summary'); }
equal((await annual(9999)).months.length, 12, 'Maximum year is supported');
equal((await summary('from=0001-01-01&to=9999-12-31')).from, '0001-01-01', 'Full supported date range is safe');
for (const query of ['', 'year=2024', 'month=2', 'year=0&month=2', 'year=10000&month=2', 'year=2024&month=13', 'year=2024&month=2&from=2024-01-01&to=2024-02-01', 'from=2024-03-01&to=2024-02-01', 'from=2024-01-01']) await summary(query, token, 400);
for (const y of [0, 10000, 'oops']) await annual(y, token, 400);
for (const path of ['/api/finance/expenses?page=0', '/api/finance/incomes?pageSize=101', '/api/finance/expense-categories?page=2147483647&pageSize=100', '/api/finance/expenses?from=2024-03-01&to=2024-02-01', '/api/finance/incomes?from=2024-03-01&to=2024-02-01', '/api/finance/expenses?from=2024-02-30']) await req(path, { token, status: 400 });

const examType = await post('/api/exams/types', { name: 'Session check' }, token, 201);
const exam = await post('/api/exams', { typeId: examType.id, title: 'Session fix', startDate: '2026-12-01' }, token, 201);
equal(exam.sessionName, '2026-27', 'Exam create resolves the school session');
equal((await req(`/api/exams/${exam.id}`, { token })).data.sessionName, '2026-27', 'Exam detail exposes sessionName');
equal((await req('/api/exams', { token })).data.items[0].sessionName, '2026-27', 'Exam list exposes sessionName');
await post('/api/subjects', { classId: cls.id, name: 'Math' }, token, 201);
const assigned = await post(`/api/exams/${exam.id}/subjects`, { classId: cls.id }, token);
equal((await req(`/api/exams/${assigned.items[0].id}/marks`, { token })).data.exam.sessionName, '2026-27', 'Sheet embedded exam exposes sessionName');
await post(`/api/exams/${exam.id}/status`, { status: 'ONGOING' }, token); await post(`/api/exams/${exam.id}/status`, { status: 'PUBLISHED' }, token);
equal((await req(`/api/exams/${exam.id}/report-cards?classId=${cls.id}`, { token })).data.items[0].sessionName, '2026-27', 'Report list exposes sessionName');
const report = (await req(`/api/exams/${exam.id}/report-cards/${student.id}`, { token })).data;
equal([report.sessionName, report.exam.sessionName], ['2026-27', '2026-27'], 'Full report and embedded exam expose the same sessionName');
const unmatched = await post('/api/exams', { typeId: examType.id, title: 'No matching session', startDate: '2020-01-01' }, token, 201);
equal(unmatched.sessionName, null, 'Unmatched dates do not borrow an unrelated active/foreign session');

const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url))).Jwt.Secret;
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
function roleToken(role) { const input = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ ...claims, role })).toString('base64url'); return input + '.' + createHmac('sha256', secret).update(input).digest('base64url'); }
for (const role of ['TEACHER', 'STUDENT']) {
  const jwt = roleToken(role); await req('/api/finance/expenses', { token: jwt }); await req(`/api/finance/expenses/${first.id}`, { token: jwt }); await req('/api/finance/incomes', { token: jwt }); await summary(`year=${year}&month=${month}`, jwt); await annual(year, jwt);
  await category('Denied', jwt, {}, 403); await expense(expenseBody(), jwt, 403); await income(incomeBody(), jwt, 403);
  await req(`/api/finance/expenses/${first.id}`, { method: 'DELETE', token: jwt, status: 403 }); await req(`/api/finance/incomes/${donation.id}`, { method: 'PUT', token: jwt, body: incomeBody(), status: 403 });
}
for (const role of ['SUPER_ADMIN', 'ADMIN']) await category(role, roleToken(role));
await req('/api/classes', { token: roleToken('ADMIN'), status: 403 });

const demo = await post('/api/auth/login', { schoolCode: 'DEMO', username: 'admin', password: 'admin12345' });
equal((await req('/api/finance/expense-categories', { token: demo.token })).data.items.map(x => x.name).sort(), ['Maintenance', 'Misc', 'Salaries', 'Stationery', 'Transport', 'Utilities'], 'DEMO seeds six finance categories');
const demoExpenses = (await req('/api/finance/expenses?pageSize=100', { token: demo.token })).data;
equal(demoExpenses.total, 18, 'DEMO has six expenses across three months');
equal(demoExpenses.items.filter(x => x.categoryName === 'Salaries').map(x => x.amount), [150000, 150000, 150000], 'Specified monthly salary amounts are preserved');
equal((await req('/api/finance/incomes', { token: demo.token })).data.items.map(x => [x.source, x.amount]).sort(), [['Donation', 25000], ['Hall Rent', 15000]], 'DEMO has the two specified non-fee incomes');
const demoSummary = await summary(`year=${year}&month=${month}`, demo.token);
check(demoSummary.net < 0, 'DEMO honestly shows the loss requested when exact seed amounts exceed collections');
const demoExam = (await req('/api/exams?status=PUBLISHED', { token: demo.token })).data.items[0];
equal(demoExam.sessionName, '2025-26', 'Historical DEMO exam resolves its existing active session by date');
console.log(`PASS: ${passed} Finance HTTP assertions; 0 failures.`);
