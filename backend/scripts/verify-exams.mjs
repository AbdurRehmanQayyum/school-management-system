import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Uses real HTTP and PostgreSQL. Run on a disposable, migrated, seeded backend.
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
let passed = 0;
const check = (value, message) => { assert.ok(value, message); passed++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); passed++; };
async function req(path, { method = 'GET', token, body, status = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  check((Array.isArray(status) ? status : [status]).includes(response.status), `${method} ${path}: ${response.status} ${text.slice(0, 700)}`);
  if (response.status >= 400) check(response.headers.get('content-type')?.includes('application/problem+json'), 'Errors use RFC 7807');
  return { status: response.status, data: text ? JSON.parse(text) : null };
}
const tag = randomUUID().replaceAll('-', '').slice(0, 12);
const post = (path, body, token, status = 200) => req(path, { method: 'POST', body, token, status }).then(x => x.data);
async function school(prefix) {
  const auth = await post('/api/auth/setup', { school: { name: `Exams ${prefix}`, code: `${prefix}_${tag}` }, campusName: 'Main', principal: { name: 'Test Principal', username: 'admin', password: 'Integration12345' }, session: { name: '2026-27', startDate: '2026-04-01', endDate: '2027-03-31' } });
  const campus = (await req('/api/campuses', { token: auth.token })).data.items[0];
  const cls = await post('/api/classes', { campusId: campus.id, name: 'Class 1', level: 1 }, auth.token, 201);
  const section = await post('/api/sections', { classId: cls.id, name: 'A' }, auth.token, 201);
  const subjects = [];
  for (const name of ['English', 'Math']) subjects.push(await post('/api/subjects', { classId: cls.id, name }, auth.token, 201));
  const students = [];
  for (let index = 1; index <= 4; index++) students.push(await post('/api/students', { campusId: campus.id, sectionId: section.id, admissionNo: `EX-${index}`, rollNo: index, name: `Student ${index}`, fatherName: 'Ahmed Khan', mobile: '03001234567' }, auth.token, 201));
  return { ...auth, campus, cls, section, subjects, students };
}
const a = await school('EXAMA'), b = await school('EXAMB');
const token = a.token, [s1, s2, s3, s4] = a.students;
const createType = (name, jwt = token, extra = {}, status = 201) => post('/api/exams/types', { name, ...extra }, jwt, status);
const type = await createType('Midterm'), foreignType = await createType('Other school', b.token);
const examBody = (title, typeId = type.id, extra = {}) => ({ typeId, title, startDate: '2026-01-01', endDate: '2026-01-10', ...extra });
const createExam = (title, jwt = token, typeId = type.id) => post('/api/exams', examBody(title, typeId), jwt, 201);
const exam = await createExam('Midterm 2026'), foreignExam = await createExam('Foreign 2026', b.token, foreignType.id);
const assign = (examId, cls = a.cls, jwt = token, extra = {}, status = 200) => post(`/api/exams/${examId}/subjects`, { classId: cls.id, ...extra }, jwt, status);
const assigned = await assign(exam.id), foreignAssigned = await assign(foreignExam.id, b.cls, b.token);
const [english, math] = assigned.items;
const enter = (subject, entries, jwt = token, status = 200, bodyId = subject.id) => post(`/api/exams/${subject.id}/marks`, { examSubjectId: bodyId, entries }, jwt, status);
const entry = (student, marks, extra = {}) => ({ studentId: student.id, marks, ...extra });
const sheet = (subject, jwt = token) => req(`/api/exams/${subject.id}/marks`, { token: jwt }).then(x => x.data);
const changeStatus = (id, status, jwt = token, expected = 200) => post(`/api/exams/${id}/status`, { status }, jwt, expected);
const publish = async (id, jwt = token) => { await changeStatus(id, 'ONGOING', jwt); return changeStatus(id, 'PUBLISHED', jwt); };
const cards = (id = exam.id, cls = a.cls, jwt = token, extra = '') => req(`/api/exams/${id}/report-cards?classId=${cls.id}${extra}`, { token: jwt }).then(x => x.data);
const card = (student = s1, id = exam.id, jwt = token) => req(`/api/exams/${id}/report-cards/${student.id}`, { token: jwt }).then(x => x.data);
const gradeBody = (gradeName, minPercent, maxPercent, sortOrder = 0) => ({ gradeName, minPercent, maxPercent, sortOrder });
const grade = (name, min, max, jwt = token, status = 201) => post('/api/exams/grades', gradeBody(name, min, max), jwt, status);

const swagger = (await req('/swagger/v1/swagger.json')).data;
const paths = Object.entries(swagger.paths).filter(([path]) => path.startsWith('/api/exams'));
equal([paths.length, paths.reduce((sum, [, operations]) => sum + Object.keys(operations).length, 0)], [13, 23], 'Swagger documents all Examinations operations');
for (const path of ['/api/exams', '/api/exams/types', '/api/exams/grades', `/api/exams/${exam.id}`, `/api/exams/${english.id}/marks`, `/api/exams/${exam.id}/subjects?classId=${a.cls.id}`, `/api/exams/${exam.id}/report-cards?classId=${a.cls.id}`]) await req(path, { status: 401 });
await post(`/api/exams/${english.id}/marks`, { examSubjectId: english.id, entries: [entry(s1, 10)] }, undefined, 401);
equal((await req('/api/exams/grades', { token })).data, [], 'New schools have no default grade rows');
equal((await req('/api/exams/types?pageSize=1', { token })).data.total, 1, 'Types use the shared paging contract');
equal(exam.status, 'DRAFT', 'New exams always start DRAFT');
equal([assigned.created, assigned.reused, assigned.items.length], [2, 0, 2], 'Bulk assignment uses the class subject set');
equal(assigned.items.map(x => [x.totalMarks, x.passingMarks]), [[100, 40], [100, 40]], 'Assignment defaults to total 100 and passing 40');
equal((await assign(exam.id)).reused, 2, 'Repeated assignment reuses rows');
equal((await sheet(english)).students.map(x => x.studentId), a.students.map(x => x.id), 'Sheet is ordered by roll number');
check((await sheet(english)).students.every(x => x.marks === null && !x.isAbsent), 'Unentered marks are null');

const unused = await createType('Practice');
await req(`/api/exams/types/${unused.id}`, { method: 'PUT', token, body: { name: 'Practice renamed', isActive: true } });
await req(`/api/exams/types/${unused.id}/active`, { method: 'PATCH', token, body: { isActive: false } });
equal((await req('/api/exams/types?isActive=false', { token })).data.items[0].id, unused.id, 'Type active filter works');
await post('/api/exams', examBody('Inactive type', unused.id), token, 400);
await req(`/api/exams/types/${unused.id}/active`, { method: 'PATCH', token, body: {}, status: 400 });
await req(`/api/exams/types/${unused.id}`, { method: 'DELETE', token });
await req(`/api/exams/types/${type.id}`, { method: 'DELETE', token, status: 409 });
await createType('Midterm', token, {}, 409);
await post('/api/exams', examBody('Midterm 2026'), token, 409);
await post('/api/exams', examBody('Bad dates', type.id, { endDate: '2025-01-01' }), token, 400);
await post('/api/exams', { typeId: type.id, title: 'Missing date' }, token, 400);
await post('/api/exams/types', { name: '' }, token, 400);
await changeStatus(exam.id, 'PUBLISHED', token, 409);
await req(`/api/exams/${exam.id}/report-cards?classId=${a.cls.id}`, { token, status: 409 });
await req(`/api/exams/${exam.id}/report-cards/${s1.id}`, { token, status: 409 });
await req(`/api/exams/${exam.id}/subjects/${english.id}`, { method: 'PUT', token, body: { totalMarks: 0, passingMarks: 1 }, status: 400 });
await req(`/api/exams/${exam.id}/subjects/${english.id}`, { method: 'PUT', token, body: { totalMarks: 100, passingMarks: 101 }, status: 400 });
await assign(exam.id, a.cls, token, { subjectIds: [] }, 400);
await assign(exam.id, a.cls, token, { subjectIds: [a.subjects[0].id, a.subjects[0].id] }, 400);
const otherClass = await post('/api/classes', { campusId: a.campus.id, name: 'Class 2', level: 2 }, token, 201);
const otherSection = await post('/api/sections', { classId: otherClass.id, name: 'A' }, token, 201);
const otherStudent = await post('/api/students', { campusId: a.campus.id, sectionId: otherSection.id, admissionNo: 'OTHER', name: 'Other class student', fatherName: 'Guardian' }, token, 201);
const otherSubject = await post('/api/subjects', { classId: otherClass.id, name: 'English' }, token, 201);
await assign(exam.id, a.cls, token, { subjectIds: [otherSubject.id] }, 400);
const otherAssigned = await assign(exam.id, otherClass);
await req(`/api/exams/${exam.id}/subjects/${otherAssigned.items[0].id}`, { method: 'PUT', token, body: { totalMarks: 80, passingMarks: 35, examDate: '2026-01-05' } });
equal((await sheet(otherAssigned.items[0])).totalMarks, 80, 'The same named subject can have class-specific totals');

const invalidMark = await req(`/api/exams/${english.id}/marks`, { method: 'POST', token, body: { examSubjectId: english.id, entries: [entry(s1, -1)] }, status: 400 });
check(invalidMark.data.title.includes(s1.name), 'Negative mark error names the student');
const tooHigh = await req(`/api/exams/${english.id}/marks`, { method: 'POST', token, body: { examSubjectId: english.id, entries: [entry(s2, 100.01)] }, status: 400 });
check(tooHigh.data.title.includes(s2.name), 'Above-total error names the student');
await enter(english, [entry(s1, 1, { isAbsent: true })], token, 400);
await enter(english, [entry(s1, 1.001)], token, 400);
await enter(english, [entry(s1, 0, { remarks: 'x'.repeat(201) })], token, 400);
await enter(english, [], token, 400);
await enter(english, null, token, 400);
await enter(english, [null], token, 400);
await enter(english, [{ studentId: s1.id }], token, 400);
await enter(english, [entry(s1, 10), entry(s1, 20)], token, 400);
await enter(english, [entry(s1, 10), entry(otherStudent, 20)], token, 400);
await enter(english, [entry(s1, 10), entry(b.students[0], 20)], token, 404);
check((await sheet(english)).students.every(x => x.marks === null), 'An invalid mixed bulk request writes nothing');
const englishEntries = [entry(s1, 90, { remarks: 'Good work' }), entry(s2, 90), entry(s3, 80), entry(s4, 0, { isAbsent: true, remarks: 'Absent' })];
equal(await enter(english, englishEntries), { saved: 4, updated: 0 }, 'Bulk marks inserts all rows');
equal(await enter(english, englishEntries), { saved: 0, updated: 4 }, 'Re-entry updates without duplicates');
await enter(english, [entry(s1, 89.99, { remarks: 'Rechecked' })]);
equal((await sheet(english)).students.find(x => x.studentId === s1.id).marks, 89.99, 'Decimals are plain JSON numbers');
await enter(english, [entry(s1, 90)]);
equal((await sheet(english)).students.find(x => x.studentId === s1.id).remarks, null, 'Re-entry can clear remarks');
await enter(math, [entry(s1, 90), entry(s2, 90), entry(s3, 80), entry(s4, 80)]);
await req(`/api/exams/${exam.id}/subjects/${english.id}`, { method: 'PUT', token, body: { totalMarks: 89, passingMarks: 40 }, status: 409 });
await req(`/api/exams/${exam.id}`, { method: 'DELETE', token, status: 409 });
await publish(exam.id);
await changeStatus(exam.id, 'PUBLISHED');
await changeStatus(exam.id, 'ONGOING', token, 409);
await enter(english, [entry(s1, 50)], token, 409);
await req(`/api/exams/${exam.id}`, { method: 'PUT', token, body: examBody('Changed published exam'), status: 409 });
await req(`/api/exams/${exam.id}/subjects/${english.id}`, { method: 'PUT', token, body: { totalMarks: 100, passingMarks: 40 }, status: 409 });
await req(`/api/exams/${exam.id}/subjects/${english.id}`, { method: 'DELETE', token, status: 409 });
await assign(exam.id, a.cls, token, {}, 409);
equal((await req('/api/exams?status=PUBLISHED&typeId=' + type.id, { token })).data.items[0].id, exam.id, 'Exam status/type filters work');
const ungraded = await cards();
check(ungraded.items.every(x => x.grade === '—'), 'Without scales all report cards are ungraded');
equal(ungraded.items.map(x => x.position), [1, 1, 3, 4], 'Competition ranking shares ties and skips the next rank');
equal((await cards(exam.id, a.cls, token, '&page=3&pageSize=1')).items[0].position, 3, 'Ranking is computed before pagination');
const absentCard = await card(s4);
equal([absentCard.totals.obtained, absentCard.totals.possible, absentCard.totals.percentage, absentCard.absentCount, absentCard.totals.classSize], [80, 100, 80, 1, 4], 'Absent subjects are excluded from both totals');
equal(absentCard.subjects.find(x => x.isAbsent).marksObtained, 0, 'Absent marks are stored as zero');
equal(absentCard.subjects.find(x => x.isAbsent).percentage, null, 'Absent subject has no assessed percentage');
for (const student of a.students) {
  const result = await card(student);
  equal(result.totals.obtained, result.subjects.filter(x => !x.isAbsent).reduce((sum, x) => sum + (x.marksObtained ?? 0), 0), 'Card obtained total equals included subjects');
  equal(result.totals.possible, result.subjects.filter(x => !x.isAbsent).reduce((sum, x) => sum + x.totalMarks, 0), 'Card possible total equals included subjects');
}
const scales = [];
for (const [name, min, max] of [['A+', 90, 100], ['A', 80, 89.99], ['B', 70, 79.99], ['C', 60, 69.99], ['D', 50, 59.99], ['F', 0, 49.99]]) scales.push(await grade(name, min, max));
equal((await card()).totals.grade, 'A+', 'Published cards recompute after scale creation');
await grade('Overlap', 89.99, 90, token, 409);
await grade('Out of bounds', -1, 20, token, 400);
await grade('Reversed', 60, 50, token, 400);
await grade('Precision', 1.001, 2, token, 400);
await req(`/api/exams/grades/${scales[5].id}`, { method: 'PUT', token, body: gradeBody('F', 0, 50), status: 409 });
await req(`/api/exams/grades/${scales[1].id}`, { method: 'PUT', token, body: gradeBody('A', 80, 89.99, 1) });
const boundary = await createExam('Boundaries');
const boundarySubject = (await assign(boundary.id, a.cls, token, { subjectIds: [a.subjects[0].id] })).items[0];
await enter(boundarySubject, [entry(s1, 90), entry(s2, 89.99), entry(s3, 100), entry(s4, 0)]);
await publish(boundary.id);
equal((await card(s1, boundary.id)).totals.grade, 'A+', '90 maps exactly to A+');
equal((await card(s2, boundary.id)).totals.grade, 'A', '89.99 maps exactly to A');
equal((await card(s3, boundary.id)).totals.grade, 'A+', '100 maps to A+');
equal((await card(s4, boundary.id)).totals.grade, 'F', '0 maps to F when assessed');
await req(`/api/exams/grades/${scales[5].id}`, { method: 'DELETE', token });
equal((await card(s4, boundary.id)).totals.grade, '—', 'Deleting a grade is allowed and cards recompute');
await grade('F', 0, 49.99);
const fractional = await createExam('Fractional percent');
const fractionalSubject = (await assign(fractional.id, a.cls, token, { subjectIds: [a.subjects[0].id] })).items[0];
await req(`/api/exams/${fractional.id}/subjects/${fractionalSubject.id}`, { method: 'PUT', token, body: { totalMarks: 3, passingMarks: 1 } });
await enter(fractionalSubject, [entry(s1, 1), entry(s4, 0, { isAbsent: true })]);
await publish(fractional.id);
equal((await card(s1, fractional.id)).totals.percentage, 33.33, 'Percentage uses two decimal places');
equal([(await card(s2, fractional.id)).unenteredCount, (await card(s2, fractional.id)).totals.possible], [1, 3], 'Unentered subjects remain possible and contribute zero obtained');
equal([(await card(s4, fractional.id)).totals.possible, (await card(s4, fractional.id)).totals.grade], [0, '—'], 'All-absent cards have zero possible and no grade');
const rounding = await createExam('Half-up percentage');
const roundingSubject = (await assign(rounding.id, a.cls, token, { subjectIds: [a.subjects[0].id] })).items[0];
await req(`/api/exams/${rounding.id}/subjects/${roundingSubject.id}`, { method: 'PUT', token, body: { totalMarks: 200, passingMarks: 40 } });
await enter(roundingSubject, [entry(s1, 179.99)]); await publish(rounding.id);
equal([(await card(s1, rounding.id)).totals.percentage, (await card(s1, rounding.id)).totals.grade], [90, 'A+'], 'Percentage rounds half-up before grade lookup');

const disposable = await createExam('Delete DRAFT');
const disposableSubject = (await assign(disposable.id)).items[0];
await req(`/api/exams/${disposable.id}/subjects/${disposableSubject.id}`, { method: 'DELETE', token });
await req(`/api/exams/${disposable.id}`, { method: 'DELETE', token });
await req(`/api/exams/${disposable.id}`, { token, status: 404 });
const ongoing = await createExam('Delete constraints'); const ongoingSubject = (await assign(ongoing.id)).items[0]; await changeStatus(ongoing.id, 'ONGOING');
await req(`/api/exams/${ongoing.id}/subjects/${ongoingSubject.id}`, { method: 'DELETE', token, status: 409 });
await req(`/api/exams/${ongoing.id}`, { method: 'DELETE', token, status: 409 });
const raceExam = await createExam('Concurrent marks');
const raceAssignments = await Promise.all(Array.from({ length: 4 }, () => assign(raceExam.id)));
equal(raceAssignments.reduce((sum, x) => sum + x.created, 0), 2, 'Concurrent assignments never duplicate subjects');
const raceSubject = raceAssignments[0].items[0];
const concurrent = await Promise.all(Array.from({ length: 8 }, (_, index) => enter(raceSubject, (index % 2 ? [...englishEntries].reverse() : englishEntries))));
equal([concurrent.reduce((sum, x) => sum + x.saved, 0), concurrent.reduce((sum, x) => sum + x.updated, 0)], [4, 28], 'Concurrent bulk re-entry never duplicates marks');
check((await sheet(raceSubject)).students.every(x => x.marks !== null), 'All concurrent entries persist');
const gradeRace = await Promise.all(['First', 'Second', 'Third', 'Fourth'].map(name => req('/api/exams/grades', { method: 'POST', token: b.token, body: gradeBody(name, 0, 100), status: [201, 409] })));
equal(gradeRace.map(x => x.status).sort(), [201, 409, 409, 409], 'Concurrent overlapping grade ranges cannot both commit');

for (const [path, method = 'GET', body] of [
  [`/api/exams/${foreignExam.id}`], [`/api/exams/${foreignExam.id}`, 'DELETE'],
  ['/api/exams', 'POST', examBody('Foreign type', foreignType.id)],
  [`/api/exams/types/${foreignType.id}`, 'PUT', { name: 'No', isActive: true }], [`/api/exams/types/${foreignType.id}`, 'DELETE'],
  [`/api/exams/${foreignExam.id}/status`, 'POST', { status: 'ONGOING' }],
  [`/api/exams/${exam.id}/subjects?classId=${b.cls.id}`],
  [`/api/exams/${raceExam.id}/subjects`, 'POST', { classId: a.cls.id, subjectIds: [b.subjects[0].id] }],
  [`/api/exams/${foreignAssigned.items[0].id}/marks`],
  [`/api/exams/${exam.id}/subjects/${foreignAssigned.items[0].id}`, 'PUT', { totalMarks: 100, passingMarks: 40 }],
  [`/api/exams/${exam.id}/subjects/${foreignAssigned.items[0].id}`, 'DELETE'],
  [`/api/exams/${foreignExam.id}/report-cards?classId=${a.cls.id}`],
  [`/api/exams/${exam.id}/report-cards?classId=${b.cls.id}`],
  [`/api/exams/${exam.id}/report-cards/${b.students[0].id}`],
  [`/api/exams/${exam.id}`, 'PUT', examBody('No', foreignType.id)],
  [`/api/exams/${exam.id}/subjects`, 'POST', { classId: b.cls.id }],
  [`/api/exams/${english.id}/marks`, 'POST', { examSubjectId: english.id, entries: [entry(b.students[0], 20)] }]
]) await req(path, { token, method, body, status: 404 });
const foreignGrade = (await req('/api/exams/grades', { token: b.token })).data[0];
await req(`/api/exams/grades/${foreignGrade.id}`, { method: 'PUT', token, body: gradeBody('No', 0, 100), status: 404 });
await req(`/api/exams/grades/${foreignGrade.id}`, { method: 'DELETE', token, status: 404 });
await enter(raceSubject, [entry(s1, 10)], token, 400, english.id);
await enter(raceSubject, [entry(s1, 10)], token, 404, foreignAssigned.items[0].id);
for (const path of ['/api/exams?page=0', '/api/exams?pageSize=101', '/api/exams?status=INVALID', '/api/exams/types?page=2147483647&pageSize=100', `/api/exams/${exam.id}/report-cards?classId=${a.cls.id}&pageSize=101`]) await req(path, { token, status: 400 });

const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url))).Jwt.Secret;
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
function roleToken(role) { const input = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify({ ...claims, role })).toString('base64url'); return input + '.' + createHmac('sha256', secret).update(input).digest('base64url'); }
for (const role of ['TEACHER', 'STUDENT']) {
  const jwt = roleToken(role); await cards(exam.id, a.cls, jwt); await card(s1, exam.id, jwt); await sheet(english, jwt);
  await createType('Denied', jwt, {}, 403); await enter(raceSubject, [entry(s1, 10)], jwt, 403);
  await post(`/api/exams/${raceExam.id}/status`, { status: 'ONGOING' }, jwt, 403);
  await grade('Denied', 10, 20, jwt, 403);
}
for (const role of ['ADMIN', 'SUPER_ADMIN']) await createType(role, roleToken(role));
await req('/api/classes', { token: roleToken('ADMIN'), status: 403 });
await post('/api/exams', examBody('Inactive foreign', foreignType.id), token, 404);
equal((await req('/api/exams', { token: b.token })).data.total, 1, 'Exam lists are school scoped');

