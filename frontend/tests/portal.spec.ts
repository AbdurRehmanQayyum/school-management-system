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
  homeworkSchema,
  homeworkRangeSchema,
} from "../src/components/features/homework/validation";
import { announcementSchema } from "../src/components/features/announcements/validation";
import { parentSchema } from "../src/components/features/parents/validation";
import { homeworkBucket } from "../src/components/features/homework/format";
import {
  canManageParents,
  canManageSchoolWork,
  canUseBackendPath,
  homeForRole,
  roleRedirect,
} from "../src/components/features/attendance/roles";

const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
const today = new Date().toISOString().slice(0, 10);
const day = (offset: number) =>
  new Date(new Date(today + "T00:00:00Z").getTime() + offset * 86400000)
    .toISOString()
    .slice(0, 10);
const child = {
  studentId: "child-a",
  admissionNo: "A-001",
  name: "Ayesha Ali",
  fatherName: "Ali Akram",
  phone: null,
  classId: "class-a",
  className: "Class 1",
  sectionId: "section-a",
  sectionName: "A",
  rollNo: 7,
};
const exam = {
  id: "exam-a",
  examTypeId: "type",
  examTypeName: "Midterm",
  title: "Ayesha's Midterm",
  startDate: "2026-12-10",
  endDate: null,
  status: "PUBLISHED",
  createdAt: today + "T00:00:00Z",
  updatedAt: today + "T00:00:00Z",
  sessionName: "2026-27",
};
const card = {
  sessionName: "2026-27",
  student: child,
  exam,
  subjects: [
    {
      subject: { id: "english", name: "English" },
      totalMarks: 100,
      passingMarks: 40,
      marksObtained: 85,
      isAbsent: false,
      percentage: 85,
      grade: "A",
      isPassed: true,
      remarks: "Good progress",
    },
    {
      subject: { id: "math", name: "Math" },
      totalMarks: 100,
      passingMarks: 40,
      marksObtained: 80,
      isAbsent: false,
      percentage: 80,
      grade: "A",
      isPassed: true,
      remarks: null,
    },
  ],
  totals: {
    obtained: 165,
    possible: 200,
    percentage: 82.5,
    grade: "A",
    position: 2,
    classSize: 6,
  },
  absentCount: 0,
  unenteredCount: 0,
};
const overview = {
  student: child,
  attendancePercentage: 90,
  outstandingFees: 3000,
  latestReportCard: {
    examId: exam.id,
    examTitle: exam.title,
    percentage: 82.5,
    grade: "A",
    position: 2,
    classSize: 6,
  },
};
const billStudent = {
  id: child.studentId,
  admissionNo: child.admissionNo,
  name: child.name,
  fatherName: child.fatherName,
  classId: child.classId,
  className: child.className,
  sectionId: child.sectionId,
  sectionName: child.sectionName,
};
const bill = {
  id: "bill-a",
  billNo: "A-B-0001",
  student: billStudent,
  frequency: "MONTHLY",
  year: 2026,
  month: 12,
  dueDate: "2026-12-10",
  status: "PARTIALLY_PAID",
  grossAmount: 4000,
  discountAmount: 0,
  netAmount: 4000,
  paidAmount: 1000,
  createdAt: today + "T00:00:00Z",
  updatedAt: today + "T00:00:00Z",
};
const billDetail = {
  bill,
  items: [
    {
      id: "item",
      feeHeadId: "head",
      headName: "Tuition",
      headCode: "TUITION",
      amount: 4000,
      discountAmount: 0,
      netAmount: 4000,
    },
  ],
  allocations: [
    {
      paymentId: "payment",
      receiptNo: "A-R-0001",
      amount: 1000,
      paidAt: "2026-12-10T10:00:00Z",
      method: "CASH",
    },
  ],
};
const totals = {
  present: 17,
  absent: 1,
  leave: 1,
  late: 1,
  markedDays: 20,
  percentage: 90,
};
const attendance = {
  student: child,
  year: Number(today.slice(0, 4)),
  month: Number(today.slice(5, 7)),
  totals,
  percentage: 90,
};
const notices = [
  {
    id: "notice-school",
    title: "School office hours",
    body: "Please visit reception between nine and two.",
    classId: null,
    publishedAt: today + "T12:00:00Z",
    createdAt: today + "T12:00:00Z",
    updatedAt: today + "T12:00:00Z",
    createdByUserId: "admin",
  },
  {
    id: "notice-class",
    title: "Class notebook reminder",
    body: "Bring the English notebook on Monday.",
    classId: child.classId,
    publishedAt: today + "T11:00:00Z",
    createdAt: today + "T11:00:00Z",
    updatedAt: today + "T11:00:00Z",
    createdByUserId: "admin",
  },
  {
    id: "notice-third",
    title: "Sports morning",
    body: "Bring a water bottle.",
    classId: null,
    publishedAt: today + "T10:00:00Z",
    createdAt: today + "T10:00:00Z",
    updatedAt: today + "T10:00:00Z",
    createdByUserId: "admin",
  },
  {
    id: "notice-fourth",
    title: "Fourth notice",
    body: "Later notice.",
    classId: null,
    publishedAt: today + "T09:00:00Z",
    createdAt: today + "T09:00:00Z",
    updatedAt: today + "T09:00:00Z",
    createdByUserId: "admin",
  },
];
const assignments = [
  {
    id: "overdue",
    title: "Past English work",
    subjectId: "english",
    assignedDate: day(-4),
    dueDate: day(-1),
    description: "Read the first chapter carefully.",
  },
  {
    id: "today",
    title: "Today's Math work",
    subjectId: "math",
    assignedDate: today,
    dueDate: today,
    description: "Complete ten addition problems.",
  },
  {
    id: "upcoming",
    title: "Upcoming English work",
    subjectId: "english",
    assignedDate: today,
    dueDate: day(3),
    description: "Write a short story.",
  },
].map((item) => ({
  ...item,
  classId: child.classId,
  sectionId: child.sectionId,
  createdByUserId: "admin",
  createdAt: today + "T00:00:00Z",
  updatedAt: today + "T00:00:00Z",
}));
const paged = (
  items: unknown[],
  page = 1,
  pageSize = 10,
  total = items.length,
) => ({ items, total, page, pageSize });
async function login(
  page: Page,
  username = "parent1",
  password = "parent123",
  code = "DEMO",
) {
  await page.goto("/login");
  await page.getByLabel("School code", { exact: true }).fill(code);
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Sign in to your school", exact: true })
    .click();
  await expect(page).toHaveURL(
    username.startsWith("parent") ? /\/portal$/ : /\/dashboard$/,
  );
}
async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
type Override = (path: string, route: Route) => Promise<boolean>;
async function mockPortal(page: Page, override?: Override) {
  const requested: string[] = [],
    staff: string[] = [];
  await page.route("**/api/backend/**", async (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname.replace("/api/backend", "");
    requested.push(path + url.search);
    if (!path.startsWith("/portal/")) {
      staff.push(path);
      await route.abort();
      return;
    }
    if (override && (await override(path, route))) return;
    const data =
      path === "/portal/overview"
        ? overview
        : path === "/portal/bills"
          ? paged([bill])
          : path.startsWith("/portal/bills/")
            ? billDetail
            : path === "/portal/attendance"
              ? attendance
              : path === "/portal/report-cards"
                ? paged([card])
                : path.startsWith("/portal/report-cards/")
                  ? card
                  : path === "/portal/homework"
                    ? paged(assignments, 1, 20)
                    : path === "/portal/announcements"
                      ? paged(notices)
                      : null;
    await route.fulfill({
      status: data ? 200 : 404,
      json: data ?? { title: "Not found", status: 404 },
    });
  });
  return { requested, staff };
}
function envValue(name: string) {
  if (process.env[name]) return process.env[name]!;
  const text = readFileSync(".env.local", "utf8");
  const value =
    text
      .split(/\r?\n/)
      .find((line) => line.startsWith(name + "="))
      ?.slice(name.length + 1) ?? "";
  return value.replace(/^["']|["']$/g, "");
}
async function sessionCookie(
  context: BrowserContext,
  auth: {
    token: string;
    user: {
      id: string;
      username: string;
      schoolId: string;
      schoolName: string;
    };
  },
  role: string,
  mustChangePassword = false,
) {
  const cookie = await encode({
    secret: envValue("AUTH_SECRET"),
    salt: "authjs.session-token",
    maxAge: 3600,
    token: {
      sub: auth.user.id,
      username: auth.user.username,
      schoolId: auth.user.schoolId,
      schoolName: auth.user.schoolName,
      role,
      mustChangePassword,
      backendToken: auth.token,
      backendExpiresAt: Math.floor(Date.now() / 1000) + 3600,
    },
  });
  await context.addCookies([
    {
      name: "authjs.session-token",
      value: cookie,
      url: process.env.E2E_BASE_URL ?? "http://localhost:3000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test("W6 validates homework dates and field lengths without imposing a future-date prohibition", () => {
  const valid = {
    classId: "c",
    sectionId: "s",
    subjectId: "x",
    title: "Work",
    description: "Read",
    assignedDate: "2026-12-10",
    dueDate: "2026-12-10",
  };
  expect(homeworkSchema.safeParse(valid).success).toBeTruthy();
  for (const patch of [
    { dueDate: "2026-12-09" },
    { dueDate: "2026-02-30" },
    { title: "x".repeat(201) },
    { description: "x".repeat(2001) },
    { sectionId: "" },
  ])
    expect(
      homeworkSchema.safeParse({ ...valid, ...patch }).success,
    ).toBeFalsy();
  expect(
    homeworkSchema.safeParse({
      ...valid,
      assignedDate: "2099-01-01",
      dueDate: "2099-01-03",
    }).success,
  ).toBeTruthy();
  expect(
    homeworkRangeSchema.safeParse({ from: "2026-12-10", to: "2026-12-01" })
      .success,
  ).toBeFalsy();
  expect(
    announcementSchema.safeParse({
      title: "Notice",
      body: "x".repeat(4001),
      classId: "SCHOOL",
    }).success,
  ).toBeFalsy();
  expect(
    parentSchema.safeParse({
      studentId: "s",
      username: "father",
      displayName: "Father",
      initialPassword: "",
    }).success,
  ).toBeTruthy();
  expect(
    parentSchema.safeParse({
      studentId: "s",
      username: "father",
      displayName: "Father",
      initialPassword: "short",
    }).success,
  ).toBeFalsy();
});
test("W6 role helpers mirror exact backend staff and parent-account boundaries", () => {
  expect(homeForRole("PARENT")).toBe("/portal");
  expect(homeForRole("ADMIN")).toBe("/dashboard");
  expect(roleRedirect("PARENT", "/dashboard/finance")).toBe("/portal");
  expect(roleRedirect("PRINCIPAL", "/portal/bills")).toBe("/dashboard");
  for (const role of ["SUPER_ADMIN", "ADMIN", "PRINCIPAL", "TEACHER"])
    expect(canManageSchoolWork(role)).toBeTruthy();
  for (const role of ["PARENT", "STUDENT", undefined])
    expect(canManageSchoolWork(role)).toBeFalsy();
  for (const role of ["PRINCIPAL", "TEACHER", "PARENT"])
    expect(canManageParents(role)).toBeFalsy();
  expect(canManageParents("ADMIN")).toBeTruthy();
  expect(canManageParents("SUPER_ADMIN")).toBeTruthy();
  expect(canUseBackendPath("PARENT", "/portal/bills")).toBeTruthy();
  expect(canUseBackendPath("PARENT", "/settings")).toBeFalsy();
  expect(canUseBackendPath("ADMIN", "/portal/bills")).toBeFalsy();
});
test("W6 homework grouping is stable at UTC date boundaries", () => {
  expect(homeworkBucket("2026-12-09", "2026-12-10")).toBe("Overdue");
  expect(homeworkBucket("2026-12-10", "2026-12-10")).toBe("Today");
  expect(homeworkBucket("2026-12-11", "2026-12-10")).toBe("Upcoming");
});
test("parent login lands on a separate portal and redirects every staff dashboard URL", async ({
  page,
}) => {
  await login(page);
  await expect(
    page.getByRole("navigation", { name: "Parent portal", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "School sidebar" }),
  ).toHaveCount(0);
  for (const path of [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/homework",
    "/dashboard/finance/profit-loss",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/portal$/);
  }
  await page.goto("/");
  await expect(page).toHaveURL(/\/portal$/);
});
test("staff login keeps its destination and portal routes redirect to dashboard", async ({
  page,
}) => {
  await login(page, "admin", "admin12345");
  for (const path of [
    "/portal",
    "/portal/bills",
    "/portal/report-cards/exam",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  const response = await page.request.get("/api/backend/portal/overview");
  expect(response.status()).toBe(403);
});
test("parent tokens cannot use old or new staff BFF routes", async ({
  page,
}) => {
  await login(page);
  for (const path of [
    "/students",
    "/classes",
    "/settings",
    "/fees/bills",
    "/attendance/absentees",
    "/exams",
    "/finance/reports/profit-loss?year=2026",
    "/homework",
    "/announcements",
    "/parents",
  ]) {
    expect((await page.request.get("/api/backend" + path)).status(), path).toBe(
      403,
    );
  }
});
test("portal overview renders linked-child metrics, only three notice previews and no staff shell", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await expect(
    page.getByRole("heading", { name: child.name, exact: true }),
  ).toBeVisible();
  await expect(page.getByText("90%", { exact: true })).toBeVisible();
  await expect(page.getByText("Rs 3,000.00", { exact: true })).toHaveClass(
    /text-destructive/,
  );
  await expect(page.getByText("2nd of 6", { exact: true })).toBeVisible();
  await expect(page.getByText("Fourth notice", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Bob Otherchild")).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toHaveCount(0);
  expect(calls.staff).toEqual([]);
});
test("portal bills and bill details are read-only W2 shapes with child-only payment history", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await page.goto("/portal/bills");
  await expect(page.getByText("Partially paid", { exact: true })).toBeVisible();
  await expect(page.getByText("December 2026")).toBeVisible();
  await page.getByRole("link", { name: /A-B-0001/ }).click();
  await expect(
    page.getByRole("heading", { name: "Bill details" }),
  ).toBeVisible();
  await expect(page.getByText("Tuition", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A-R-0001" })).toBeVisible();
  for (const name of [
    "Print",
    "Waive bill",
    "Record payment",
    "Edit",
    "Delete",
  ])
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(
      0,
    );
  expect(calls.staff).toEqual([]);
  expect(
    calls.requested.some((path) => path.startsWith("/portal/bills/bill-a")),
  ).toBeTruthy();
});
test("portal attendance renders API summary and changes month without inventing calendar marks", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await page.goto("/portal/attendance");
  await expect(
    page.getByRole("region", { name: "Monthly attendance summary" }),
  ).toContainText("20 marked days");
  await expect(page.getByText("17", { exact: true })).toBeVisible();
  await expect(page.getByText("La", { exact: true })).toBeVisible();
  await expect(
    page.getByText("individual daily marks are not available here", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByLabel("Month", { exact: true }).fill("2024-02");
  await expect
    .poll(() =>
      calls.requested.some((path) => path.includes("year=2024&month=2")),
    )
    .toBeTruthy();
  expect(calls.staff).toEqual([]);
});
test("portal published report view reuses W4 card rendering with sessionName and ordinal ranking", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await page.goto("/portal/report-cards");
  await page.getByRole("link", { name: /Ayesha's Midterm/ }).click();
  const sheet = page.getByRole("article", {
    name: "Report card for Ayesha Ali",
  });
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("2026-27");
  await expect(sheet).toContainText("English");
  await expect(sheet).toContainText("82.50%");
  await expect(sheet).toContainText("2nd");
  await expect(page.getByRole("button", { name: /Print/ })).toHaveCount(0);
  expect(calls.staff).toEqual([]);
});
test("portal homework groups overdue, today and upcoming, expands instructions and filters assigned range", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await page.goto("/portal/homework");
  for (const name of [
    "Overdue homework",
    "Today homework",
    "Upcoming homework",
  ])
    await expect(page.getByRole("region", { name })).toBeVisible();
  await expect(
    page.getByText("Read the first chapter carefully.", { exact: true }),
  ).not.toBeVisible();
  await page.getByText("Past English work", { exact: true }).click();
  await expect(
    page.getByText("Read the first chapter carefully.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Overdue homework" }),
  ).toContainText("English");
  await page.getByLabel("Assigned from", { exact: true }).fill("2026-12-01");
  await page.getByLabel("Assigned to", { exact: true }).fill("2026-12-10");
  await page.getByRole("button", { name: "Apply range" }).click();
  await expect
    .poll(() =>
      calls.requested.some((path) =>
        path.includes("from=2026-12-01&to=2026-12-10"),
      ),
    )
    .toBeTruthy();
  expect(calls.staff).toEqual([]);
});
test("portal announcements show whole-school and linked-class chips and expandable bodies", async ({
  page,
}) => {
  const calls = await mockPortal(page);
  await login(page);
  await page.goto("/portal/announcements");
  await expect(
    page.getByText("Whole school", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("Class 1", { exact: true })).toBeVisible();
  await page.getByRole("heading", { name: "Class notebook reminder" }).click();
  await expect(
    page.getByText("Bring the English notebook on Monday."),
  ).toBeVisible();
  expect(calls.staff).toEqual([]);
});
test("portal paging sends page numbers only and cannot add child overrides", async ({
  page,
}) => {
  const calls = await mockPortal(page, async (path, route) => {
    if (path !== "/portal/bills") return false;
    const second =
      new URL(route.request().url()).searchParams.get("page") === "2";
    await route.fulfill({
      json: paged(
        second ? [{ ...bill, id: "last", billNo: "A-B-0011" }] : [bill],
        second ? 2 : 1,
        10,
        11,
      ),
    });
    return true;
  });
  await login(page);
  await page.goto("/portal/bills");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("A-B-0011", { exact: true })).toBeVisible();
  expect(
    calls.requested.some(
      (path) => path.includes("studentId=") || path.includes("classId="),
    ),
  ).toBeFalsy();
  expect(calls.staff).toEqual([]);
});
test("portal empty states and RFC 7807 detail errors stay readable", async ({
  page,
}) => {
  let error = false;
  await mockPortal(page, async (path, route) => {
    if (path === "/portal/overview") {
      await route.fulfill({
        json: {
          ...overview,
          attendancePercentage: 0,
          outstandingFees: 0,
          latestReportCard: null,
        },
      });
      return true;
    }
    if (path === "/portal/homework" && error) {
      await route.fulfill({
        status: 503,
        contentType: "application/problem+json",
        json: {
          status: 503,
          title: "Unavailable",
          detail: "Please try after the school office reconnects.",
        },
      });
      return true;
    }
    if (
      [
        "/portal/bills",
        "/portal/report-cards",
        "/portal/homework",
        "/portal/announcements",
      ].includes(path)
    ) {
      await route.fulfill({ json: paged([]) });
      return true;
    }
    if (path === "/portal/attendance") {
      await route.fulfill({
        json: {
          ...attendance,
          totals: {
            present: 0,
            absent: 0,
            leave: 0,
            late: 0,
            markedDays: 0,
            percentage: 0,
          },
          percentage: 0,
        },
      });
      return true;
    }
    return false;
  });
  await login(page);
  await expect(
    page.getByText("No published report card yet", { exact: true }),
  ).toBeVisible();
  for (const [path, text] of [
    ["bills", "No bills yet"],
    ["report-cards", "No published report cards yet"],
    ["homework", "No homework in this range"],
    ["announcements", "No announcements yet"],
    ["attendance", "No attendance has been marked for this month."],
  ]) {
    await page.goto("/portal/" + path);
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  error = true;
  await page.goto("/portal/homework");
  await expect(page.getByRole("alert")).toContainText(
    "Please try after the school office reconnects.",
  );
});
test("portal 401 uses the existing expired-session redirect", async ({
  page,
}) => {
  await mockPortal(page, async (path, route) => {
    if (path !== "/portal/bills") return false;
    await route.fulfill({
      status: 401,
      contentType: "application/problem+json",
      json: { status: 401, title: "Session expired" },
    });
    return true;
  });
  await login(page);
  await page.goto("/portal/bills");
  await expect(page).toHaveURL(/\/login\?expired=1/);
});
test("all portal pages fit a phone viewport and tabs have 44px touch targets", async ({
  page,
}) => {
  const errors: string[] = [],
    calls = await mockPortal(page);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page);
  for (const suffix of [
    "",
    "/bills",
    "/bills/bill-a",
    "/attendance",
    "/report-cards",
    "/report-cards/exam-a",
    "/homework",
    "/announcements",
  ]) {
    await page.goto("/portal" + suffix);
    await expect(page.locator("#portal-content h1")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      )
      .toBeTruthy();
    const tabs = await page
      .getByRole("navigation", { name: "Parent portal", exact: true })
      .getByRole("link")
      .evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().height),
      );
    expect(tabs.every((height) => height >= 44)).toBeTruthy();
    await expect(
      page.getByRole("complementary", { name: "School sidebar" }),
    ).toHaveCount(0);
  }
  await page.screenshot({
    path: "../backend/.verification/portal-mobile.png",
    fullPage: true,
  });
  expect(calls.staff).toEqual([]);
  expect(errors).toEqual([]);
});

test.describe("W6 staff management", () => {
  let auth: {
      token: string;
      user: {
        id: string;
        username: string;
        schoolId: string;
        schoolName: string;
      };
    },
    code: string,
    adminToken: string,
    studentId: string;
  async function api(
    request: APIRequestContext,
    path: string,
    method = "GET",
    data?: unknown,
  ) {
    const response = await request.fetch(backend + "/api" + path, {
      method,
      data,
      headers: { Authorization: "Bearer " + (adminToken || auth?.token || "") },
    });
    expect(
      response.ok(),
      method + " " + path + " " + (await response.text()),
    ).toBeTruthy();
    return response.json();
  }
  test.beforeAll(async ({ request }) => {
    code = "W6UI_" + Date.now();
    auth = await api(request, "/auth/setup", "POST", {
      school: { name: "W6 UI School", code },
      campusName: "Main",
      principal: {
        name: "Principal",
        username: "admin",
        password: "W6Ui12345",
      },
      session: {
        name: "2026-27",
        startDate: "2026-04-01",
        endDate: "2027-03-31",
      },
    });
    // Established regression-harness convention: test-only signed role claims.
    const secret =
      process.env.Jwt__Secret ??
      JSON.parse(
        readFileSync(
          "../backend/src/SchoolManagement.Api/appsettings.Development.json",
          "utf8",
        ),
      ).Jwt.Secret;
    const [header, encoded] = auth.token.split("."),
      payload = Buffer.from(
        JSON.stringify({
          ...JSON.parse(Buffer.from(encoded, "base64url").toString()),
          role: ["PRINCIPAL", "ADMIN"],
        }),
      ).toString("base64url");
    const unsigned = header + "." + payload;
    adminToken =
      unsigned +
      "." +
      createHmac("sha256", secret).update(unsigned).digest("base64url");
    const campus = (await api(request, "/campuses")).items[0];
    const cls = await api(request, "/classes", "POST", {
      campusId: campus.id,
      name: "Class One",
      level: 1,
    });
    const section = await api(request, "/sections", "POST", {
      classId: cls.id,
      name: "A",
    });
    await api(request, "/subjects", "POST", {
      classId: cls.id,
      name: "English",
    });
    studentId = (
      await api(request, "/students", "POST", {
        campusId: campus.id,
        sectionId: section.id,
        admissionNo: "W6-001",
        name: "Sana W6",
        fatherName: "Guardian",
        rollNo: 9,
      })
    ).id;
    await api(request, "/parents", "POST", {
      studentId,
      username: "existing",
      displayName: "Existing Parent",
      initialPassword: "parent123",
    });
  });
  async function adminSession(context: BrowserContext) {
    await sessionCookie(context, { ...auth, token: adminToken }, "ADMIN");
  }
  test("homework validates inline and supports create, edit and delete with scoped chained selects", async ({
    page,
  }) => {
    await login(page, "admin", "W6Ui12345", code);
    await page.goto("/dashboard/homework");
    await page
      .getByRole("button", { name: "Create homework", exact: true })
      .click();
    await select(page, "Class", "Class One");
    await select(page, "Section", "A");
    await select(page, "Subject", "English");
    await page.getByLabel("Title", { exact: true }).fill("W6 practice");
    await page
      .getByLabel("Description", { exact: true })
      .fill("Practice ten words.");
    await page.getByLabel("Assigned date", { exact: true }).fill("2026-12-10");
    await page.getByLabel("Due date", { exact: true }).fill("2026-12-09");
    let writes = 0;
    page.on("request", (request) => {
      if (
        request.method() === "POST" &&
        new URL(request.url()).pathname === "/api/backend/homework"
      )
        writes++;
    });
    await page
      .getByRole("button", { name: "Save homework", exact: true })
      .click();
    await expect(
      page.getByText("Due date must be on or after assigned date.", {
        exact: true,
      }),
    ).toBeVisible();
    expect(writes).toBe(0);
    await page.getByLabel("Due date", { exact: true }).fill("2026-12-10");
    await page
      .getByRole("button", { name: "Save homework", exact: true })
      .click();
    await expect(
      page.getByText("Homework created", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Edit W6 practice", exact: true })
      .click();
    await page
      .getByLabel("Title", { exact: true })
      .fill("Corrected W6 practice");
    await page
      .getByRole("button", { name: "Save homework", exact: true })
      .click();
    await expect(
      page.getByText("Homework updated", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Delete Corrected W6 practice",
        exact: true,
      })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete homework", exact: true })
      .click();
    await expect(
      page.getByText("Homework deleted", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: /Corrected W6 practice/ }),
    ).toHaveCount(0);
  });
  test("announcements create whole-school notices, edit class scope and delete", async ({
    page,
  }) => {
    await login(page, "admin", "W6Ui12345", code);
    await page.goto("/dashboard/announcements");
    await page
      .getByRole("button", { name: "Create announcement", exact: true })
      .click();
    await page.getByLabel("Title", { exact: true }).fill("W6 school notice");
    await page.getByLabel("Body", { exact: true }).fill("School notice body.");
    await page
      .getByRole("button", { name: "Save announcement", exact: true })
      .click();
    await expect(
      page.getByRole("row", { name: /W6 school notice/ }),
    ).toContainText("Whole school");
    await page
      .getByRole("button", { name: "Edit W6 school notice", exact: true })
      .click();
    await select(page, "Announcement scope", "Class One");
    await page
      .getByRole("button", { name: "Save announcement", exact: true })
      .click();
    await expect(
      page.getByRole("row", { name: /W6 school notice/ }),
    ).toContainText("Class One");
    await page
      .getByRole("button", { name: "Delete W6 school notice", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete announcement", exact: true })
      .click();
    await expect(
      page.getByText("Announcement deleted", { exact: true }),
    ).toBeVisible();
  });
  test("ADMIN creates a parent, copies its one-time password and never sees it on later views", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/dashboard/parents");
    await expect(
      page.getByRole("link", { name: "Parent Accounts", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Create parent account", exact: true })
      .click();
    await page.getByLabel("Find student by name or roll").fill("9");
    await select(page, "Linked student", "Sana W6 · Class One / A · Roll 9");
    await page.getByLabel("Username", { exact: true }).fill("newfather");
    await page.getByLabel("Display name", { exact: true }).fill("New Father");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Create parent account", exact: true })
      .click();
    const secret = await page
      .getByLabel("Temporary password", { exact: true })
      .inputValue();
    expect(secret.length).toBeGreaterThan(20);
    await expect(
      page
        .getByText("Shown only once — store it now.", { exact: false })
        .last(),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Copy password", exact: true })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      secret,
    );
    await page
      .getByRole("button", { name: "I have stored it", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(secret);
    await page.reload();
    await expect(page.getByRole("row", { name: /newfather/ })).toContainText(
      "Sana W6",
    );
    await expect(
      page.getByLabel("Temporary password", { exact: true }),
    ).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(secret);
    const list = await page.request.get("/api/backend/parents");
    expect(await list.text()).not.toContain(secret);
  });
  test("reset uses the copy fallback, closes the credential, and activation lifecycle updates the table", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: undefined,
        configurable: true,
      });
      document.execCommand = (command: string) => {
        document.documentElement.dataset.copyCommand = command;
        return command === "copy";
      };
    });
    await page.goto("/dashboard/parents");
    const row = page.getByRole("row", { name: /existing Existing Parent/ });
    await row
      .getByRole("button", { name: "Reset password", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Reset password", exact: true })
      .click();
    await expect(
      page.getByLabel("Temporary password", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Copy password", exact: true })
      .click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-copy-command",
      "copy",
    );
    await page.getByRole("button", { name: "I have stored it" }).click();
    await row.getByRole("button", { name: "Deactivate", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Deactivate parent" })
      .click();
    await expect(row).toContainText("Inactive");
    await row.getByRole("button", { name: "Activate", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Activate parent" })
      .click();
    await expect(row.getByText("Active", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Temporary password")).toHaveCount(0);
  });
  test("duplicate username is inline and a wrong-school 404 detail becomes a toast", async ({
    page,
    context,
  }) => {
    await adminSession(context);
    await page.goto("/dashboard/parents");
    await page
      .getByRole("button", { name: "Create parent account", exact: true })
      .click();
    await select(page, "Linked student", "Sana W6 · Class One / A · Roll 9");
    await page.getByLabel("Username", { exact: true }).fill("existing");
    await page
      .getByLabel("Display name", { exact: true })
      .fill("Duplicate Parent");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Create parent account", exact: true })
      .click();
    await expect(page.locator("#parent-username-error")).toContainText(
      /already taken|already in use/i,
    );
    await page.route("**/api/backend/parents", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 404,
        contentType: "application/problem+json",
        json: {
          status: 404,
          title: "Not found",
          detail: "The linked student is unavailable in your school.",
        },
      });
    });
    await page.getByLabel("Username", { exact: true }).fill("missingstudent");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Create parent account", exact: true })
      .click();
    await expect(
      page.locator("[data-sonner-toast]").filter({
        hasText: "The linked student is unavailable in your school.",
      }),
    ).toBeVisible();
  });
  test("PRINCIPAL sees homework and announcements but neither parent navigation nor parent requests", async ({
    page,
  }) => {
    await login(page, "admin", "W6Ui12345", code);
    await expect(
      page.getByRole("link", { name: "Homework", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Announcements", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Parent Accounts", exact: true }),
    ).toHaveCount(0);
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/api/backend/parents"))
        requests.push(request.url());
    });
    await page.goto("/dashboard/parents");
    await expect(
      page.getByRole("heading", { name: "Access restricted" }),
    ).toBeVisible();
    expect(requests).toEqual([]);
    expect((await page.request.get("/api/backend/parents")).status()).toBe(403);
  });
});
test("temporary-password parent sessions retain their flag inside the separate layout", async ({
  page,
  request,
  context,
}) => {
  const response = await request.post(backend + "/api/auth/login", {
    data: { schoolCode: "DEMO", username: "parent1", password: "parent123" },
  });
  expect(response.ok()).toBeTruthy();
  const auth = await response.json();
  await sessionCookie(context, auth, "PARENT", true);
  const calls = await mockPortal(page);
  await page.goto("/portal");
  await expect(
    page.getByRole("status").filter({ hasText: "temporary password" }),
  ).toBeVisible();
  expect(calls.staff).toEqual([]);
});
