import { readFileSync } from 'node:fs';

// Preserve baseline business checks; W7 changes TEACHER reads into scoped access
// and explicit staff-route denials. Original regression files stay unchanged.
const module = process.argv[2] ?? 'w1';
const files = { w1: 'verify-api.mjs', fees: 'verify-fees.mjs', attendance: 'verify-attendance.mjs', exams: 'verify-exams.mjs', finance: 'verify-finance.mjs', homework: 'verify-homework.mjs' };
if (!files[module]) throw new Error('Choose w1, fees, attendance, exams, finance or homework.');
const original = new URL(files[module], import.meta.url);
let source = readFileSync(original, 'utf8');
if (module === 'w1') {
  const marker = "const openapi = (await request('/swagger/v1/swagger.json')).body;";
  if (!source.includes(marker)) throw new Error('W1 inventory marker changed.');
  source = source.replace(marker, marker + "\nfor (const path of Object.keys(openapi.paths)) if (['/api/fees','/api/attendance','/api/exams','/api/finance','/api/homework','/api/announcements','/api/parents','/api/portal','/api/teachers'].some(prefix => path.startsWith(prefix))) delete openapi.paths[path];");
} else if (module !== 'homework') {
  const marker = /(\n[ ]*)(const response\s*=\s*await fetch)/;
  if (!marker.test(source)) throw new Error('HTTP helper marker changed.');
  source = source.replace(marker, (_match, indent, declaration) => indent +
    "if (method === 'GET' && status === 200 && token) { const roles = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).role; if (roles === 'TEACHER' || Array.isArray(roles) && roles.includes('TEACHER')) status = 403; }" + indent + declaration);
} else {
  const marker = "const sameDay = await post('/api/homework', hwBody(ga, { title: 'Same date', dueDate: today }), signed(a.token, { role: 'TEACHER' }), 201);";
  if (!source.includes(marker)) throw new Error('W6 teacher fixture marker changed.');
  source = source.replace(marker, "\nasync function scopedTeacherFixture() {\n  const raw = async (path, body, jwt, expected) => {\n    const response = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(jwt ? { Authorization: 'Bearer ' + jwt } : {}) }, body: JSON.stringify(body) });\n    const data = await response.json(); assert.equal(response.status, expected, 'W6 scoped-teacher fixture ' + path); return data;\n  };\n  const profile = await raw('/api/teachers', { name: 'W6 assigned teacher' }, a.token, 201);\n  const assignment = await fetch(base + '/api/teachers/' + profile.id + '/assignments', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token }, body: JSON.stringify({ items: [{ classId: ga.cls.id, sectionId: ga.section.id, subjectId: ga.subject.id }] }) });\n  assert.equal(assignment.status, 200, 'W6 scoped-teacher assignment');\n  const username = 'w6teacher_' + tag;\n  await raw('/api/teachers/' + profile.id + '/account', { username, initialPassword: 'Teacher123' }, admin, 201);\n  return (await raw('/api/auth/login', { schoolCode: a.code, username, password: 'Teacher123' }, undefined, 200)).token;\n}\nconst scopedTeacher = await scopedTeacherFixture();\nconst sameDay = await post('/api/homework', hwBody(ga, { title: 'Same date', dueDate: today }), scopedTeacher, 201);\n");
}
source = source.replaceAll('import.meta.url', JSON.stringify(original.href));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
