\set ON_ERROR_STOP on
DO $$
DECLARE actual integer; missing text;
BEGIN
    SELECT count(*) INTO actual FROM information_schema.tables WHERE table_schema='fees' AND table_type='BASE TABLE';
    IF actual <> 7 THEN RAISE EXCEPTION 'Expected seven Fees tables, got %', actual; END IF;
    SELECT string_agg(expected.name, ', ') INTO missing
    FROM (VALUES ('FeeHead'),('StudentFeePlan'),('FeeBill'),('FeeBillItem'),('Payment'),('PaymentAllocation'),('FeeCounter')) expected(name)
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables t WHERE t.table_schema='fees' AND t.table_name=expected.name);
    IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing fee tables: %', missing; END IF;
    SELECT count(*) INTO actual FROM information_schema.columns WHERE table_schema='fees' AND data_type='numeric';
    IF actual <> 11 THEN RAISE EXCEPTION 'Expected 11 decimal-money columns, got %', actual; END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='fees' AND data_type='numeric' AND (numeric_precision<>18 OR numeric_scale<>2))
        THEN RAISE EXCEPTION 'Money is not decimal(18,2)'; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='fees' AND tablename='FeeBill' AND indexdef LIKE '%UNIQUE%' AND indexdef LIKE '%MONTHLY%' AND indexdef LIKE '%Year%' AND indexdef LIKE '%Month%')
        THEN RAISE EXCEPTION 'Missing filtered monthly uniqueness'; END IF;
    IF EXISTS (SELECT 1 FROM fees."FeeBill" WHERE "PaidAmount">"NetAmount" OR "NetAmount"<0 OR "GrossAmount"-"DiscountAmount"<>"NetAmount")
        THEN RAISE EXCEPTION 'Invalid bill monetary invariant'; END IF;
    IF EXISTS (SELECT 1 FROM fees."Payment" p LEFT JOIN fees."PaymentAllocation" a ON a."PaymentId"=p."Id" GROUP BY p."Id",p."Amount" HAVING COALESCE(sum(a."Amount"),0)<>p."Amount")
        THEN RAISE EXCEPTION 'Payment allocation sum mismatch'; END IF;
    IF EXISTS (SELECT 1 FROM fees."FeeBill" b LEFT JOIN fees."PaymentAllocation" a ON a."BillId"=b."Id" GROUP BY b."Id",b."PaidAmount" HAVING COALESCE(sum(a."Amount"),0)<>b."PaidAmount")
        THEN RAISE EXCEPTION 'Bill paid amount differs from allocations'; END IF;
    IF EXISTS (SELECT 1 FROM fees."PaymentAllocation" a JOIN fees."Payment" p ON p."Id"=a."PaymentId" JOIN fees."FeeBill" b ON b."Id"=a."BillId" WHERE p."SchoolId"<>b."SchoolId" OR p."StudentId"<>b."StudentId")
        THEN RAISE EXCEPTION 'Cross-tenant/student allocation'; END IF;
    IF EXISTS (SELECT 1 FROM information_schema.referential_constraints WHERE constraint_schema='fees' AND constraint_name LIKE 'FK_PaymentAllocation_%' AND delete_rule<>'RESTRICT')
        THEN RAISE EXCEPTION 'Allocation relationships must restrict deletes'; END IF;
    IF EXISTS (SELECT 1 FROM fees."FeeCounter" c WHERE c."CounterType"='BILL' AND c."CurrentValue"<>(SELECT count(*) FROM fees."FeeBill" b WHERE b."SchoolId"=c."SchoolId"))
        THEN RAISE EXCEPTION 'Bill counter has gaps or does not match committed bills'; END IF;
    IF EXISTS (SELECT 1 FROM fees."FeeCounter" c WHERE c."CounterType"='RECEIPT' AND c."CurrentValue"<>(SELECT count(*) FROM fees."Payment" p WHERE p."SchoolId"=c."SchoolId"))
        THEN RAISE EXCEPTION 'Receipt counter has gaps or does not match committed payments'; END IF;
    RAISE NOTICE 'PASS: 7 fee tables, 11 decimal(18,2) columns, filtered uniqueness, allocation/balance/tenant invariants, restrictive allocations and gap-free counters.';
END $$;
