import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac, randomUUID } from 'node:crypto';

// Run against a migrated, DEMO-seeded disposable database. Creates two schools.
const base = process.env.API_BASE_URL ?? 'http://127.0.0.1:5000';
let checks = 0;
async function request(path, { method = 'GET', body, token, status = 200, headers = {} } = {}) {
    const response = await fetch(base + path, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
        ...(body ? { body: JSON.stringify(body) } : {})
    });
    const text = await response.text();
    assert.equal(response.status, status, `${method} ${path}: ${text.slice(0, 500)}`);
    checks++;
    return { response, body: text ? JSON.parse(text) : null };
}
const expect = (value, message) => { assert.ok(value, message); checks++; };
const tag = randomUUID().replaceAll('-', '').slice(0, 12);
const password = 'Integration12345';
const setup = code => ({ school: { name: `Integration ${code}`, code, ownerName: 'Ahmed Khan', phone: '03001234567', address: 'Lahore' }, campusName: 'Main Campus', principal: { name: 'Ahmed Khan', username: 'admin', password }, session: { name: '2025-26', startDate: '2025-04-01', endDate: '2026-03-31' } });
const create = (path, body, token, status = 201) => request(path, { method: 'POST', body, token, status });

const swagger = await fetch(base + '/swagger/index.html');
expect(swagger.ok && (await swagger.text()).includes('Swagger UI'), 'Swagger UI loads');
const openapi = (await request('/swagger/v1/swagger.json')).body;
expect(Object.keys(openapi.paths).length === 13 && Object.values(openapi.paths).reduce((total, path) => total + Object.keys(path).length, 0) === 26, 'All 26 Phase 1 operations, including auth/me, are documented');
await request('/api/classes', { status: 401 });
await request('/api/auth/me', { status: 401 });
await request('/api/classes', { token: 'invalid', status: 401 });
const demo = (await create('/api/auth/login', { schoolCode: 'DEMO', username: 'admin', password: 'admin12345' }, null, 200)).body;
expect(demo.user.role === 'PRINCIPAL' && demo.user.mustChangePassword === false, 'DEMO principal login');
const demoClasses = (await request('/api/classes', { token: demo.token })).body;
expect(demoClasses.total === 5, 'DEMO has five classes');
const demoStudents = (await request('/api/students', { token: demo.token })).body;
expect(demoStudents.total === 30, 'DEMO has 30 students');
const demoCampus = (await request('/api/campuses', { token: demo.token })).body.items[0];
let subjectTotal = 0, sectionTotal = 0;
for (const schoolClass of demoClasses.items) {
    sectionTotal += (await request(`/api/sections?classId=${schoolClass.id}`, { token: demo.token })).body.total;
    subjectTotal += (await request(`/api/subjects?classId=${schoolClass.id}`, { token: demo.token })).body.total;
}
expect(subjectTotal === 25 && sectionTotal === 10, 'DEMO section and subject totals');
const aSetup = setup(`A_${tag}`), bSetup = setup(`B_${tag}`);
const a = (await create('/api/auth/setup', aSetup, null, 200)).body;
const b = (await create('/api/auth/setup', bSetup, null, 200)).body;
await create('/api/auth/setup', aSetup, null, 409);
const token = a.token;
const current = (await request('/api/auth/me', { token })).body;
expect(current.id === a.user.id && current.username === 'admin' && current.role === 'PRINCIPAL' && current.schoolId === a.user.schoolId, 'Identity current user is scoped to the authenticated school');
expect(current.activeSession?.name === '2025-26' && typeof current.activeSession.id === 'string', 'Current user includes the real active academic session');
const otherCurrent = (await request('/api/auth/me', { token: b.token })).body;
expect(otherCurrent.activeSession.id !== current.activeSession.id && otherCurrent.schoolId === b.user.schoolId, 'Current-user academic sessions do not cross schools');
const campus = (await request('/api/campuses', { token })).body.items[0];
const otherCampus = (await request('/api/campuses', { token: b.token })).body.items[0];
const secondCampus = (await create('/api/campuses', { name: 'Second Campus' }, token)).body;
await create('/api/campuses', { name: 'Second Campus' }, token, 409);
const schoolClass = (await create('/api/classes', { campusId: campus.id, name: 'Class 6', level: 6, schoolId: b.user.schoolId }, token)).body;
const section = (await create('/api/sections', { classId: schoolClass.id, name: 'A' }, token)).body;
const subject = (await create('/api/subjects', { classId: schoolClass.id, name: 'Math' }, token)).body;
const secondClass = (await create('/api/classes', { campusId: secondCampus.id, name: 'Class 6', level: 6 }, token)).body;
const secondSection = (await create('/api/sections', { classId: secondClass.id, name: 'A' }, token)).body;
const studentPayload = { campusId: campus.id, sectionId: section.id, admissionNo: 'A-001', rollNo: 1, name: 'Hassan Ahmed', fatherName: 'Muhammad Ahmed', dateOfBirth: '2015-05-12', monthlyDiscount: 100 };
const student = (await create('/api/students', studentPayload, token)).body;
expect(student.status === 'ACTIVE' && student.monthlyDiscount === 100, 'Student created with integer rupees and enum status');
const studentList = (await request(`/api/students?sectionId=${section.id}&search=HASSAN&page=1&pageSize=1`, { token })).body;
expect(studentList.total === 1 && studentList.items[0].id === student.id && studentList.pageSize === 1, 'Search, filter, pagination');
const changed = (await request(`/api/students/${student.id}`, { method: 'PATCH', body: { status: 'LEFT' }, token })).body;
expect(changed.status === 'LEFT' && changed.name === student.name && changed.monthlyDiscount === 100, 'Status-only PATCH preserves other values');
expect(Date.parse(changed.updatedAt) >= Date.parse(student.updatedAt) && Date.parse(changed.createdAt) === Date.parse(student.createdAt), 'Audit timestamps');
expect((await request('/api/students?status=ACTIVE', { token })).body.total === 0, 'Status filter');
await request(`/api/students/${student.id}`, { method: 'PATCH', body: { status: 'ACTIVE' }, token });
await create('/api/students', { ...studentPayload, admissionNo: 'A-002' }, token, 409);
await create('/api/students', { ...studentPayload, rollNo: 2 }, token, 409);
await create('/api/students', { ...studentPayload, admissionNo: 'NULL-1', rollNo: null }, token);
await create('/api/students', { ...studentPayload, admissionNo: 'NULL-2', rollNo: null }, token);
await create('/api/students', { ...studentPayload, admissionNo: 'BAD-CAMPUS', rollNo: 3, campusId: secondCampus.id }, token, 400);
await request(`/api/students/${student.id}`, { method: 'PATCH', body: { sectionId: secondSection.id }, token, status: 400 });
await request(`/api/classes/${schoolClass.id}`, { method: 'DELETE', token, status: 409 });
await request(`/api/sections/${section.id}`, { method: 'DELETE', token, status: 409 });
for (const [path, entity] of [['classes', schoolClass], ['sections', section], ['subjects', subject], ['students', student]]) {
    await request(`/api/${path}/${entity.id}`, { token: b.token, status: 404 });
    await request(`/api/${path}/${entity.id}`, { method: 'PATCH', token: b.token, body: { name: 'Attack' }, status: 404 });
    if (path !== 'students') await request(`/api/${path}/${entity.id}`, { method: 'DELETE', token: b.token, status: 404 });
}
await request(`/api/classes?campusId=${campus.id}`, { token: b.token, status: 404 });
await request(`/api/sections?classId=${schoolClass.id}`, { token: b.token, status: 404 });
await request(`/api/subjects?classId=${schoolClass.id}`, { token: b.token, status: 404 });
await request(`/api/students?sectionId=${section.id}`, { token: b.token, status: 404 });
await create('/api/classes', { campusId: otherCampus.id, name: 'Attack', level: 1 }, token, 404);
await create('/api/sections', { classId: demoClasses.items[0].id, name: 'Attack' }, token, 404);
await create('/api/subjects', { classId: demoClasses.items[0].id, name: 'Attack' }, token, 404);
await create('/api/students', { ...studentPayload, admissionNo: 'Attack', rollNo: 3, campusId: demoCampus.id }, token, 404);
expect((await request('/api/students', { token: b.token })).body.total === 0, 'Student list has no cross-school rows');
expect((await request('/api/classes', { token: b.token })).body.total === 0, 'Class list has no cross-school rows');
const settings = (await request('/api/settings', { method: 'PATCH', token, body: { feeDueDay: 15, lateFine: 50, passingPercentage: 55, name: 'Updated School', schoolId: b.user.schoolId } })).body;
expect(settings.id === a.user.schoolId && settings.lateFine === 50, 'Settings use token tenant');
expect((await request('/api/settings', { token: b.token })).body.name === bSetup.school.name, 'Other school settings preserved');
const invalid = await create('/api/classes', { campusId: campus.id, name: '', level: -1 }, token, 400);
expect(invalid.body.errors.name && invalid.body.errors.level && invalid.response.headers.get('content-type').includes('application/problem+json'), 'Field-level RFC 7807 validation');
await create('/api/auth/setup', { ...aSetup, school: null }, null, 400);
await create('/api/auth/setup', { ...aSetup, session: { name: 'Invalid', startDate: '2026-01-01', endDate: '2025-01-01' } }, null, 400);
await create('/api/students', { ...studentPayload, monthlyDiscount: -1 }, token, 400);
await request(`/api/students/${student.id}`, { method: 'PATCH', body: { status: 'INVALID' }, token, status: 400 });
await request(`/api/students/${student.id}`, { method: 'PATCH', body: { status: 1 }, token, status: 400 });
await request('/api/classes?page=0', { token, status: 400 });
await request('/api/classes?pageSize=101', { token, status: 400 });
await request('/api/classes?page=2147483647', { token, status: 400 });
const paged = (await request('/api/campuses?page=2&pageSize=1', { token })).body;
expect(paged.items.length === 1 && paged.total === 2 && paged.page === 2, 'Campus pagination');
const badLogin = (await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'admin', password: 'Incorrect1234' }, null, 401)).body;
const missingUser = (await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'missing', password }, null, 401)).body;
const missingSchool = (await create('/api/auth/login', { schoolCode: 'MISSING_SCHOOL', username: 'admin', password }, null, 401)).body;
expect(badLogin.title === missingUser.title && badLogin.title === missingSchool.title, 'Generic login failure messages');
await create('/api/auth/login', { schoolCode: aSetup.school.code.toLowerCase(), username: 'admin', password }, null, 200);
await request(`/api/classes/${schoolClass.id}`, { method: 'PATCH', body: { name: 'Class Six', level: 7 }, token });
await request(`/api/sections/${section.id}`, { method: 'PATCH', body: { name: 'B' }, token });
await request(`/api/subjects/${subject.id}`, { method: 'PATCH', body: { name: 'Mathematics' }, token });
await request(`/api/subjects/${subject.id}`, { method: 'DELETE', token });
await request(`/api/subjects/${subject.id}`, { token, status: 404 });
await request(`/api/sections/${secondSection.id}`, { method: 'DELETE', token });
await request(`/api/classes/${secondClass.id}`, { method: 'DELETE', token });
const cors = await fetch(base + '/api/classes', { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
expect(cors.headers.get('access-control-allow-origin') === 'http://localhost:3000' && cors.headers.get('access-control-allow-credentials') === 'true', 'Frontend credentialed CORS');
const deniedCors = await fetch(base + '/api/classes', { method: 'OPTIONS', headers: { Origin: 'https://untrusted.example', 'Access-Control-Request-Method': 'GET' } });
expect(!deniedCors.headers.has('access-control-allow-origin'), 'Untrusted CORS origin denied');
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
expect(claims.sub === a.user.id && claims.schoolId === a.user.schoolId && claims.role === 'PRINCIPAL' && claims.username === 'admin' && claims.exp - claims.nbf === 8 * 3600, 'JWT claims and eight-hour expiry');
const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url))).Jwt.Secret;
const sign = payload => { const input = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify(payload)).toString('base64url'); return input + '.' + createHmac('sha256', secret).update(input).digest('base64url'); };
await request('/api/classes', { token: sign({ ...claims, exp: Math.floor(Date.now() / 1000) - 1, nbf: Math.floor(Date.now() / 1000) - 10 }), status: 401 });
await request('/api/classes', { token: sign({ ...claims, aud: 'wrong' }), status: 401 });
await request('/api/classes', { token: sign({ ...claims, iss: 'wrong' }), status: 401 });
await request('/api/classes', { token: sign({ ...claims, role: 'TEACHER' }), status: 403 });
await request('/api/classes', { token: sign({ ...claims, role: 'STUDENT' }), status: 403 });
await request('/api/auth/me', { token: sign({ ...claims, schoolId: b.user.schoolId }), status: 401 });
await request('/api/auth/me', { token: sign({ ...claims, sub: b.user.id }), status: 401 });

