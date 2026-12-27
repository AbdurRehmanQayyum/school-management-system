import {
  test,
  expect,
  type Page,
  type BrowserContext,
  type APIRequestContext,
  type Route,
} from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { encode } from "next-auth/jwt";
import {
  homeForRole,
  roleRedirect,
  canUseBackendPath,
  canManageTeacherAccounts,
  isStaffRole,
} from "../src/components/features/attendance/roles";
import type { TeacherMe } from "../src/types/teachers";
const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const today = new Date().toISOString().slice(0, 10),
  stamp = today + "T00:00:00Z";
type Auth = {
  token: string;
  user: { id: string; username: string; schoolId: string; schoolName: string };
};
let teacherAuth: Auth, staffAuth: Auth, parentAuth: Auth;
const paged = (items: unknown[], total = items.length) => ({
  items,
  total,
  page: 1,
  pageSize: 20,
});
const profile = {
  id: "t",
  name: "Ayesha Teacher",
  fatherName: null,
  phone: "03001234567",
  email: null,
  designation: "Science Teacher",
  qualification: "B.Ed.",
  joiningDate: "2026-04-01",
  salary: 35000.25,
  isActive: true,
  createdAt: stamp,
  updatedAt: stamp,
};
const assignment = (
  id: string,
  classId: string,
  className: string,
  sectionId: string,
  sectionName: string,
  subjectId: string,
  subjectName: string,
  sessionId: string | null = null,
) => ({
  id,
  teacherId: "t",
  classId,
  className,
  sectionId,
  sectionName,
  subjectId,
  subjectName,
  isClassTeacher: id === "a1",
  sessionId,
  createdAt: stamp,
  updatedAt: stamp,
});
const assignments = [
  assignment("a1", "c1", "Class One", "s1", "A", "eng", "English"),
  assignment("a2", "c1", "Class One", "s2", "B", "math", "Math"),
  assignment("a3", "c2", "Class Two", "s3", "C", "science", "Science"),
  assignment(
    "old",
    "c9",
    "Historical class",
    "s9",
    "Z",
    "old",
    "Old subject",
    "inactive",
  ),
];
const me: TeacherMe = {
  teacher: profile,
  assignments,
  activeSession: { id: "current", name: "2026-27" },
};
const student = {
  studentId: "student1",
  admissionNo: "T-001",
  name: "Sana Student",
  rollNo: 7,
  fatherName: "Ali Guardian",
  phone: "03007654321",
  classId: "c1",
  className: "Class One",
  sectionId: "s1",
  sectionName: "A",
};
const sheet = {
  class: { id: "c1", name: "Class One" },
  section: { id: "s1", name: "A" },
  date: today,
  students: [
    {
      studentId: student.studentId,
      name: student.name,
      rollNo: 7,
      status: null,
      note: null,
      isMarked: false,
    },
  ],
};
const marks = {
  examSubjectId: "exam-subject",
  exam: {
    id: "exam",
    title: "Midterm",
    status: "ONGOING",
    sessionName: "2026-27",
  },
  class: { id: "c1", name: "Class One" },
  subject: { id: "eng", name: "English" },
  totalMarks: 100,
  passingMarks: 40,
  students: [{ ...student, marks: null, isAbsent: false, remarks: null }],
};
const notices = [
  {
    id: "n1",
    title: "School notice",
    body: "Office update",
    classId: null,
    publishedAt: stamp,
  },
  {
    id: "n2",
    title: "Class notice",
    body: "Bring your notebook",
    classId: "c1",
    publishedAt: stamp,
  },
];
async function cookie(context: BrowserContext, auth: Auth, role: string) {
  const source = readFileSync(".env.local", "utf8"),
    secret =
      process.env.AUTH_SECRET ??
      source
        .split(/\r?\n/)
        .find((s) => s.startsWith("AUTH_SECRET="))!
        .slice(12)
        .replace(/^["']|["']$/g, "");
  const value = await encode({
    secret,
    salt: "authjs.session-token",
    maxAge: 3600,
    token: {
      sub: auth.user.id,
      username: auth.user.username,
      schoolId: auth.user.schoolId,
      schoolName: auth.user.schoolName,
      role,
      mustChangePassword: false,
      backendToken: auth.token,
      backendExpiresAt: Math.floor(Date.now() / 1000) + 3600,
    },
  });
  await context.addCookies([
    {
      name: "authjs.session-token",
      value,
      url: base,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}
async function login(
  page: Page,
  username = "teacher1",
  password = "teacher123",
) {
  await page.goto("/login");
  await page.getByLabel("School code", { exact: true }).fill("DEMO");
  await page.getByLabel(/^Username\s*\*?$/).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Sign in to your school", exact: true })
    .click();
  await expect(page).toHaveURL(
    username.startsWith("teacher")
      ? /\/teacher$/
      : username.startsWith("parent")
        ? /\/portal$/
        : /\/dashboard$/,
  );
}
async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function options(page: Page, label: string, values: string[]) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await expect(page.getByRole("option")).toHaveText(values);
  await page.keyboard.press("Escape");
}
type Override = (path: string, route: Route) => Promise<boolean>;
async function mockTeaching(page: Page, override?: Override) {
  const calls: string[] = [],
    writes: { path: string; body: Record<string, unknown> }[] = [];
  let homework: Record<string, unknown>[] = [];
  await page.route("**/api/backend/**", async (route) => {
    const u = new URL(route.request().url()),
      path = u.pathname.replace("/api/backend", "");
    calls.push(path);
    if (override && (await override(path, route))) return;
    let data: unknown = null;
    if (!path.startsWith("/teaching/")) {
      await route.abort();
      return;
    }
    if (route.request().method() !== "GET") {
      const body = route.request().postDataJSON();
      writes.push({ path, body });
      if (path === "/teaching/homework") {
        homework = [{ ...body, id: "h1", createdAt: stamp, updatedAt: stamp }];
        data = homework[0];
      } else if (path === "/teaching/homework/h1") {
        homework = [{ ...homework[0], ...body }];
        data = homework[0];
      } else data = { saved: 1, updated: 0 };
    } else if (path === "/teaching/me") data = me;
    else if (path === "/teaching/students") data = paged([student], 21);
    else if (path === "/teaching/attendance/sheet") data = sheet;
    else if (path === "/teaching/attendance/grid")
      data = {
        class: sheet.class,
        section: sheet.section,
        year: 2026,
        month: 12,
        days: [{ day: 1, date: "2026-12-01", isMarked: true }],
        students: [
          {
            ...student,
            statuses: { "1": "PRESENT" },
            totals: {
              present: 1,
              absent: 0,
              leave: 0,
              late: 0,
              markedDays: 1,
              percentage: 100,
            },
            percentage: 100,
          },
        ],
      };
    else if (path.includes("/marks")) data = marks;
    else if (path === "/teaching/homework") data = paged(homework);
    else if (path === "/teaching/announcements") data = paged(notices);
    await route.fulfill({
      status: data ? 200 : 404,
      json: data ?? { status: 404, title: "Not found" },
    });
  });
  return { calls, writes };
}
async function teacherPage(
  page: Page,
  context: BrowserContext,
  path: string,
  override?: Override,
) {
  await cookie(context, teacherAuth, "TEACHER");
  const state = await mockTeaching(page, override);
  await page.goto(path);
  return state;
}
test.beforeAll(async ({ request }) => {
  for (const [username, password, set] of [
    ["teacher1", "teacher123", (a: Auth) => (teacherAuth = a)],
    ["admin", "admin12345", (a: Auth) => (staffAuth = a)],
    ["parent1", "parent123", (a: Auth) => (parentAuth = a)],
  ] as const) {
    const r = await request.post(backend + "/api/auth/login", {
      data: { schoolCode: "DEMO", username, password },
    });
    expect(r.ok(), await r.text()).toBeTruthy();
    set(await r.json());
  }
});
test("W7 role destinations, account policy and backend path boundaries", () => {
  for (const [role, path] of [
    ["TEACHER", "/teacher"],
    ["PARENT", "/portal"],
    ["PRINCIPAL", "/dashboard"],
    ["ADMIN", "/dashboard"],
    ["SUPER_ADMIN", "/dashboard"],
  ]) {
    expect(homeForRole(role)).toBe(path);
    for (const other of [
      "/teacher/marks",
      "/portal/bills",
      "/dashboard/finance",
    ])
      if (!other.startsWith(path + "/"))
        expect(roleRedirect(role, other)).toBe(path);
  }
  expect(isStaffRole("TEACHER")).toBeFalsy();
  expect(canManageTeacherAccounts("PRINCIPAL")).toBeFalsy();
  for (const role of ["ADMIN", "SUPER_ADMIN"])
    expect(canManageTeacherAccounts(role)).toBeTruthy();
  for (const path of [
    "/fees/bills",
    "/finance/summary",
    "/students",
    "/teachers",
    "/parents",
    "/portal/overview",
  ])
    expect(canUseBackendPath("TEACHER", path)).toBeFalsy();
  for (const path of [
    "/teachers/me",
    "/teachers/me/students",
    "/attendance/mark",
    "/exams/x/marks",
    "/homework",
    "/announcements",
  ])
    expect(canUseBackendPath("TEACHER", path)).toBeTruthy();
});
test("teacher1 login lands in the separate teacher workspace", async ({
  page,
}) => {
  await login(page);
  await expect(
    page.getByRole("navigation", { name: "Teacher navigation" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "My Classes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "School sidebar" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /View roster for/ }).first(),
  ).toBeVisible();
});
test("teacher2 uses the same role destination", async ({ page }) => {
  await login(page, "teacher2");
  await expect(
    page.getByRole("heading", { name: "My Classes", exact: true }),
  ).toBeVisible();
});
test("staff and parent cross-area URLs bounce to their own home", async ({
  browser,
}) => {
  for (const [auth, role, url] of [
    [staffAuth, "PRINCIPAL", "/dashboard"],
    [parentAuth, "PARENT", "/portal"],
  ] as const) {
    const context = await browser.newContext({ baseURL: base });
    try {
      await cookie(context, auth, role);
      const page = await context.newPage();
      for (const path of ["/teacher", "/teacher/marks", "/teacher/homework"]) {
        await page.goto(path);
        await expect(page).toHaveURL(base + url);
      }
    } finally {
      await context.close();
    }
  }
});
test("teacher dashboard and parent URLs bounce before staff requests", async ({
  page,
  context,
}) => {
  await cookie(context, teacherAuth, "TEACHER");
  const state = await mockTeaching(page);
  for (const path of [
    "/dashboard",
    "/dashboard/teachers",
    "/dashboard/fees/bills",
    "/dashboard/finance",
    "/portal/bills",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/teacher$/);
  }
  expect(state.calls.every((p) => p.startsWith("/teaching/"))).toBeTruthy();
});
test("teacher BFF denies administration, homework deletion and announcement writes", async ({
  page,
  context,
}) => {
  await cookie(context, teacherAuth, "TEACHER");
  for (const path of [
    "/api/backend/teachers",
    "/api/backend/teachers/options",
    "/api/backend/parents",
    "/api/backend/students",
    "/api/backend/finance/reports/summary",
  ]) {
    const r = await page.request.get(path);
    expect(r.status()).toBe(403);
  }
  for (const [path, method] of [
    ["/api/backend/teaching/homework/h", "DELETE"],
    ["/api/backend/teaching/announcements", "POST"],
  ]) {
    const r = await page.request.fetch(path, {
      method,
      headers: { Origin: base },
      data: {},
    });
    expect(r.status()).toBe(405);
  }
});
test("assignment cards show subjects, homeroom, roster count and readonly students", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher");
  await expect(page.getByText("Ayesha Teacher", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Science Teacher", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Class Teacher", { exact: true })).toHaveCount(1);
  await expect(page.getByText("21 students", { exact: true })).toHaveCount(3);
  await expect(page.getByText("Historical class")).toHaveCount(0);
  await page
    .getByRole("button", { name: "View roster for Class One A", exact: true })
    .click();
  const d = page.getByRole("dialog");
  await expect(
    d.getByRole("cell", { name: "Ali Guardian", exact: true }),
  ).toBeVisible();
  await expect(
    d.getByRole("cell", { name: "03007654321", exact: true }),
  ).toBeVisible();
  await expect(d.getByRole("button", { name: /Edit|Delete/ })).toHaveCount(0);
  await d.getByRole("button", { name: "Next", exact: true }).click();
  await expect
    .poll(() => state.calls.filter((p) => p === "/teaching/students").length)
    .toBeGreaterThan(3);
});
test("missing assignments render a useful empty state", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher", async (p, r) => {
    if (p !== "/teaching/me") return false;
    await r.fulfill({ json: { ...me, assignments: [] } });
    return true;
  });
  await expect(
    page.getByRole("heading", {
      name: "No assignments yet — contact your admin",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /View roster/ })).toHaveCount(
    0,
  );
});
test("teacher errors retain server detail with retry", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher/announcements", async (p, r) => {
    if (p !== "/teaching/announcements") return false;
    await r.fulfill({
      status: 403,
      json: {
        status: 403,
        title: "Forbidden",
        detail: "Your teacher account is inactive.",
      },
    });
    return true;
  });
  await expect(
    page.locator("#teacher-content").getByRole("alert"),
  ).toContainText("Your teacher account is inactive.");
  await expect(page.getByRole("button", { name: /Try again/ })).toBeVisible();
});
test("attendance selectors only offer effective assigned class sections", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher/attendance");
  await expect(
    page.getByRole("button", { name: "Mark all Present", exact: true }),
  ).toBeVisible();
  await options(page, "Class", ["Class One", "Class Two"]);
  await options(page, "Section", ["A", "B"]);
  await select(page, "Class", "Class Two");
  await options(page, "Section", ["C"]);
});
test("attendance saves keyboard status and notes, mark-all-present and rejects future dates", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/attendance");
  await page
    .getByRole("button", { name: "Mark all Present", exact: true })
    .click();
  const row = page.getByRole("row", { name: /Sana Student/ });
  await row.focus();
  await page.keyboard.press("a");
  await expect(
    page.getByRole("button", { name: "Absent for Sana Student", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Note for Sana Student", { exact: true })
    .fill("Called home");
  await page
    .getByRole("button", { name: "Save attendance", exact: true })
    .click();
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0].body).toMatchObject({
    classId: "c1",
    sectionId: "s1",
    entries: [{ studentId: "student1", status: "ABSENT", note: "Called home" }],
  });
  await page.getByLabel("Attendance date", { exact: true }).fill("2099-01-01");
  await expect(
    page.getByText("Choose today or a past date.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save attendance", exact: true }),
  ).toHaveCount(0);
});
test("monthly grid uses only teaching endpoint and W3 matrix", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/attendance");
  await page.getByRole("button", { name: "Monthly grid", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Monthly attendance matrix" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toContainText("Sana Student");
  expect(state.calls).toContain("/teaching/attendance/grid");
  expect(state.calls.every((p) => p.startsWith("/teaching/"))).toBeTruthy();
});
test("marks class-section-subject selectors cannot offer unassigned triples", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/marks");
  await expect(
    page.getByLabel("Exam subject ID", { exact: true }),
  ).toBeVisible();
  await options(page, "Class", ["Class One", "Class Two"]);
  await options(page, "Section", ["A", "B"]);
  await options(page, "Subject", ["English"]);
  await select(page, "Section", "B");
  await options(page, "Subject", ["Math"]);
  await select(page, "Class", "Class Two");
  await options(page, "Section", ["C"]);
  await options(page, "Subject", ["Science"]);
  expect(state.calls).not.toContain("/exams");
});
async function openMarks(page: Page) {
  await page
    .getByLabel("Exam subject ID", { exact: true })
    .fill("exam-subject");
  await page
    .getByRole("button", { name: "Open marks sheet", exact: true })
    .click();
  await expect(
    page.getByRole("spinbutton", {
      name: "Marks for Sana Student",
      exact: true,
    }),
  ).toBeVisible();
}
test("assigned marks validate maximum and save absent as zero with W4 grid", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/marks");
  await openMarks(page);
  await page
    .getByRole("spinbutton", { name: "Marks for Sana Student", exact: true })
    .fill("101");
  await expect(
    page.getByRole("button", { name: "Save marks", exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Absent Sana Student", { exact: true }).check();
  await expect(
    page.getByRole("spinbutton", {
      name: "Marks for Sana Student",
      exact: true,
    }),
  ).toHaveValue("0.00");
  await expect(
    page.getByRole("spinbutton", {
      name: "Marks for Sana Student",
      exact: true,
    }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Save marks", exact: true }).click();
  await expect.poll(() => state.writes.length).toBe(1);
  expect(state.writes[0]).toMatchObject({
    path: "/teaching/exams/exam-subject/marks",
    body: {
      examSubjectId: "exam-subject",
      entries: [
        { studentId: "student1", marks: 0, isAbsent: true, remarks: null },
      ],
    },
  });
});
test("published marks show lock and prevent writes", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher/marks", async (p, r) => {
    if (!p.endsWith("/marks")) return false;
    await r.fulfill({
      json: { ...marks, exam: { ...marks.exam, status: "PUBLISHED" } },
    });
    return true;
  });
  await openMarks(page);
  await expect(
    page.getByText(/published.*locked|locked.*published/i).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save marks", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("spinbutton", {
      name: "Marks for Sana Student",
      exact: true,
    }),
  ).toBeDisabled();
});
test("forced marks scope violation displays the exact 403 detail inline and as toast", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher/marks", async (p, r) => {
    if (!p.endsWith("/marks") || r.request().method() !== "POST") return false;
    await r.fulfill({
      status: 403,
      json: {
        status: 403,
        title: "Forbidden",
        detail: "You are not assigned to this class and subject.",
      },
    });
    return true;
  });
  await openMarks(page);
  await page
    .getByRole("spinbutton", { name: "Marks for Sana Student", exact: true })
    .fill("85");
  await page.getByRole("button", { name: "Save marks", exact: true }).click();
  await expect(
    page.locator("#teacher-content").getByRole("alert"),
  ).toContainText("You are not assigned to this class and subject.");
  await expect(
    page
      .locator("[data-sonner-toast]")
      .filter({ hasText: "You are not assigned to this class and subject." }),
  ).toBeVisible();
});
test("a valid sheet for a different assigned combo is not editable under the wrong selection", async ({
  page,
  context,
}) => {
  await teacherPage(page, context, "/teacher/marks", async (p, r) => {
    if (!p.endsWith("/marks")) return false;
    await r.fulfill({
      json: { ...marks, subject: { id: "math", name: "Math" } },
    });
    return true;
  });
  await page
    .getByLabel("Exam subject ID", { exact: true })
    .fill("exam-subject");
  await page
    .getByRole("button", { name: "Open marks sheet", exact: true })
    .click();
  await expect(
    page.locator("#teacher-content").getByRole("alert"),
  ).toContainText("does not match");
  await expect(
    page.getByRole("button", { name: "Save marks", exact: true }),
  ).toHaveCount(0);
});
test("teacher homework validates dates and creates/edits only an assigned triple", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/homework");
  await expect(
    page.getByRole("heading", {
      name: "No homework for this assignment",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create homework", exact: true })
    .click();
  await select(page, "Class", "Class One");
  await select(page, "Section", "B");
  await options(page, "Subject", ["Math"]);
  await select(page, "Subject", "Math");
  await page.getByLabel(/^Title\s*\*?$/).fill("Teacher practice");
  await page.getByLabel(/^Description\s*\*?$/).fill("Read the chapter");
  await page.getByLabel(/^Assigned date\s*\*?$/).fill("2026-12-10");
  await page.getByLabel(/^Due date\s*\*?$/).fill("2026-12-09");
  await page
    .getByRole("button", { name: "Save homework", exact: true })
    .click();
  await expect(
    page.getByText("Due date must be on or after assigned date.", {
      exact: true,
    }),
  ).toBeVisible();
  expect(state.writes).toHaveLength(0);
  await page.getByLabel(/^Due date\s*\*?$/).fill("2026-12-10");
  await page
    .getByRole("button", { name: "Save homework", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.writes[0].body).toMatchObject({
    classId: "c1",
    sectionId: "s2",
    subjectId: "math",
  });
  await page
    .getByRole("button", { name: "Edit Teacher practice", exact: true })
    .click();
  await page.getByLabel(/^Title\s*\*?$/).fill("Corrected practice");
  await page
    .getByRole("button", { name: "Save homework", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Corrected practice", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Overdue", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Delete/ })).toHaveCount(0);
});
test("announcements are readonly with whole-school and assigned-class chips", async ({
  page,
  context,
}) => {
  const state = await teacherPage(page, context, "/teacher/announcements");
  await expect(
    page.getByRole("heading", { name: "School notice", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Whole school", { exact: true })).toBeVisible();
  await expect(page.getByText("Class One", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Create|Edit|Delete/ }),
  ).toHaveCount(0);
  expect(state.writes).toHaveLength(0);
});
test("all teacher pages fit mobile with touch-sized navigation and no staff requests", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const state = await teacherPage(page, context, "/teacher");
  for (const path of [
    "/teacher",
    "/teacher/attendance",
    "/teacher/marks",
    "/teacher/homework",
    "/teacher/announcements",
  ]) {
    await page.goto(path);
    await expect(page.locator("#teacher-content h1")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBeTruthy();
    const heights = await page
      .getByRole("navigation", { name: "Teacher navigation" })
      .getByRole("link")
      .evaluateAll((nodes) =>
        nodes.map((n) => n.getBoundingClientRect().height),
      );
    expect(heights.every((h) => h >= 44)).toBeTruthy();
  }
  expect(errors).toEqual([]);
  expect(state.calls.every((p) => p.startsWith("/teaching/"))).toBeTruthy();
  await page.screenshot({
    path: "../backend/.verification/teachers-mobile.png",
    fullPage: true,
  });
});

test.describe("W7 staff management", () => {
  let auth: Auth,
    adminToken: string,
    classId: string,
    sectionId: string,
    subjectId: string,
    teacherId: string;
  async function api(
    request: APIRequestContext,
    path: string,
    method = "GET",
    data?: unknown,
  ) {
    const r = await request.fetch(backend + "/api" + path, {
      method,
      data,
      headers: { Authorization: "Bearer " + (adminToken || auth?.token || "") },
    });
    expect(r.ok(), method + " " + path + " " + (await r.text())).toBeTruthy();
    return r.json();
  }
  test.beforeAll(async ({ request }) => {
    auth = await api(request, "/auth/setup", "POST", {
      school: { name: "W7 UI School", code: "W7UI_" + Date.now() },
      campusName: "Main",
      principal: {
        name: "Principal",
        username: "admin",
        password: "W7Ui12345",
      },
      session: {
        name: "2026-27",
        startDate: "2026-04-01",
        endDate: "2027-03-31",
      },
    });
    const secret =
      process.env.Jwt__Secret ??
      JSON.parse(
        readFileSync(
          "../backend/src/SchoolManagement.Api/appsettings.Development.json",
          "utf8",
        ),
      ).Jwt.Secret;
    const [header, payload] = auth.token.split("."),
      body = Buffer.from(
        JSON.stringify({
          ...JSON.parse(Buffer.from(payload, "base64url").toString()),
          role: ["PRINCIPAL", "ADMIN"],
        }),
      ).toString("base64url"),
      unsigned = header + "." + body;
    adminToken =
      unsigned +
      "." +
      createHmac("sha256", secret).update(unsigned).digest("base64url");
    const campus = (await api(request, "/campuses")).items[0];
    classId = (
      await api(request, "/classes", "POST", {
        campusId: campus.id,
        name: "Class One",
        level: 1,
      })
    ).id;
    sectionId = (
      await api(request, "/sections", "POST", { classId, name: "A" })
    ).id;
    subjectId = (
      await api(request, "/subjects", "POST", { classId, name: "English" })
    ).id;
    teacherId = (
      await api(request, "/teachers", "POST", {
        name: "Assignment Teacher",
        designation: "Senior Teacher",
        isActive: true,
      })
    ).id;
  });
  const adminSession = (context: BrowserContext) =>
    cookie(context, { ...auth, token: adminToken }, "ADMIN");
  test("staff Teachers page supports validated create, edit, filters and confirmed delete", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await page.goto("/dashboard/teachers");
    await expect(
      page.getByRole("row", { name: /Assignment Teacher/ }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Create teacher", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Save teacher", exact: true })
      .click();
    await expect(
      page.getByText("Enter a name.", { exact: true }),
    ).toBeVisible();
    await page.getByLabel(/^Name\s*\*?$/).fill("Temporary Teacher");
    await page.getByLabel("Designation", { exact: true }).fill("Lecturer");
    await page.getByLabel("Salary (Rs)", { exact: true }).fill("35000.251");
    await page
      .getByRole("button", { name: "Save teacher", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      "two decimal places",
    );
    await page.getByLabel("Salary (Rs)", { exact: true }).fill("35000.25");
    await page.getByLabel("Joining date", { exact: true }).fill("2026-12-10");
    await page
      .getByRole("button", { name: "Save teacher", exact: true })
      .click();
    await expect(
      page.getByRole("row", { name: /Temporary Teacher/ }),
    ).toContainText("10 Dec 2026");
    await expect(
      page.getByRole("row", { name: /Temporary Teacher/ }),
    ).toContainText("35,000.25");
    await page
      .getByRole("button", { name: "Edit Temporary Teacher", exact: true })
      .click();
    await page.getByLabel(/^Name\s*\*?$/).fill("Updated Teacher");
    await page.getByLabel("Active", { exact: true }).uncheck();
    await page
      .getByRole("button", { name: "Save teacher", exact: true })
      .click();
    await expect(
      page.getByRole("row", { name: /Updated Teacher/ }),
    ).toContainText("Inactive");
    await select(page, "Teacher activity", "Inactive");
    await page.getByLabel("Search teachers", { exact: true }).fill("Updated");
    await expect(
      page.getByRole("row", { name: /Updated Teacher/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: /Assignment Teacher/ }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Delete Updated Teacher", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete teacher", exact: true })
      .click();
    await expect(
      page.getByRole("row", { name: /Updated Teacher/ }),
    ).toHaveCount(0);
  });
  test("assignments editor replaces the entire set, supports session and clears with empty list", async ({
    page,
    context,
    request,
  }) => {
    await adminSession(context);
    await page.goto("/dashboard/teachers");
    await page
      .getByRole("button", {
        name: "Assignments for Assignment Teacher",
        exact: true,
      })
      .click();
    await expect(
      page.getByText(/Save replaces the whole assignment set/),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Add assignment", exact: true })
      .click();
    await select(page, "Class for assignment 1", "Class One");
    await select(page, "Section for assignment 1", "A");
    await select(page, "Subject for assignment 1", "English");
    await select(page, "Session for assignment 1", "2026-27");
    await page.getByLabel("Class teacher", { exact: true }).check();
    await page
      .getByRole("button", { name: "Save assignments", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const rows = await api(request, "/teachers/" + teacherId + "/assignments");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      classId,
      sectionId,
      subjectId,
      isClassTeacher: true,
    });
    expect(rows[0].sessionId).toBeTruthy();
    await page
      .getByRole("button", {
        name: "Assignments for Assignment Teacher",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Remove assignment 1", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Save assignments", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(
      await api(request, "/teachers/" + teacherId + "/assignments"),
    ).toEqual([]);
  });
  test("homeroom conflict 409 detail is preserved inline and toasted", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await page.route("**/api/backend/teachers/*/assignments", async (r) => {
      if (r.request().method() === "PUT")
        await r.fulfill({
          status: 409,
          json: {
            status: 409,
            title: "Conflict",
            detail: "Another teacher already has this homeroom.",
          },
        });
      else await r.fulfill({ json: [] });
    });
    await page.goto("/dashboard/teachers");
    await page
      .getByRole("button", {
        name: "Assignments for Assignment Teacher",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Save assignments", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      "Another teacher already has this homeroom.",
    );
    await expect(
      page
        .locator("[data-sonner-toast]")
        .filter({ hasText: "Another teacher already has this homeroom." }),
    ).toBeVisible();
  });
  test("ADMIN account credentials show once, copy, never echo later; reset and activity commands work", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/dashboard/teachers");
    await page
      .getByRole("button", {
        name: "Account for Assignment Teacher",
        exact: true,
      })
      .click();
    await page.getByLabel(/^Username\s*\*?$/).fill("teacher.w7");
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    const first = await page
      .getByLabel("Temporary password", { exact: true })
      .inputValue();
    expect(first.length).toBeGreaterThan(20);
    await expect(page.getByText(/Shown only once/).last()).toBeVisible();
    await page
      .getByRole("button", { name: "Copy password", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(first);
    await page
      .getByRole("button", { name: "I have stored it", exact: true })
      .click();
    await expect(
      page.getByLabel("Temporary password", { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "Account for Assignment Teacher",
        exact: true,
      })
      .click();
    await expect(page.getByText("teacher.w7", { exact: true })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(first);
    await page
      .getByRole("button", { name: "Reset password", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Continue", exact: true })
      .click();
    const second = await page
      .getByLabel("Temporary password", { exact: true })
      .inputValue();
    expect(second).not.toBe(first);
    await page
      .getByRole("button", { name: "I have stored it", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: "Account for Assignment Teacher",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Deactivate", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Continue", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Activate", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Activate", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Continue", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Deactivate", exact: true }),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText(second);
  });
  test("PRINCIPAL manages profiles and assignments but cannot see or call account controls", async ({
    page,
    context,
  }) => {
    await cookie(context, auth, "PRINCIPAL");
    await page.goto("/dashboard/teachers");
    await expect(
      page.getByRole("button", {
        name: "Edit Assignment Teacher",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Assignments for Assignment Teacher",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Account for/ })).toHaveCount(
      0,
    );
    const response = await page.request.get(
      "/api/backend/teachers/" + teacherId + "/account",
    );
    expect(response.status()).toBe(403);
  });
  test("teacher account writes reject foreign origin", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    const response = await page.request.post(
      "/api/backend/teachers/" + teacherId + "/reset-password",
      { headers: { Origin: "https://other.invalid" } },
    );
    expect(response.status()).toBe(403);
    expect(await response.json()).toMatchObject({
      title: "Invalid request origin.",
    });
  });
});
