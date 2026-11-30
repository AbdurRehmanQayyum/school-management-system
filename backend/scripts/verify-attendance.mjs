import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Real HTTP integration tests. Run against a disposable, migrated, DEMO-seeded
// backend. Fixtures create isolated schools; no user accounts are modified.
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
let passed = 0;
const check = (value, message) => { assert.ok(value, message); passed++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); passed++; };
async function req(path, { method = 'GET', body, token, status = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  equal(response.status, status, `${method} ${path}: ${text.slice(0, 600)}`);
  if (status >= 400) check(response.headers.get('content-type')?.includes('application/problem+json'), 'Errors use RFC 7807');
  return text ? JSON.parse(text) : null;
}
const post = (path, body, token, status = 200) => req(path, { method: 'POST', body, token, status });
const tag = randomUUID().replaceAll('-', '').slice(0, 12);
async function school(prefix) {
  const auth = await post('/api/auth/setup', { school: { name: `Attendance ${prefix}`, code: `${prefix}_${tag}` }, campusName: 'Main', principal: { name: 'Test Admin', username: 'admin', password: 'Integration12345' }, session: { name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' } });
  const campus = (await req('/api/campuses', { token: auth.token })).items[0];
  const cls = await post('/api/classes', { campusId: campus.id, name: 'Class 1', level: 1 }, auth.token, 201);
  const section = await post('/api/sections', { classId: cls.id, name: 'A' }, auth.token, 201);
  const students = [];
  for (const [index, rollNo] of [3, 1, 2, 4, null].entries()) students.push(await post('/api/students', { campusId: campus.id, sectionId: section.id, admissionNo: `ST-${index + 1}`, name: `Student ${index + 1}`, rollNo, fatherName: 'Ahmed Khan', mobile: '03001234567' }, auth.token, 201));
  return { ...auth, campus, cls, section, students };
}
const a = await school('ATTA'), b = await school('ATTB');
const token = a.token, [s1, s2, s3, s4, s5] = a.students;
const sibling = await post('/api/sections', { classId: a.cls.id, name: 'B' }, token, 201);
const otherStudent = await post('/api/students', { campusId: a.campus.id, sectionId: sibling.id, admissionNo: 'OTHER', name: 'Other section', fatherName: 'Ahmed Khan' }, token, 201);
const entry = (student, status, note) => ({ studentId: student.id, status, ...(note === undefined ? {} : { note }) });
const command = (date, entries, extra = {}) => ({ classId: a.cls.id, sectionId: a.section.id, date, entries, ...extra });
const mark = (date, entries, status = 200, extra = {}, jwt = token) => post('/api/attendance/mark', command(date, entries, extra), jwt, status);
const sheet = (date, jwt = token, cls = a.cls, section = a.section) => req(`/api/attendance/sheet?classId=${cls.id}&sectionId=${section.id}&date=${date}`, { token: jwt });
const grid = (year = 2024, month = 2, jwt = token, cls = a.cls, section = a.section) => req(`/api/attendance/grid?classId=${cls.id}&sectionId=${section.id}&year=${year}&month=${month}`, { token: jwt });
const summary = (id, year = 2024, month = 2, jwt = token) => req(`/api/attendance/students/${id}/summary?year=${year}${month === null ? '' : `&month=${month}`}`, { token: jwt });
const low = (threshold = 75, extra = '') => req(`/api/attendance/reports/low?classId=${a.cls.id}&from=2024-02-01&to=2024-02-29&threshold=${threshold}${extra}`, { token });

const swagger = await req('/swagger/v1/swagger.json');
const attendancePaths = Object.keys(swagger.paths).filter(path => path.startsWith('/api/attendance'));
equal(attendancePaths.length, 6, 'All six Attendance operations are documented');
for (const [path, method, body] of [
  ['/api/attendance/mark', 'POST', command('2024-02-01', [entry(s1, 'PRESENT')])],
  [`/api/attendance/sheet?classId=${a.cls.id}&sectionId=${a.section.id}&date=2024-02-01`],
  [`/api/attendance/grid?classId=${a.cls.id}&sectionId=${a.section.id}&year=2024&month=2`],
  ['/api/attendance/absentees?date=2024-02-01'],
  [`/api/attendance/students/${s1.id}/summary?year=2024`],
  ['/api/attendance/reports/low?from=2024-02-01&to=2024-02-29']
]) await req(path, { method, body, status: 401 });

const initial = await sheet('2024-02-01');
equal(initial.students.map(x => x.studentId), [s2.id, s3.id, s1.id, s4.id, s5.id], 'Roster is ordered by roll number, null rolls last');
check(initial.students.every(x => !x.isMarked && x.status === null && x.note === null), 'Unmarked is null, never implicitly absent');
const first = [entry(s1, 'PRESENT', 'First mark'), entry(s2, 'PRESENT'), entry(s3, 'ABSENT', 'Call guardian'), entry(s4, 'PRESENT')];
equal(await mark('2024-02-01', first), { saved: 4, updated: 0 }, 'First bulk mark inserts all entries');
equal(await mark('2024-02-01', first), { saved: 0, updated: 4 }, 'Re-mark updates without creating rows');
equal(await mark('2024-02-01', [entry(s1, 'LATE', 'Updated note')]), { saved: 0, updated: 1 }, 'A subset can be re-marked');
equal((await sheet('2024-02-01')).students.find(x => x.studentId === s1.id).note, 'Updated note', 'Re-mark updates note');
await mark('2024-02-01', [entry(s1, 'PRESENT')]);
equal((await sheet('2024-02-01')).students.find(x => x.studentId === s1.id).note, null, 'Omitting the note clears a previous note');
await mark('2024-02-02', [entry(s1, 'LATE'), entry(s2, 'LATE'), entry(s3, 'LEAVE'), entry(s4, 'PRESENT')]);
await mark('2024-02-03', [entry(s1, 'LEAVE'), entry(s2, 'LEAVE'), entry(s3, 'ABSENT'), entry(s4, 'PRESENT')]);
await mark('2024-02-04', [entry(s1, 'PRESENT'), entry(s2, 'ABSENT'), entry(s3, 'LEAVE'), entry(s4, 'PRESENT')]);
const february = await grid();
equal(february.days.length, 29, 'Leap February has 29 days');
equal(february.days.filter(x => x.isMarked).map(x => x.day), [1, 2, 3, 4], 'Only dates with persisted marks are marked');
const studentGrid = february.students.find(x => x.studentId === s1.id);
equal([studentGrid.totals.present, studentGrid.totals.absent, studentGrid.totals.leave, studentGrid.totals.late, studentGrid.totals.markedDays, studentGrid.percentage], [2, 0, 1, 1, 4, 75], 'LATE counts as present and LEAVE does not');
equal(studentGrid.statuses['2'], 'LATE', 'Statuses are keyed by calendar day');
equal(studentGrid.statuses['29'], null, 'Every unmarked calendar day is explicitly null');
equal(february.students.find(x => x.studentId === s2.id).percentage, 50, 'Mixed status percentage is correct');
equal(february.students.find(x => x.studentId === s3.id).percentage, 0, 'Only ABSENT and LEAVE gives zero percent');
equal(february.students.find(x => x.studentId === s5.id).totals.markedDays, 0, 'Unmarked students have zero marked days');
equal(february.students.find(x => x.studentId === s5.id).percentage, 0, 'Zero-denominator percentage is defined as zero');
equal((await summary(s1.id)).percentage, 75, 'Summary matches grid math');
await mark('2024-03-01', [entry(s1, 'PRESENT')]);
await mark('2023-12-31', [entry(s1, 'ABSENT')]);
const yearly = await summary(s1.id, 2024, null);
equal([yearly.month, yearly.totals.markedDays, yearly.percentage], [null, 5, 80], 'Whole-year summary combines months and excludes other years');
equal((await summary(s1.id, 2024, 1)).totals.markedDays, 0, 'Unmarked month summary is empty');
equal((await grid(2023, 2)).days.length, 28, 'Non-leap February has 28 days');
equal((await grid(9999, 12)).days.length, 31, 'Maximum supported year does not overflow period calculations');
equal((await grid(1, 1)).days.length, 31, 'Minimum supported year is accepted');

const absentees = await req(`/api/attendance/absentees?date=2024-02-01&classId=${a.cls.id}`, { token });
equal(absentees.items.map(x => x.student.studentId), [s3.id], 'Absentees contain ABSENT only');
equal(absentees.items[0].note, 'Call guardian', 'Absentee notes are returned');
equal((await req(`/api/attendance/absentees?date=2024-02-02&classId=${a.cls.id}`, { token })).total, 0, 'LEAVE and LATE are never absentees');
equal((await req(`/api/attendance/absentees?date=2024-02-01&classId=${a.cls.id}&pageSize=1&page=2`, { token })).items, [], 'Absentee paging keeps an empty later page');
const lows = await low();
equal(lows.items.map(x => x.student.studentId), [s3.id, s2.id], 'Report is ordered by percentage and excludes unmarked students');
equal(lows.items.map(x => x.percentage), [0, 50], 'Exactly 75 percent is excluded from the default threshold');
equal(lows.items[1].student.phone, '03001234567', 'Guardian phone is returned');
equal(lows.items[1].student.fatherName, 'Ahmed Khan', 'Guardian name is returned');
equal((await low(50)).items.map(x => x.student.studentId), [s3.id], 'Exactly-at-threshold is excluded');
equal((await low(0)).total, 0, 'Zero threshold has no negative percentages');
equal((await low(100)).total, 3, 'Exactly 100 percent is excluded');
const lowPage = await low(75, '&page=2&pageSize=1');
equal([lowPage.total, lowPage.page, lowPage.pageSize, lowPage.items[0].student.studentId], [2, 2, 1, s2.id], 'Low report uses the shared paging contract');
await mark('2024-02-10', [entry(s5, 'PRESENT')]);
await mark('2024-02-11', [entry(s5, 'LEAVE')]);
await mark('2024-02-12', [entry(s5, 'ABSENT')]);
equal((await summary(s5.id)).percentage, 33.3, 'Percentage rounds to one decimal');
check(!(await low(33.3)).items.some(x => x.student.studentId === s5.id), 'Threshold compares the defined rounded percentage');
check((await low(33.4)).items.some(x => x.student.studentId === s5.id), 'Percentage just below threshold is included');
for (let day = 1; day <= 16; day++) await mark(`2024-05-${String(day).padStart(2, '0')}`, [entry(s5, day <= 5 ? 'PRESENT' : 'LEAVE')]);
equal((await summary(s5.id, 2024, 5)).percentage, 31.3, 'Midpoint rounding is away from zero');
equal((await req(`/api/attendance/reports/low?classId=${a.cls.id}&from=2024-05-01&to=2024-05-31&threshold=31.3`, { token })).total, 0, 'Database report rounding matches summary at midpoint');

const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
await mark(tomorrow, [entry(s1, 'PRESENT')], 400);
await mark('2024-04-02', [], 400);
await mark('2024-04-02', null, 400);
await mark('2024-04-02', [null], 400);
await mark('2024-04-02', [entry(s1, 'PRESENT'), entry(s1, 'ABSENT')], 400);
await mark('2024-04-02', [entry(s1, 'HOLIDAY')], 400);
await mark('2024-04-02', [entry(s1, 0)], 400);
await mark('2024-04-02', [{ studentId: s1.id }], 400);
await mark('2024-04-02', [entry(s1, 'PRESENT', 'x'.repeat(201))], 400);
await mark(null, [entry(s1, 'PRESENT')], 400);
await mark('2024-04-02', [entry(s1, 'PRESENT'), entry(otherStudent, 'ABSENT')], 400);
await mark('2024-04-02', [entry(s1, 'PRESENT'), entry(b.students[0], 'ABSENT')], 404);
check((await sheet('2024-04-02')).students.every(x => !x.isMarked), 'Invalid mixed batches roll back the entire operation');
await mark('2024-04-02', [entry(s1, 'PRESENT')], 404, { classId: b.cls.id, sectionId: b.section.id });
await mark('2024-04-02', [entry(s1, 'PRESENT')], 404, { sectionId: b.section.id });
await mark('2024-04-02', [entry(s1, 'PRESENT')], 400, { sectionId: sibling.id });
for (const path of [
  `/api/attendance/sheet?classId=${b.cls.id}&sectionId=${b.section.id}&date=2024-02-01`,
  `/api/attendance/grid?classId=${b.cls.id}&sectionId=${b.section.id}&year=2024&month=2`,
  `/api/attendance/students/${b.students[0].id}/summary?year=2024`,
  `/api/attendance/absentees?date=2024-02-01&classId=${b.cls.id}`,
  `/api/attendance/reports/low?classId=${b.cls.id}&from=2024-02-01&to=2024-02-29`
]) await req(path, { token, status: 404 });
for (const path of [
  `/api/attendance/sheet?classId=${a.cls.id}&sectionId=${a.section.id}`,
  `/api/attendance/grid?classId=${a.cls.id}&sectionId=${a.section.id}&year=0&month=2`,
  `/api/attendance/grid?classId=${a.cls.id}&sectionId=${a.section.id}&year=2024&month=13`,
  `/api/attendance/students/${s1.id}/summary?year=2024&month=0`,
  '/api/attendance/absentees', '/api/attendance/absentees?date=invalid',
  '/api/attendance/absentees?date=2024-02-01&pageSize=101',
  '/api/attendance/reports/low?from=2024-03-01&to=2024-02-01',
  '/api/attendance/reports/low?from=2024-02-01',
  '/api/attendance/reports/low?from=2024-02-01&to=2024-02-29&threshold=101',
  '/api/attendance/reports/low?from=2024-02-01&to=2024-02-29&threshold=-1',
  '/api/attendance/reports/low?from=2024-02-01&to=2024-02-29&page=0',
  '/api/attendance/reports/low?from=2024-02-01&to=2024-02-29&page=2147483647&pageSize=100'
]) await req(path, { token, status: 400 });

const raced = await Promise.all(Array.from({ length: 8 }, (_, index) => mark('2024-04-01', (index % 2 ? [...first].reverse() : first))));
equal(raced.reduce((sum, x) => sum + x.saved, 0), 4, 'Concurrent writers insert each student once');
equal(raced.reduce((sum, x) => sum + x.updated, 0), 28, 'Concurrent re-marks update existing rows');
const april = await grid(2024, 4);
equal(april.students.reduce((sum, x) => sum + x.totals.markedDays, 0), 4, 'Concurrent marking never duplicates a student-day');
equal(april.days.filter(x => x.isMarked).length, 1, 'Concurrent writes mark a single date');

// Promotion must not rewrite either snapshot FK. Historical rows remain
// readable and editable in the original group; new-group writes cannot move them.
const oldClass = await post('/api/classes', { campusId: a.campus.id, name: 'Historical class', level: 3 }, token, 201);
const oldSection = await post('/api/sections', { classId: oldClass.id, name: 'Old A' }, token, 201);
const promoted = await post('/api/students', { campusId: a.campus.id, sectionId: oldSection.id, admissionNo: 'PROMOTE', rollNo: 1, name: 'Promoted student', fatherName: 'Guardian', mobile: '03009999999' }, token, 201);
await mark('2024-06-01', [entry(promoted, 'ABSENT', 'Historical absence')], 200, { classId: oldClass.id, sectionId: oldSection.id });
await req(`/api/students/${promoted.id}`, { method: 'PATCH', body: { sectionId: a.section.id, rollNo: 99 }, token });
equal((await grid(2024, 6, token, oldClass, oldSection)).students[0].statuses['1'], 'ABSENT', 'Original group retains the historical row after promotion');
equal((await grid(2024, 6)).students.find(x => x.studentId === promoted.id).statuses['1'], null, 'Promotion does not move old attendance into the new group');
equal(await mark('2024-06-01', [entry(promoted, 'ABSENT', 'Edited after promotion')], 200, { classId: oldClass.id, sectionId: oldSection.id }), { saved: 0, updated: 1 }, 'Historical snapshot membership permits re-marking');
await mark('2024-06-01', [entry(promoted, 'PRESENT')], 400);
equal((await req(`/api/attendance/absentees?classId=${oldClass.id}&date=2024-06-01`, { token })).items[0].student.classId, oldClass.id, 'Absentees filter by stored class snapshot');
const historyLow = await req(`/api/attendance/reports/low?classId=${oldClass.id}&from=2024-06-01&to=2024-06-30`, { token });
equal([historyLow.items[0].student.classId, historyLow.items[0].student.sectionId, historyLow.items[0].student.phone], [oldClass.id, oldSection.id, '03009999999'], 'Low report returns historical group and guardian contact');
equal((await sheet('2024-06-01', token, oldClass, oldSection)).students[0].isMarked, true, 'Historical day sheet retains promoted students');
await req(`/api/sections/${oldSection.id}`, { method: 'DELETE', token, status: 409 });
await req(`/api/classes/${oldClass.id}`, { method: 'DELETE', token, status: 409 });
await req(`/api/students/${promoted.id}`, { method: 'PATCH', body: { status: 'LEFT' }, token });
equal((await summary(promoted.id, 2024, 6)).totals.markedDays, 1, 'Marking a student left preserves their history');

const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url))).Jwt.Secret;
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
function roleToken(role) { const input = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ ...claims, role })).toString('base64url'); return input + '.' + createHmac('sha256', secret).update(input).digest('base64url'); }
for (const role of ['TEACHER', 'STUDENT']) {
  const jwt = roleToken(role);
  await sheet('2024-02-01', jwt);
  await grid(2024, 2, jwt);
  await summary(s1.id, 2024, 2, jwt);
  await req('/api/attendance/absentees?date=2024-02-01', { token: jwt });
  await req('/api/attendance/reports/low?from=2024-02-01&to=2024-02-29', { token: jwt });
  await mark('2024-02-01', [entry(s1, 'PRESENT')], 403, {}, jwt);
}
for (const role of ['ADMIN', 'SUPER_ADMIN']) equal(await mark('2024-02-01', [entry(s1, 'PRESENT')], 200, {}, roleToken(role)), { saved: 0, updated: 1 }, `${role} can mark attendance`);
await req('/api/classes', { token: roleToken('ADMIN'), status: 403 });
const beforeOther = await grid(2024, 2, b.token, b.cls, b.section);
check(beforeOther.students.every(x => x.totals.markedDays === 0), 'School A attendance never leaks into school B');
equal((await req('/api/attendance/absentees?date=2024-02-01', { token: b.token })).total, 0, 'Unfiltered absentees remain tenant-scoped');
equal((await req('/api/attendance/reports/low?from=2024-02-01&to=2024-02-29', { token: b.token })).total, 0, 'Unfiltered low report remains tenant-scoped');

