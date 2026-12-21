import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// Run BEFORE the HTTP suites, on the fresh disposable DEMO database only.
const psql = process.env.PSQL ?? 'E:/PostgreSQL/bin/psql.exe';
const args = ['-h', '127.0.0.1', '-p', '55432', '-U', 'postgres', '-d', 'school_management_homework_verify', '-At', '-v', 'ON_ERROR_STOP=1'];
const query = sql => execFileSync(psql, [...args, '-c', sql], { encoding: 'utf8' }).trim();
let passed = 0;
const equal = (a, b, message) => { assert.deepEqual(a, b, message); passed++; };
equal(query("SELECT count(*) FROM information_schema.tables WHERE table_schema='homework'"), '2', 'Exactly two homework tables');
equal(query('SELECT count(*) FROM homework."Homework"'), '20', 'Twenty demo assignments');
equal(query('SELECT count(*) FROM homework."Announcement"'), '3', 'Three demo announcements');
equal(query(`SELECT count(*) FROM "AspNetRoles" WHERE "Name"='PARENT'`), '1', 'PARENT role seeded once');
equal(query(`SELECT count(*) FROM "AspNetUsers" u JOIN "AspNetUserRoles" ur ON ur."UserId"=u."Id" JOIN "AspNetRoles" r ON r."Id"=ur."RoleId" WHERE r."Name"='PARENT' AND u."StudentId" IS NOT NULL AND u."IsActive" AND NOT u."MustChangePassword"`), '3', 'Three demo linked parent accounts');
equal(query(`SELECT i.indisunique FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE c.relname='IX_AspNetUsers_StudentId'`), 'f', 'StudentId index is present and non-unique');
equal(query(`SELECT count(*) FROM homework."Homework" h WHERE NOT EXISTS(SELECT 1 FROM "Class" c JOIN "Campus" cp ON cp."Id"=c."CampusId" WHERE c."Id"=h."ClassId" AND cp."SchoolId"=h."SchoolId") OR NOT EXISTS(SELECT 1 FROM "Section" s WHERE s."Id"=h."SectionId" AND s."ClassId"=h."ClassId") OR NOT EXISTS(SELECT 1 FROM "Subject" s WHERE s."Id"=h."SubjectId" AND s."ClassId"=h."ClassId")`), '0', 'Demo assignments have same-school class/section/subject links');
const normalize = text => text.replace(/^\\(?:un)?restrict .*\r?\n/gm, '');
const beforeSchema = normalize(readFileSync(new URL('../.verification/homework-schema-before.sql', import.meta.url), 'utf8'));
const afterSchema = normalize(readFileSync(new URL('../.verification/homework-schema-after.sql', import.meta.url), 'utf8'));
equal(afterSchema, beforeSchema.replace('CREATE UNIQUE INDEX "IX_AspNetUsers_StudentId"', 'CREATE INDEX "IX_AspNetUsers_StudentId"'), 'All prior schemas unchanged except approved StudentId index uniqueness');
const snapshotSql = `SELECT json_build_object(
'homework',(SELECT json_agg(t ORDER BY t."Id") FROM homework."Homework" t),
'announcements',(SELECT json_agg(t ORDER BY t."Id") FROM homework."Announcement" t),
'users',(SELECT json_agg(t ORDER BY t."Id") FROM "AspNetUsers" t),
'roles',(SELECT json_agg(t ORDER BY t."Id") FROM "AspNetRoles" t),
'userRoles',(SELECT json_agg(t ORDER BY t."UserId",t."RoleId") FROM "AspNetUserRoles" t),
'claims',(SELECT json_agg(t ORDER BY t."Id") FROM "AspNetUserClaims" t)
)`;
const snapshot = query(snapshotSql);
const log = execFileSync('dotnet', ['run', '--project', 'src/SchoolManagement.Api', '--configuration', 'Release', '--no-build', '--no-launch-profile', '--', 'seed'], { cwd: new URL('..', import.meta.url), env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ConnectionStrings__Default: 'Host=127.0.0.1;Port=55432;Database=school_management_homework_verify;Username=postgres' }, encoding: 'utf8', maxBuffer: 2 ** 22 });
writeFileSync(new URL('../.verification/homework-reseed.log', import.meta.url), log);
equal(query(snapshotSql), snapshot, 'Repeat seed preserves every new row, account, password hash, claim, activity flag and audit timestamp');
console.log(`PASS: ${passed} W6 database/schema/idempotence assertions; 0 failures.`);
