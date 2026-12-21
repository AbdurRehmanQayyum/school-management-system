import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Real HTTP/Identity/PostgreSQL tests. Run only on a migrated, DEMO-seeded disposable DB.
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
let passed = 0;
const check = (value, message) => { assert.ok(value, message); passed++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); passed++; };
async function req(path, { method = 'GET', token, body, status = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  equal(response.status, status, `${method} ${path}: ${text.slice(0, 700)}`);
  if (status >= 400) check(response.headers.get('content-type')?.includes('application/problem+json'), 'Error uses RFC 7807');
  return { data: text ? JSON.parse(text) : null, response };
}
const get = (path, token, status = 200) => req(path, { token, status }).then(x => x.data);
const post = (path, body, token, status = 200) => req(path, { method: 'POST', body, token, status }).then(x => x.data);
const put = (path, body, token, status = 200) => req(path, { method: 'PUT', body, token, status }).then(x => x.data);
const del = (path, token, status = 200) => req(path, { method: 'DELETE', token, status }).then(x => x.data);
const tag = randomUUID().replaceAll('-', '').slice(0, 12);
const today = new Date().toISOString().slice(0, 10), now = new Date(`${today}T00:00:00Z`);
const year = now.getUTCFullYear(), month = now.getUTCMonth() + 1;
const day = offset => new Date(now.getTime() + offset * 86400000).toISOString().slice(0, 10);
const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url))).Jwt.Secret;
function signed(token, changes) {
  const parts = token.split('.');
  const claims = { ...JSON.parse(Buffer.from(parts[1], 'base64url')), ...changes };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const data = `${parts[0]}.${payload}`;
  return data + '.' + createHmac('sha256', secret).update(data).digest('base64url');
}
async function school(prefix) {
  const code = `${prefix}_${tag}`.toUpperCase();
  return { ...await post('/api/auth/setup', { school: { name: 'Portal ' + prefix, code }, campusName: 'Main', principal: { name: 'Principal', username: 'admin', password: 'Integration12345' }, session: { name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' } }), code };
}
const a = await school('HWA'), b = await school('HWB');
const admin = signed(a.token, { role: 'ADMIN' }), superAdmin = signed(a.token, { role: 'SUPER_ADMIN' }), foreignAdmin = signed(b.token, { role: 'ADMIN' });
const campus = (await get('/api/campuses', a.token)).items[0];
async function group(name, token = a.token) {
  const cp = token === a.token ? campus : (await get('/api/campuses', token)).items[0];
  const cls = await post('/api/classes', { campusId: cp.id, name, level: 1 }, token, 201);
  const section = await post('/api/sections', { classId: cls.id, name: 'A' }, token, 201);
  const subject = await post('/api/subjects', { classId: cls.id, name: 'English' }, token, 201);
  const otherSubject = await post('/api/subjects', { classId: cls.id, name: 'Math' }, token, 201);
  const student = await post('/api/students', { campusId: cp.id, sectionId: section.id, admissionNo: name, name: name + ' Child', fatherName: 'Guardian', rollNo: 1 }, token, 201);
  return { cls, section, subject, otherSubject, student };
}
const ga = await group('ChildA'), gb = await group('ChildB'), gf = await group('Foreign', b.token), ge = await group('Empty');
const sectionOther = await post('/api/sections', { classId: ga.cls.id, name: 'B' }, a.token, 201);
const createBody = (studentId = ga.student.id, username = 'guardian', extra = {}) => ({ studentId, username, displayName: 'Father of A', initialPassword: 'parent123', ...extra });
const parentA = await post('/api/parents', createBody(), admin, 201);
const motherA = await post('/api/parents', createBody(ga.student.id, 'mother', { displayName: 'Mother of A' }), superAdmin, 201);
const parentB = await post('/api/parents', createBody(gb.student.id, 'guardianB'), admin, 201);
const emptyParent = await post('/api/parents', createBody(ge.student.id, 'empty'), admin, 201);
const parentForeign = await post('/api/parents', createBody(gf.student.id, 'guardian'), foreignAdmin, 201);
equal(parentA.temporaryPassword, 'parent123', 'Create returns provided initial password once');
equal([parentA.parent.studentId, parentA.parent.studentName, parentA.parent.displayName, parentA.parent.mustChangePassword], [ga.student.id, ga.student.name, 'Father of A', true], 'Parent creation links child and sets display name and default password-change flag');
equal((await get(`/api/parents?studentId=${ga.student.id}`, admin)).items.map(x => x.username), ['guardian', 'mother'], 'Two parents share one student without a unique-index failure');
const login = (username, password = 'parent123', code = a.code, status = 200) => post('/api/auth/login', { schoolCode: code, username, password }, undefined, status);
const pa = await login('guardian'), ma = await login('mother'), pb = await login('guardianB'), pe = await login('empty'), pf = await login('guardian', 'parent123', b.code);
equal([pa.user.role, ma.user.role, pf.user.role], ['PARENT', 'PARENT', 'PARENT'], 'Parents use existing login and get PARENT role');
equal(JSON.parse(Buffer.from(pa.token.split('.')[1], 'base64url')).role, 'PARENT', 'Actual JWT role is PARENT');
equal((await get('/api/auth/me', pa.token)).role, 'PARENT', 'Existing auth/me supports PARENT');
check((await get('/api/parents', admin)).items.find(x => x.id === pa.user.id).lastLoginAt, 'Login records LastLoginAt');
const listed = await req('/api/parents', { token: admin });
check(listed.response.headers.get('cache-control')?.includes('no-store'), 'Account responses are not cached');
check(!JSON.stringify(listed.data).includes('parent123') && !JSON.stringify(listed.data).includes('temporaryPassword') && !JSON.stringify(listed.data).includes('passwordHash'), 'List never exposes passwords or hashes');
await post('/api/parents', createBody(ga.student.id, ' GUARDIAN '), admin, 400);
await post('/api/parents', createBody(ga.student.id, 'admin'), admin, 400);
await post('/api/parents', createBody(gf.student.id, 'foreign'), admin, 404);
await post('/api/parents', createBody(ga.student.id, 'weak', { initialPassword: 'short' }), admin, 400);
await post('/api/parents', createBody(ga.student.id, 'bad space'), admin, 400);
for (const extra of [{ displayName: '' }, { displayName: 'x'.repeat(201) }, { username: '' }, { username: 'x'.repeat(257) }, { studentId: '' }, { initialPassword: '' }]) await post('/api/parents', createBody(ga.student.id, 'invalid', extra), admin, 400);
await get(`/api/parents?studentId=${gf.student.id}`, admin, 404);
equal((await get('/api/parents?pageSize=1&page=2', admin)).items.length, 1, 'Parent paging works');
for (const path of ['/api/parents', '/api/parents/none/reset-password', '/api/parents/none/activate', '/api/parents/none/deactivate']) {
  for (const token of [a.token, signed(a.token, { role: 'TEACHER' }), signed(a.token, { role: 'STUDENT' }), pa.token]) {
    if (path === '/api/parents') { await get(path, token, 403); await post(path, createBody(), token, 403); }
    else await post(path, undefined, token, 403);
  }
}
for (const action of ['reset-password', 'activate', 'deactivate']) await post(`/api/parents/${parentForeign.parent.id}/${action}`, undefined, admin, 404);
const portalPaths = ['/api/portal/overview', '/api/portal/bills', '/api/portal/bills/missing', `/api/portal/attendance?year=${year}&month=${month}`, '/api/portal/report-cards', '/api/portal/report-cards/missing', '/api/portal/homework', '/api/portal/announcements'];
for (const path of portalPaths) {
  await get(path, undefined, 401);
  for (const token of [a.token, admin, superAdmin, signed(a.token, { role: 'TEACHER' }), signed(a.token, { role: 'STUDENT' })]) await get(path, token, 403);
}
for (const path of ['/api/homework', '/api/announcements', '/api/parents', '/api/students', '/api/classes', '/api/campuses', '/api/sections', '/api/subjects', '/api/settings', '/api/sessions', '/api/fees/bills', '/api/fees/payments', '/api/attendance/absentees', '/api/exams', '/api/exams/grades', `/api/finance/reports/summary?year=${year}&month=${month}`]) await get(path, pa.token, 403);
for (const path of ['/api/homework', '/api/announcements', '/api/students', '/api/fees/payments']) await post(path, {}, pa.token, 403);
await get('/api/homework', signed(pa.token, { role: ['PARENT', 'ADMIN'] }), 403);
for (const path of ['/api/homework', '/api/announcements', '/api/parents']) await get(path, undefined, 401);
await get('/api/homework', signed(a.token, { role: 'STUDENT' }), 403);
await get('/api/announcements', signed(a.token, { role: 'STUDENT' }), 403);
const hwBody = (g = ga, extra = {}) => ({ classId: g.cls.id, sectionId: g.section.id, subjectId: g.subject.id, title: 'Practice', description: 'Read pages 1-5', assignedDate: today, dueDate: day(2), ...extra });
const hwA = await post('/api/homework', hwBody(ga, { title: 'A due later', createdByUserId: b.user.id, schoolId: b.user.schoolId }), a.token, 201);
const hwAEarly = await post('/api/homework', hwBody(ga, { title: 'A overdue', assignedDate: day(-4), dueDate: day(-1), subjectId: ga.otherSubject.id }), admin, 201);
const hwB = await post('/api/homework', hwBody(gb, { title: 'B homework' }), a.token, 201);
const hwOtherSection = await post('/api/homework', hwBody(ga, { title: 'Other section', sectionId: sectionOther.id }), a.token, 201);
const hwForeign = await post('/api/homework', hwBody(gf), b.token, 201);
equal(hwA.createdByUserId, a.user.id, 'Homework creator is JWT subject, not body');
for (const extra of [{ dueDate: day(-1) }, { assignedDate: null }, { dueDate: null }, { title: '' }, { title: 'x'.repeat(201) }, { description: '' }, { description: 'x'.repeat(2001) }, { assignedDate: '2026-02-30' }]) await post('/api/homework', hwBody(ga, extra), a.token, 400);
await post('/api/homework', hwBody(ga, { sectionId: gb.section.id }), a.token, 400);
await post('/api/homework', hwBody(ga, { subjectId: gb.subject.id }), a.token, 400);
for (const extra of [{ classId: gf.cls.id }, { sectionId: gf.section.id }, { subjectId: gf.subject.id }]) await post('/api/homework', hwBody(ga, extra), a.token, 404);
const sameDay = await post('/api/homework', hwBody(ga, { title: 'Same date', dueDate: today }), signed(a.token, { role: 'TEACHER' }), 201);
await del(`/api/homework/${sameDay.id}`, a.token);
const persistedHomework = (await get('/api/homework', a.token)).items.find(x => x.id === hwA.id);
const updated = await put(`/api/homework/${hwA.id}`, hwBody(ga, { title: 'Corrected', createdByUserId: b.user.id }), a.token);
equal([updated.createdAt, updated.createdByUserId, updated.title], [persistedHomework.createdAt, a.user.id, 'Corrected'], 'Homework edit preserves original creator and CreatedAt');
await put(`/api/homework/${hwA.id}`, hwBody(ga, { dueDate: day(-1) }), a.token, 400);
for (const [key, value, expected] of [['classId', ga.cls.id, 3], ['sectionId', ga.section.id, 2], ['subjectId', ga.otherSubject.id, 1], ['from', today, 3], ['to', day(-1), 1]]) equal((await get(`/api/homework?${key}=${value}`, a.token)).total, expected, 'Homework ' + key + ' filter');
equal((await get('/api/homework?pageSize=1&page=2', a.token)).items.length, 1, 'Homework paging');
for (const path of [`/api/homework?classId=${gf.cls.id}`, `/api/homework?sectionId=${gf.section.id}`, `/api/homework?subjectId=${gf.subject.id}`]) await get(path, a.token, 404);
await put(`/api/homework/${hwForeign.id}`, hwBody(), a.token, 404);
await del(`/api/homework/${hwForeign.id}`, a.token, 404);
await del('/api/homework/missing', a.token, 404);
await put('/api/homework/missing', hwBody(), a.token, 404);
const ann = (title, classId = null, token = a.token, status = 201) => post('/api/announcements', { title, body: 'Notice body', classId }, token, status);
const schoolNotice = await ann('School wide'), ownNotice = await ann('Own class', ga.cls.id), otherNotice = await ann('Other class', gb.cls.id), foreignNotice = await ann('Foreign', gf.cls.id, b.token);
await ann('Foreign reference', gf.cls.id, a.token, 404);
for (const body of [{ title: '', body: 'Valid' }, { title: 'x'.repeat(201), body: 'Valid' }, { title: 'Valid', body: '' }, { title: 'Valid', body: 'x'.repeat(4001) }, { title: 'Valid', body: 'Valid', classId: '' }]) await post('/api/announcements', body, a.token, 400);
const persistedNotice = (await get('/api/announcements', a.token)).items.find(x => x.id === schoolNotice.id);
const corrected = await put(`/api/announcements/${schoolNotice.id}`, { title: 'Corrected notice', body: 'New body', classId: null, publishedAt: '2000-01-01T00:00:00Z', createdByUserId: b.user.id }, a.token);
equal([corrected.createdAt, corrected.createdByUserId, corrected.publishedAt], [persistedNotice.createdAt, a.user.id, persistedNotice.publishedAt], 'Announcement edit preserves publication and creation audit');
equal((await get(`/api/announcements?classId=${ga.cls.id}`, a.token)).items.map(x => x.id), [ownNotice.id], 'Staff class filter is exact');
equal((await get('/api/announcements?pageSize=1', a.token)).total, 3, 'Announcements paged school scope');
await get(`/api/announcements?classId=${gf.cls.id}`, a.token, 404);
await put(`/api/announcements/${foreignNotice.id}`, { title: 'No', body: 'No' }, a.token, 404);
await del(`/api/announcements/${foreignNotice.id}`, a.token, 404);
await del('/api/announcements/missing', a.token, 404);
const scratch = await ann('Delete me');
await del(`/api/announcements/${scratch.id}`, a.token);
await del(`/api/announcements/${scratch.id}`, a.token, 404);

// Give A and B different actual W2/W3/W4 data within the SAME school.
const head = await post('/api/fees/heads', { name: 'Tuition', code: 'TUITION', frequency: 'MONTHLY', amount: 400.50 }, a.token, 201);
for (const g of [ga, gb]) await put(`/api/fees/plans/${g.student.id}`, { items: [{ feeHeadId: head.id }] }, a.token);
await post('/api/fees/bills/generate', { mode: 'MONTHLY', year, month }, a.token);
const bills = (await get('/api/fees/bills', a.token)).items, billA = bills.find(x => x.student.id === ga.student.id), billB = bills.find(x => x.student.id === gb.student.id);
for (const [g, bill, amount] of [[ga, billA, 100.25], [gb, billB, 20]]) await post('/api/fees/payments', { studentId: g.student.id, amount, method: 'CASH', allocations: [{ billId: bill.id, amount }] }, a.token, 201);
for (const [offset, status] of [[0, 'PRESENT'], [-1, 'LATE'], [-2, 'LEAVE'], [-3, 'ABSENT']]) await post('/api/attendance/mark', { classId: ga.cls.id, sectionId: ga.section.id, date: day(offset), entries: [{ studentId: ga.student.id, status }] }, a.token);
await post('/api/attendance/mark', { classId: gb.cls.id, sectionId: gb.section.id, date: today, entries: [{ studentId: gb.student.id, status: 'ABSENT' }] }, a.token);
const type = await post('/api/exams/types', { name: 'Portal exam' }, a.token, 201);
async function examFor(g, title, publish = true) {
  const exam = await post('/api/exams', { typeId: type.id, title, startDate: today }, a.token, 201);
  const subjects = await post(`/api/exams/${exam.id}/subjects`, { classId: g.cls.id }, a.token);
  if (publish) {
    await post(`/api/exams/${exam.id}/status`, { status: 'ONGOING' }, a.token);
    for (const subject of subjects.items) await post(`/api/exams/${subject.id}/marks`, { examSubjectId: subject.id, entries: [{ studentId: g.student.id, marks: g === ga ? 80 : 20 }] }, a.token);
    await post(`/api/exams/${exam.id}/status`, { status: 'PUBLISHED' }, a.token);
  }
  return exam;
}
const examA = await examFor(ga, 'A published'), examB = await examFor(gb, 'B published'), draft = await examFor(ga, 'A draft', false);
const foreignType = await post('/api/exams/types', { name: 'Foreign' }, b.token, 201);
const foreignExam = await post('/api/exams', { typeId: foreignType.id, title: 'Foreign', startDate: today }, b.token, 201);
const overview = await get(`/api/portal/overview?studentId=${gb.student.id}`, pa.token);
equal([overview.student.studentId, overview.attendancePercentage, overview.outstandingFees, overview.latestReportCard.examId, overview.latestReportCard.percentage], [ga.student.id, 50, 300.25, examA.id, 80], 'Overview ignores forged child and returns A real numbers');
equal([overview.latestReportCard.position, overview.latestReportCard.classSize], [1, 1], 'Overview uses W4 full-class rankings');
const overviewB = await get('/api/portal/overview', pb.token);
equal([overviewB.student.studentId, overviewB.attendancePercentage, overviewB.outstandingFees, overviewB.latestReportCard.examId, overviewB.latestReportCard.percentage], [gb.student.id, 0, 380.5, examB.id, 20], 'Same-school B has distinct actual results');
const empty = await get('/api/portal/overview', pe.token);
equal([empty.attendancePercentage, empty.outstandingFees, empty.latestReportCard], [0, 0, null], 'Empty child has safe zero totals and null latest card');
const portalBill = await get(`/api/portal/bills?studentId=${gb.student.id}&classId=${gb.cls.id}&pageSize=1`, pa.token);
equal([portalBill.total, portalBill.items.map(x => x.student.id)], [1, [ga.student.id]], 'Bill list cannot override linked child with extra query parameters');
equal(await get(`/api/portal/bills/${billA.id}`, pa.token), await get(`/api/fees/bills/${billA.id}`, a.token), 'Portal bill detail uses exact W2 shape');
await get(`/api/portal/bills/${billB.id}`, pa.token, 404);
await get(`/api/portal/bills/${billA.id}`, pb.token, 404);
equal((await get(`/api/portal/bills?status=UNPAID`, pa.token)).total, 0, 'Portal bill status filter');
equal(await get(`/api/portal/attendance?year=${year}&month=${month}&studentId=${gb.student.id}`, pa.token), await get(`/api/attendance/students/${ga.student.id}/summary?year=${year}&month=${month}`, a.token), 'Attendance ignores other child and exactly matches W3');
const cards = await get(`/api/portal/report-cards?studentId=${gb.student.id}&classId=${gb.cls.id}`, pa.token);
equal([cards.total, cards.items.map(x => [x.student.studentId, x.exam.id])], [1, [[ga.student.id, examA.id]]], 'Report list excludes B and draft, ignores child/class overrides');
equal(await get(`/api/portal/report-cards/${examA.id}?studentId=${gb.student.id}`, pa.token), await get(`/api/exams/${examA.id}/report-cards/${ga.student.id}`, a.token), 'Full card matches W4 with sessionName');
for (const id of [examB.id, draft.id, foreignExam.id, 'missing']) await get(`/api/portal/report-cards/${id}`, pa.token, 404);
const ownHomework = await get(`/api/portal/homework?studentId=${gb.student.id}&classId=${gb.cls.id}&sectionId=${gb.section.id}`, pa.token);
equal(ownHomework.items.map(x => x.id), [hwAEarly.id, hwA.id], 'Homework is CURRENT child class-section, ordered due date; no same-school B or other section');
equal((await get(`/api/portal/homework?from=${today}&to=${today}`, pa.token)).items.map(x => x.id), [hwA.id], 'Portal homework range applies to assigned date inclusively');
equal((await get('/api/portal/homework', pb.token)).items.map(x => x.id), [hwB.id], 'B sees only B class-section homework');
equal((await get('/api/portal/homework?pageSize=1&page=2', pa.token)).items.map(x => x.id), [hwA.id], 'Portal homework paging preserves due-date order');
equal((await get('/api/portal/homework', ma.token)).items.map(x => x.id), ownHomework.items.map(x => x.id), 'Both parents of A resolve the same homework without reverse Single lookup');
const ownNotices = await get(`/api/portal/announcements?classId=${gb.cls.id}&studentId=${gb.student.id}`, pa.token);
equal(new Set(ownNotices.items.map(x => x.id)), new Set([schoolNotice.id, ownNotice.id]), 'Parent sees only school-wide and own-class announcements');
check(ownNotices.items.every((x, i, rows) => i === 0 || x.publishedAt <= rows[i - 1].publishedAt), 'Notices are newest first');
equal(new Set((await get('/api/portal/announcements', pb.token)).items.map(x => x.id)), new Set([schoolNotice.id, otherNotice.id]), 'B announcements have separate class scope');
equal((await get('/api/portal/announcements?pageSize=1&page=2', pa.token)).items.length, 1, 'Portal notice paging');
await get('/api/portal/overview', signed(pa.token, { schoolId: b.user.schoolId }), 403);
await get('/api/portal/overview', signed(a.token, { role: 'PARENT' }), 403);
for (const path of ['/api/homework?page=0', '/api/homework?pageSize=101', '/api/homework?from=2026-12-10&to=2026-12-01', '/api/announcements?pageSize=0', '/api/parents?page=0', '/api/parents?page=2147483647&pageSize=100']) await get(path, admin, 400);
for (const path of ['/api/portal/bills?page=0', '/api/portal/bills?month=13', '/api/portal/attendance?year=2026&month=13', '/api/portal/attendance?year=0&month=1', '/api/portal/attendance', '/api/portal/homework?from=2026-12-10&to=2026-12-01', '/api/portal/homework?pageSize=101', '/api/portal/announcements?pageSize=0', '/api/portal/report-cards?page=0']) await get(path, pa.token, 400);
// Moving a child changes CURRENT homework/notice visibility immediately without touching the account.
await req(`/api/students/${ga.student.id}`, { method: 'PATCH', body: { sectionId: sectionOther.id }, token: a.token });
equal((await get('/api/portal/homework', pa.token)).items.map(x => x.id), [hwOtherSection.id], 'Portal re-resolves current section after a transfer');
await req(`/api/students/${ga.student.id}`, { method: 'PATCH', body: { sectionId: ga.section.id }, token: a.token });
const generated = await post('/api/parents', createBody(ga.student.id, 'generated', { initialPassword: undefined }), admin, 201);
check(generated.temporaryPassword.length >= 20, 'Omitted password generates a random temporary credential');
await login('generated', generated.temporaryPassword);
const reset = await post(`/api/parents/${parentA.parent.id}/reset-password`, undefined, admin);
check(reset.temporaryPassword !== 'parent123' && reset.temporaryPassword !== generated.temporaryPassword, 'Reset generates an independent password returned once');
await login('guardian', 'parent123', a.code, 401);
equal((await login('guardian', reset.temporaryPassword)).user.mustChangePassword, true, 'Reset password works through existing login and requires change');
check(!JSON.stringify(await get('/api/parents', admin)).includes(reset.temporaryPassword), 'Reset secret never appears in list');
await post(`/api/parents/${parentA.parent.id}/deactivate`, undefined, admin);
await login('guardian', reset.temporaryPassword, a.code, 401);
for (const path of ['/api/portal/overview', '/api/portal/bills', '/api/portal/homework', '/api/portal/report-cards', '/api/portal/announcements', `/api/portal/attendance?year=${year}&month=${month}`]) await get(path, pa.token, 403);
await post(`/api/parents/${parentA.parent.id}/activate`, undefined, admin);
await login('guardian', reset.temporaryPassword);
for (let index = 0; index < 5; index++) await login('generated', 'WrongPassword123', a.code, 401);
await login('generated', generated.temporaryPassword, a.code, 401);
const unlocked = await post(`/api/parents/${generated.parent.id}/reset-password`, undefined, admin);
await login('generated', unlocked.temporaryPassword);
check(true, 'Parents retain existing Identity lockout policy; reset recovers a locked account');
await del(`/api/homework/${hwA.id}`, a.token);
equal((await get('/api/portal/homework', pa.token)).items.map(x => x.id), [hwAEarly.id], 'Staff deletion updates portal immediately');
// DEMO seeds must exercise real ledger, attendance and published reports for all parents.
for (let index = 1; index <= 3; index++) {
  const demo = await login('parent' + index, 'parent123', 'DEMO');
  equal([demo.user.role, demo.user.mustChangePassword], ['PARENT', false], 'Demo parent authentication and demo-only flag');
  const view = await get('/api/portal/overview', demo.token);
  check(view.student.studentId && view.student.className && view.student.sectionName && view.student.rollNo, 'Demo overview contains actual linked student');
  check(view.attendancePercentage > 0 && view.attendancePercentage <= 100, 'Demo attendance is a real current-month percentage');
  check(view.outstandingFees >= 0 && view.latestReportCard?.classSize > 0 && view.latestReportCard.percentage >= 0, 'Demo overview uses actual fee balances and published class results');
  const demoBills = await get('/api/portal/bills', demo.token);
  check(demoBills.items.length > 0 && demoBills.items.every(x => x.student.id === view.student.studentId), 'Demo bills are scoped to linked student');
  equal(view.outstandingFees, Math.round(demoBills.items.filter(x => ['UNPAID', 'PARTIALLY_PAID'].includes(x.status)).reduce((sum, x) => sum + x.netAmount - x.paidAmount, 0) * 100) / 100, 'Demo outstanding balance agrees with W2 bills');
  const home = await get('/api/portal/homework', demo.token);
  equal(home.total, 2, 'Demo has two homework items per class-section');
  check(home.items[0].subjectId !== home.items[1].subjectId && home.items[0].dueDate < today && home.items[1].dueDate > today, 'Demo homework has separate subjects and past/upcoming due dates');
  equal((await get('/api/portal/report-cards', demo.token)).total, 1, 'Demo published card is visible');
}
const demoAdmin = await login('admin', 'admin12345', 'DEMO');
equal((await get('/api/homework?pageSize=100', demoAdmin.token)).total, 20, 'Demo homework covers all ten sections');
equal((await get('/api/announcements', demoAdmin.token)).total, 3, 'Demo includes exactly three announcements');
const paths = Object.entries((await get('/swagger/v1/swagger.json')).paths).filter(([path]) => ['/api/homework', '/api/announcements', '/api/parents', '/api/portal'].some(prefix => path.startsWith(prefix)));
equal([paths.length, paths.reduce((total, [, operations]) => total + Object.keys(operations).length, 0)], [16, 21], 'Swagger documents all W6 operations');
console.log(`PASS: ${passed} W6 Homework/Parents/Portal assertions; 0 failures.`);