// Seeder smoke: every DEMO class-section, every weekday through UTC today.
const demo = await post('/api/auth/login', { schoolCode: 'DEMO', username: 'admin', password: 'admin12345' });
const today = new Date().toISOString().slice(0, 10), year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
const weekdays = [];
for (let day = 1; day <= Number(today.slice(8)); day++) { const date = new Date(Date.UTC(year, month - 1, day)); if (![0, 6].includes(date.getUTCDay())) weekdays.push(day); }
const demoClasses = (await req('/api/classes?pageSize=100', { token: demo.token })).items;
let totalMarks = 0, attended = 0, groups = 0;
for (const cls of demoClasses) {
  const sections = (await req(`/api/sections?classId=${cls.id}&pageSize=100`, { token: demo.token })).items;
  for (const section of sections) {
    const result = await grid(year, month, demo.token, cls, section); groups++;
    equal(result.days.filter(x => x.isMarked).map(x => x.day), weekdays, 'Demo marks each weekday and no weekend or future date');
    equal(result.students.length, 3, 'Each demo section retains its three students');
    for (const student of result.students) { equal(student.totals.markedDays, weekdays.length, 'Every demo student has all expected marks'); totalMarks += student.totals.markedDays; attended += student.totals.present + student.totals.late; }
  }
}
equal(groups, 10, 'Seeder covers every demo class-section');
equal(totalMarks, 30 * weekdays.length, 'Seeder writes one student-day per weekday');
if (totalMarks) {
  equal(Math.round(1000 * attended / totalMarks) / 10, 93.3, 'Demo overall attendance is approximately 93 percent');
  const demoLow = await req(`/api/attendance/reports/low?from=${today.slice(0, 7)}-01&to=${today}`, { token: demo.token });
  equal(demoLow.total, 2, 'Default low-attendance report has real demo follow-up cases');
}
console.log(`PASS: ${passed} Attendance HTTP assertions; 0 failures.`);