const weakSetup = setup(`WEAK_${tag}`);
weakSetup.principal.password = 'abcdefgh';
const weak = await create('/api/auth/setup', weakSetup, null, 400);
expect(weak.body.errors?.['principal.password']?.length > 0, 'Identity password policy returns field-level errors for a missing digit');
weakSetup.principal.password = 'Short1';
const short = await create('/api/auth/setup', weakSetup, null, 400);
expect(short.body.errors?.['principal.password']?.length > 0, 'Short passwords return field-level errors');
weakSetup.principal.password = password;
await create('/api/auth/setup', weakSetup, null, 200);
expect(true, 'Failed Identity user creation rolls back the school setup transaction');

const lockSetup = setup(`LOCK_${tag}`);
const lockUser = (await create('/api/auth/setup', lockSetup, null, 200)).body;
for (let attempt = 1; attempt <= 5; attempt++) {
    const failed = (await create('/api/auth/login', { schoolCode: lockSetup.school.code, username: 'admin', password: 'WrongPassword123' }, null, 401)).body;
    expect(failed.title === badLogin.title, `Failed attempt ${attempt} remains generic`);
}
await create('/api/auth/login', { schoolCode: lockSetup.school.code, username: 'admin', password }, null, 401);
const unaffected = await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'ADMIN', password }, null, 200);
expect(unaffected.body.user.id === a.user.id, 'Per-school normalized username lookup allows another admin to log in during lockout');
expect(unaffected.response.headers.getSetCookie().length === 0, 'Identity password verification issues JWTs without Identity cookies');
const stillDemo = (await create('/api/auth/login', { schoolCode: 'DEMO', username: 'admin', password: 'admin12345' }, null, 200)).body;
expect(stillDemo.user.id === demo.user.id, 'Lockout test does not lock the DEMO principal');
expect(lockUser.user.schoolId !== a.user.schoolId, 'Lockout test account is isolated');

// A successful login resets failed attempts; the fifth later failure must not
// accidentally lock a user who successfully authenticated in between.
for (let attempt = 1; attempt <= 4; attempt++) await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'admin', password: 'WrongPassword123' }, null, 401);
await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'admin', password }, null, 200);
await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'admin', password: 'WrongPassword123' }, null, 401);
await create('/api/auth/login', { schoolCode: aSetup.school.code, username: 'admin', password }, null, 200);
console.log(`PASS: ${checks} API assertions, including the original W1 coverage, Identity current-user/session, tenant-scoped usernames, password policy, lockout and reset-on-success.`);
