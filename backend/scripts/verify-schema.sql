\set ON_ERROR_STOP on

-- Read-only catalog checks against a migrated PostgreSQL database.
DO $$
DECLARE
    missing text;
    actual integer;
BEGIN
    SELECT string_agg(expected.name, ', ') INTO missing
    FROM (VALUES ('School'), ('Campus'), ('AcademicSession'), ('Class'), ('Section'),
        ('Subject'), ('Student'), ('Teacher'), ('TeacherAssignment'),
        ('FeeHead'), ('FeeChallan'), ('FeeChallanItem'), ('Payment'), ('AttendanceSheet'),
        ('Attendance'), ('ExamType'), ('Exam'), ('MarksEntry'), ('SalaryPayment'),
        ('Expense'), ('Homework'), ('Notification'), ('AspNetUsers'), ('AspNetRoles'),
        ('AspNetUserRoles'), ('AspNetUserClaims'), ('AspNetRoleClaims'), ('AspNetUserLogins'), ('AspNetUserTokens')) AS expected(name)
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables t
        WHERE t.table_schema = 'public' AND t.table_name = expected.name);
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing tables: %', missing; END IF;

    SELECT count(*) INTO actual FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '__EFMigrationsHistory';
    IF actual <> 29 THEN RAISE EXCEPTION 'Expected 22 business + 7 Identity tables, got %', actual; END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'User')
        THEN RAISE EXCEPTION 'The old custom User table still exists'; END IF;

    SELECT count(*) INTO actual FROM information_schema.table_constraints
        WHERE table_schema = 'public' AND constraint_type = 'FOREIGN KEY';
    IF actual <> 46 THEN RAISE EXCEPTION 'Expected 40 business + 6 Identity relationships, got %', actual; END IF;

    SELECT count(*) INTO actual FROM pg_indexes
        WHERE schemaname = 'public' AND indexname LIKE 'IX_%' AND indexdef LIKE '%UNIQUE%';
    IF actual <> 22 THEN RAISE EXCEPTION 'Expected 22 unique business indexes, got %', actual; END IF;

    SELECT string_agg(expected.name, ', ') INTO missing
    FROM (VALUES ('IX_Student_Status'), ('IX_FeeChallan_Status'), ('IX_Expense_CampusId_Date'),
        ('IX_Homework_SectionId_AssignedDate'), ('IX_Notification_UserId_IsRead')) AS expected(name)
    WHERE NOT EXISTS (SELECT 1 FROM pg_indexes i WHERE i.schemaname = 'public' AND i.indexname = expected.name);
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing query indexes: %', missing; END IF;

    SELECT string_agg(c.table_name || '.' || c.column_name, ', ') INTO missing
    FROM information_schema.columns c
    WHERE c.table_schema = 'public'
      AND c.column_name IN ('FeeDueDay', 'LateFine', 'Salary', 'Amount', 'GrossAmount', 'Discount', 'NetAmount', 'MonthlyDiscount')
      AND c.data_type <> 'integer';
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Non-integer monetary fields: %', missing; END IF;

    SELECT count(*) INTO actual FROM information_schema.columns
        WHERE table_schema = 'public' AND data_type IN ('numeric', 'real', 'double precision', 'money');
    IF actual <> 0 THEN RAISE EXCEPTION 'Unexpected floating-point/money columns'; END IF;

    SELECT string_agg(expected.tbl || '.' || expected.col, ', ') INTO missing
    FROM (VALUES ('AcademicSession','StartDate'), ('AcademicSession','EndDate'), ('Student','DateOfBirth'),
        ('FeeChallan','Month'), ('FeeChallan','DueDate'), ('AttendanceSheet','Date'), ('Exam','HeldOn'),
        ('SalaryPayment','Month'), ('Expense','Date'), ('Homework','AssignedDate'), ('Homework','DueDate')) AS expected(tbl,col)
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema='public'
        AND c.table_name=expected.tbl AND c.column_name=expected.col AND c.data_type='date');
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Incorrect date-only columns: %', missing; END IF;

    SELECT string_agg(c.table_name || '.' || c.column_name, ', ') INTO missing
    FROM information_schema.columns c WHERE c.table_schema='public'
      AND c.column_name IN ('CreatedAt','UpdatedAt','AdmissionDate','JoiningDate','LastLoginAt','PaidAt','SubmittedAt')
      AND c.data_type <> 'timestamp with time zone';
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Incorrect UTC timestamp columns: %', missing; END IF;

    SELECT count(*) INTO actual FROM information_schema.referential_constraints
        WHERE constraint_schema='public' AND delete_rule='CASCADE';
    IF actual <> 36 THEN RAISE EXCEPTION 'Expected 36 cascading relationships, got %', actual; END IF;
    SELECT count(*) INTO actual FROM information_schema.referential_constraints
        WHERE constraint_schema='public' AND delete_rule='SET NULL';
    IF actual <> 7 THEN RAISE EXCEPTION 'Expected 7 nullable relationships, got %', actual; END IF;
    SELECT count(*) INTO actual FROM information_schema.referential_constraints
        WHERE constraint_schema='public' AND delete_rule='RESTRICT';
    IF actual <> 3 THEN RAISE EXCEPTION 'Expected 3 restricted relationships, got %', actual; END IF;
    SELECT string_agg(expected.name, ', ') INTO missing
    FROM (VALUES ('Id'), ('UserName'), ('NormalizedUserName'), ('Email'), ('NormalizedEmail'),
        ('EmailConfirmed'), ('PasswordHash'), ('SecurityStamp'), ('ConcurrencyStamp'), ('PhoneNumber'),
        ('PhoneNumberConfirmed'), ('TwoFactorEnabled'), ('LockoutEnd'), ('LockoutEnabled'), ('AccessFailedCount'),
        ('SchoolId'), ('TeacherId'), ('StudentId'), ('MustChangePassword'), ('IsActive'), ('LastLoginAt'), ('CreatedAt')) AS expected(name)
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema='public'
        AND c.table_name='AspNetUsers' AND c.column_name=expected.name);
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing Identity columns: %', missing; END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='AspNetUsers' AND column_name='Role')
        THEN RAISE EXCEPTION 'Role must be stored in Identity roles, not on AspNetUsers'; END IF;

    IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='UserNameIndex' AND indexdef LIKE '%UNIQUE%')
        THEN RAISE EXCEPTION 'Normalized usernames are still globally unique'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='AspNetUsers'
        AND indexdef LIKE '%UNIQUE%' AND indexdef LIKE '%("SchoolId", "NormalizedUserName")%')
        THEN RAISE EXCEPTION 'Missing per-school normalized username unique index'; END IF;

    -- Prove the database itself rejects a normalized duplicate in one school.
    -- The statement is rolled back by the exception block; no fixture persists.
    BEGIN
        INSERT INTO "AspNetUsers" ("Id", "UserName", "NormalizedUserName", "SchoolId", "EmailConfirmed",
            "PhoneNumberConfirmed", "TwoFactorEnabled", "LockoutEnabled", "AccessFailedCount")
        SELECT '__schema_username_probe__', "UserName", "NormalizedUserName", "SchoolId", false, false, false, true, 0
        FROM "AspNetUsers" ORDER BY "Id" LIMIT 1;
        RAISE EXCEPTION 'The database accepted a duplicate normalized username in one school';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;

    SELECT count(*) INTO actual FROM "AspNetRoles" WHERE "Name" IN ('PRINCIPAL','TEACHER','STUDENT');
    IF actual <> 3 OR (SELECT count(*) FROM "AspNetRoles") <> 3 THEN RAISE EXCEPTION 'Expected the three school roles'; END IF;
    SELECT count(*) INTO actual FROM "AspNetUserRoles" ur
        JOIN "AspNetUsers" u ON u."Id"=ur."UserId"
        JOIN "AspNetRoles" r ON r."Id"=ur."RoleId"
        JOIN "School" s ON s."Id"=u."SchoolId"
        WHERE s."Code"='DEMO' AND u."NormalizedUserName"='ADMIN' AND r."Name"='PRINCIPAL';
    IF actual <> 1 THEN RAISE EXCEPTION 'DEMO admin is not assigned to PRINCIPAL exactly once'; END IF;

    IF EXISTS (SELECT 1 FROM "AspNetUsers" WHERE "PasswordHash" LIKE '$2%')
        THEN RAISE EXCEPTION 'An old BCrypt password hash remains'; END IF;
    RAISE NOTICE 'PASS: 29 business/Identity tables, 46 relationships, tenant-scoped usernames, Identity columns/roles, integer rupees, date-only columns and UTC timestamps.';
END $$;

-- Optional strict check immediately after seeding a fresh database, before API
-- tests create their own schools/users: psql ... -v seed_only=true -f this.sql
\if :{?seed_only}
DO $$
BEGIN
    IF (SELECT count(*) FROM "AspNetUsers") <> 1 OR (SELECT count(*) FROM "AspNetUserRoles") <> 1
        THEN RAISE EXCEPTION 'Fresh seed must create exactly one principal and role assignment'; END IF;
END $$;
\endif