const demo = await post('/api/auth/login', { schoolCode: 'DEMO', username: 'admin', password: 'admin12345' });
equal((await req('/api/exams/types', { token: demo.token })).data.items.map(x => x.name).sort(), ['Final', 'Midterm'], 'DEMO has configurable Midterm and Final types');
equal((await req('/api/exams/grades', { token: demo.token })).data.length, 6, 'DEMO seeds six nonoverlapping grades');
const demoExams = (await req('/api/exams?status=PUBLISHED', { token: demo.token })).data;
equal(demoExams.total, 1, 'DEMO has one published session Midterm');
const demoClasses = (await req('/api/classes?pageSize=100', { token: demo.token })).data.items;
let cardCount = 0, absentCount = 0, failures = 0;
for (const cls of demoClasses) {
  const subjects = (await req(`/api/exams/${demoExams.items[0].id}/subjects?classId=${cls.id}`, { token: demo.token })).data;
  equal(subjects.items.length, 5, 'Every demo class has all five exam subjects');
  const reports = await cards(demoExams.items[0].id, cls, demo.token);
  equal(reports.total, 6, 'Demo reports include both sections of every class');
  equal(reports.items.reduce((sum, x) => sum + x.absentCount, 0), 1, 'DEMO has one absent subject entry per class');
  check(reports.items.every(x => x.grade !== '—' && x.unenteredCount === 0 && x.position > 0), 'Demo report cards have real grades, positions and complete marks');
  check(reports.items.some(x => x.grade === 'F'), 'Demo includes a follow-up/failing case in each class');
  cardCount += reports.total; absentCount += reports.items.reduce((sum, x) => sum + x.absentCount, 0); failures += reports.items.filter(x => x.grade === 'F').length;
}
equal([cardCount, absentCount, failures], [30, 5, 5], 'Demo cards are populated across the school');
console.log(`PASS: ${passed} Examinations HTTP assertions; 0 failures.`);
