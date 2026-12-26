import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';

const args = ['-h', '127.0.0.1', '-p', '55432', '-U', 'postgres', '-d', 'school_management_teachers_verify', '-At', '-v', 'ON_ERROR_STOP=1'];
const query = sql => execFileSync('E:/PostgreSQL/bin/psql.exe', [...args, '-c', sql], { encoding: 'utf8' }).trim();
let passed = 0;
const equal = (a, b, message) => { assert.deepEqual(a, b, message); passed++; };
equal(query('SELECT current_database()'), 'school_management_teachers_verify', 'Only the disposable database is accessed');
equal(query("SELECT count(*) FROM information_schema.tables WHERE table_schema='teachers'"), '2', 'Exactly two teachers tables');
equal(query("SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('Teacher','TeacherAssignment')"), '2', 'W1 legacy stubs remain intact');
equal(query('SELECT count(*) FROM teachers."Teacher" t JOIN "School" s ON s."Id"=t."SchoolId" WHERE s."Code"=\'DEMO\''), '5', 'Five demo profiles');
equal(query('SELECT count(*) FROM teachers."TeacherAssignment" t JOIN "School" s ON s."Id"=t."SchoolId" WHERE s."Code"=\'DEMO\''), '50', 'Every demo section/subject is covered');
equal(query('SELECT count(*) FROM teachers."TeacherAssignment" t JOIN "School" s ON s."Id"=t."SchoolId" WHERE s."Code"=\'DEMO\' AND t."IsClassTeacher"'), '10', 'Ten demo homeroom assignments');
equal(query('SELECT count(*) FROM "AspNetRoles" WHERE "Name"=\'TEACHER\''), '1', 'TEACHER role is seeded once as data');
equal(query('SELECT count(*) FROM "AspNetUsers" u JOIN "School" s ON s."Id"=u."SchoolId" JOIN teachers."Teacher" t ON t."Id"=u."TeacherId" AND t."SchoolId"=u."SchoolId" WHERE s."Code"=\'DEMO\' AND u."NormalizedUserName" IN (\'TEACHER1\',\'TEACHER2\') AND NOT u."MustChangePassword"'), '2', 'Demo account links are same-school and real');
equal(query("SELECT count(*) FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE c.relname='UX_TeacherAssignment_ClassTeacher' AND i.indisunique AND i.indpred IS NOT NULL"), '1', 'Partial unique index protects homeroom assignment');
const normalize = text => text.replace(/^\\(?:un)?restrict .*\r?\n/gm, '');
const before = normalize(readFileSync(new URL('../.verification/teachers-schema-before.sql', import.meta.url), 'utf8'));
const after = normalize(readFileSync(new URL('../.verification/teachers-schema-after.sql', import.meta.url), 'utf8'));
const oldFk = 'ADD CONSTRAINT "FK_AspNetUsers_Teacher_TeacherId" FOREIGN KEY ("TeacherId") REFERENCES public.';
assert.equal(before.split(oldFk).length, 2);
equal(after, before.replace(oldFk, oldFk.replace('public.', 'teachers.')), 'Every prior schema is unchanged except exactly the approved FK target');
const snapshotSql = "SELECT json_build_object(\n'profiles',(SELECT json_agg(t ORDER BY t.\"Id\") FROM teachers.\"Teacher\" t),\n'assignments',(SELECT json_agg(t ORDER BY t.\"Id\") FROM teachers.\"TeacherAssignment\" t),\n'users',(SELECT json_agg(t ORDER BY t.\"Id\") FROM \"AspNetUsers\" t),\n'roles',(SELECT json_agg(t ORDER BY t.\"Id\") FROM \"AspNetRoles\" t),\n'userRoles',(SELECT json_agg(t ORDER BY t.\"UserId\",t.\"RoleId\") FROM \"AspNetUserRoles\" t))";
const initial = query(snapshotSql);
const log = execFileSync('dotnet', ['run', '--project', 'src/SchoolManagement.Api', '--configuration', 'Release', '--no-build', '--no-launch-profile', '--', 'seed'], { cwd: new URL('..', import.meta.url), encoding: 'utf8', maxBuffer: 2 ** 22, env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ConnectionStrings__Default: 'Host=127.0.0.1;Port=55432;Database=school_management_teachers_verify;Username=postgres' } });
writeFileSync(new URL('../.verification/teachers-reseed.log', import.meta.url), log);
equal(query(snapshotSql), initial, 'Repeat seed preserves every profile, assignment, credential, role and timestamp');
// W1 exposes no session mutation route. This disposable-only fixture probes an
// inactive session, restoring it even when an assertion fails.
const identity = JSON.parse(query("SELECT json_build_object('id',u.\"Id\",'schoolId',u.\"SchoolId\",'sessionId',a.\"SessionId\",'classId',a.\"ClassId\",'sectionId',a.\"SectionId\")\nFROM \"AspNetUsers\" u JOIN \"School\" s ON s.\"Id\"=u.\"SchoolId\"\nJOIN teachers.\"TeacherAssignment\" a ON a.\"TeacherId\"=u.\"TeacherId\" AND a.\"SchoolId\"=u.\"SchoolId\"\nWHERE s.\"Code\" LIKE 'TCHA_%' AND u.\"NormalizedUserName\"='TEACHERA' AND a.\"SessionId\" IS NOT NULL\nORDER BY u.\"CreatedAt\" DESC LIMIT 1"));
for (const key of ['id', 'schoolId', 'sessionId', 'classId', 'sectionId']) assert.match(identity[key], /^[a-f0-9]{32}$/);
const secret = process.env.Jwt__Secret ?? JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json', import.meta.url), 'utf8')).Jwt.Secret;
const claims = { sub: identity.id, schoolId: identity.schoolId, role: 'TEACHER', username: 'teacherA', iss: 'SchoolManagement.Api', aud: 'SchoolManagement.Client', exp: Math.floor(Date.now()/1000)+600 };
const unsigned = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url') + '.' + Buffer.from(JSON.stringify(claims)).toString('base64url');
const token = unsigned + '.' + createHmac('sha256', secret).update(unsigned).digest('base64url');
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
const path = '/api/teachers/me/students?classId=' + identity.classId + '&sectionId=' + identity.sectionId;
const headers = { Authorization: 'Bearer ' + token };
equal((await fetch(base + path, { headers })).status, 200, 'Active-session assignment authorizes access');
try {
  query('UPDATE "AcademicSession" SET "IsActive"=false WHERE "Id"=\'' + identity.sessionId + '\' AND "SchoolId"=\'' + identity.schoolId + '\'');
  equal((await fetch(base + path, { headers })).status, 403, 'Inactive-session assignment cannot authorize access');
  const me = await (await fetch(base + '/api/teachers/me', { headers })).json();
  const global = me.assignments.find(row => row.sessionId === null);
  equal((await fetch(base + '/api/teachers/me/students?classId=' + global.classId + '&sectionId=' + global.sectionId, { headers })).status, 200, 'Null-session assignment remains effective');
} finally {
  query('UPDATE "AcademicSession" SET "IsActive"=true WHERE "Id"=\'' + identity.sessionId + '\' AND "SchoolId"=\'' + identity.schoolId + '\'');
}
equal(query(snapshotSql), initial, 'Scope probe preserves teacher and Identity data');
console.log('PASS: ' + passed + ' Teachers database/schema/idempotence assertions; 0 failures.');
