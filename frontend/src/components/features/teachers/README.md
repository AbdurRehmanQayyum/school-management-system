# W7 Teachers frontend

Staff manage profiles and replace-all assignment sets at /dashboard/teachers. Only SUPER_ADMIN and ADMIN can manage linked teacher accounts. Account creation and password reset reuse W6's one-time password dialog; credential mutations have zero cache retention and are reset after consumption.

Teachers use /teacher, with separate attendance, marks, homework and announcements pages. Role redirects run in the proxy and server layouts. Browser requests use /api/backend/teaching; its method/path allowlist forwards only documented teaching operations through the existing JWT api-client. Teacher queries have their own cache keys.

Contract decisions:

- The backend offers no teacher exam picker. The teacher opens an exam-subject ID supplied by the office. The loaded sheet must match the selected assigned class and subject. Backend marks authorization covers that class subject across sections.
- Teachers may create and edit homework. DELETE is forbidden by the backend, so this workspace has no homework delete control.
- Assignment choices are effective assignments only: session-independent rows or rows linked to the active session returned by auth/me. The staff session selector offers All sessions and the current active session, retaining existing historical links when editing. No session-list endpoint is invented.
- Attendance reuses the W3 matrix and a scoped variant of its editor. Marks uses a scoped variant of W4's editor and its existing validation, formatting and lock banner. Homework uses W6 validation and responsive dialogs. Existing print components are unchanged.

Verification commands (against a migrated, seeded disposable API and isolated production frontend):

    node src/components/features/teachers/verify-w1.mjs
    npx playwright test tests/fees.spec.ts tests/attendance.spec.ts tests/exams.spec.ts tests/finance.spec.ts tests/portal.spec.ts tests/teachers.spec.ts tests/teachers-live.spec.ts
    npm run typecheck
    npm run build
    npm run format:check

The W1 adapter preserves all 119 original assertions and updates only completed-module placeholder descriptions. The W7 suite includes scoped UI fixtures plus real staff management, teacher login and end-to-end teacher persistence checks. Test role claims use the established development-only regression convention; production authorization remains enforced by the API.
