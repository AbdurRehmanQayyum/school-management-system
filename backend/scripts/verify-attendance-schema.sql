\set ON_ERROR_STOP on
-- Read-only invariants plus a rolled-back duplicate INSERT, for a disposable DB.
DO $$
DECLARE
    actual_constraint text;
BEGIN
    ASSERT (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'attendance' AND table_type = 'BASE TABLE') = 1, 'Exactly one Attendance table';
    ASSERT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'attendance' AND table_name = 'StudentAttendance' AND column_name = 'Date' AND data_type = 'date'), 'DateOnly uses date';
    ASSERT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'attendance' AND table_name = 'StudentAttendance' AND column_name = 'Note' AND character_maximum_length = 200 AND is_nullable = 'YES'), 'Nullable note has max length 200';
    ASSERT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'attendance' AND indexname = 'UX_StudentAttendance_School_Student_Date' AND indexdef LIKE 'CREATE UNIQUE INDEX%'), 'Unique school/student/date index';
    ASSERT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'attendance' AND indexname = 'IX_StudentAttendance_School_Class_Section_Date' AND indexdef LIKE '%("SchoolId", "ClassId", "SectionId", "Date")%'), 'Day/group query index';
    ASSERT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'attendance."StudentAttendance"'::regclass AND conname = 'FK_StudentAttendance_AspNetUsers_MarkedByUserId' AND confdeltype = 'n'), 'Deleting a marker sets the FK null';
    ASSERT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'attendance."StudentAttendance"'::regclass AND conname = 'FK_StudentAttendance_Student_StudentId' AND confdeltype = 'c'), 'Student FK matches W1 attendance cascade';
    ASSERT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'attendance."StudentAttendance"'::regclass AND conname = 'FK_StudentAttendance_Class_ClassId' AND confdeltype = 'r'), 'Class snapshot deletion is restricted';
    ASSERT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'attendance."StudentAttendance"'::regclass AND conname = 'FK_StudentAttendance_Section_SectionId' AND confdeltype = 'r'), 'Section snapshot deletion is restricted';
    ASSERT NOT EXISTS (SELECT 1 FROM attendance."StudentAttendance" GROUP BY "SchoolId", "StudentId", "Date" HAVING count(*) > 1), 'Concurrent marks created no duplicates';
    ASSERT NOT EXISTS (SELECT 1 FROM attendance."StudentAttendance" WHERE "Status" NOT IN ('PRESENT', 'ABSENT', 'LEAVE', 'LATE')), 'All persisted statuses are valid';
    ASSERT NOT EXISTS (SELECT 1 FROM attendance."StudentAttendance" WHERE "Date" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date), 'No future attendance';
    ASSERT NOT EXISTS (SELECT 1 FROM attendance."StudentAttendance" WHERE "MarkedAt" IS NULL OR "CreatedAt" IS NULL OR "UpdatedAt" IS NULL OR "UpdatedAt" < "CreatedAt"), 'Mark and audit timestamps are populated';
    ASSERT NOT EXISTS (
        SELECT 1 FROM attendance."StudentAttendance" a
        JOIN "Student" s ON s."Id" = a."StudentId" JOIN "Campus" sc ON sc."Id" = s."CampusId"
        JOIN "Class" c ON c."Id" = a."ClassId" JOIN "Campus" cc ON cc."Id" = c."CampusId"
        JOIN "Section" section ON section."Id" = a."SectionId"
        LEFT JOIN "AspNetUsers" u ON u."Id" = a."MarkedByUserId"
        WHERE sc."SchoolId" <> a."SchoolId" OR cc."SchoolId" <> a."SchoolId" OR section."ClassId" <> a."ClassId" OR u."SchoolId" <> a."SchoolId"
    ), 'Every FK belongs to the attendance school and snapshot group';
    ASSERT EXISTS (SELECT 1 FROM attendance."StudentAttendance"), 'Integration fixtures contain real attendance';
    BEGIN
        INSERT INTO attendance."StudentAttendance" ("Id", "SchoolId", "StudentId", "ClassId", "SectionId", "Date", "Status", "MarkedByUserId", "MarkedAt", "Note", "CreatedAt", "UpdatedAt")
        SELECT 'duplicate-test-' || "Id", "SchoolId", "StudentId", "ClassId", "SectionId", "Date", "Status", "MarkedByUserId", "MarkedAt", "Note", "CreatedAt", "UpdatedAt" FROM attendance."StudentAttendance" LIMIT 1;
        RAISE EXCEPTION 'Duplicate student-day was accepted';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS actual_constraint = CONSTRAINT_NAME;
        ASSERT actual_constraint = 'UX_StudentAttendance_School_Student_Date', 'The requested unique index rejects duplicate rows';
    END;
END $$;
SELECT 'PASS: 16 Attendance schema/data assertions; 0 failures.' AS result;
