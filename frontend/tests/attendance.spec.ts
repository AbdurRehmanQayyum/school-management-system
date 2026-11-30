import { readFileSync } from "node:fs";
import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import {
  canMarkAttendance,
  canViewAttendance,
} from "../src/components/features/attendance/roles";
import {
  keyStatus,
  percentageLabel,
  todayUTC,
} from "../src/components/features/attendance/format";
import {
  draftSchema,
  lowFiltersSchema,
} from "../src/components/features/attendance/validation";

test("Attendance roles preserve the principal alias and reserve marking for admins", () => {
  for (const role of ["PRINCIPAL", "ADMIN", "SUPER_ADMIN"])
    expect(canMarkAttendance(role)).toBeTruthy();
  for (const role of ["TEACHER", "STUDENT", "UNKNOWN", undefined, null])
    expect(canMarkAttendance(role)).toBeFalsy();
  expect(canViewAttendance("TEACHER")).toBeTruthy();
  expect(canViewAttendance(undefined)).toBeFalsy();
});
test("Attendance keyboard keys distinguish Leave from Late", () => {
  expect(["P", "a", "L", "t"].map(keyStatus)).toEqual([
    "PRESENT",
    "ABSENT",
    "LEAVE",
    "LATE",
  ]);
  expect(keyStatus("x")).toBeUndefined();
  expect(percentageLabel(75)).toBe("75.0%");
});
test("Attendance drafts allow unmarked rows and validate notes and low-report ranges", () => {
  expect(
    draftSchema.safeParse({
      entries: [{ studentId: "s", status: null, note: "" }],
    }).success,
  ).toBeTruthy();
  expect(
    draftSchema.safeParse({
      entries: [{ studentId: "s", status: "PRESENT", note: "x".repeat(201) }],
    }).success,
  ).toBeFalsy();
  const scope = {
    classId: "",
    from: "2024-02-01",
    to: "2024-02-29",
    threshold: 75,
  };
  expect(lowFiltersSchema.safeParse(scope).success).toBeTruthy();
  for (const patch of [
    { threshold: 0 },
    { threshold: 101 },
    { to: "2024-01-01" },
  ])
    expect(
      lowFiltersSchema.safeParse({ ...scope, ...patch }).success,
    ).toBeFalsy();
});

test.describe("Attendance against the real backend", () => {
  const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
  let schoolCode: string, token: string, classId: string, sectionId: string;
  const students: { id: string; name: string }[] = [];
  async function api(
    request: APIRequestContext,
    path: string,
    method = "GET",
    data?: unknown,
  ) {
    const response = await request.fetch(`${backend}/api${path}`, {
      method,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    expect(
      response.ok(),
      `${method} ${path}: ${await response.text()}`,
    ).toBeTruthy();
    return response.json();
  }
  async function login(page: Page) {
    await page.goto("/login");
    await page.getByLabel("School code", { exact: true }).fill(schoolCode);
    await page.getByLabel("Username", { exact: true }).fill("admin");
    await page.getByLabel("Password", { exact: true }).fill("Attendance12345");
    await page.getByRole("button", { name: "Sign in to your school" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  async function select(page: Page, label: string, value: string) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  }
  const row = (page: Page, index: number) =>
    page.getByRole("row", {
      name: `Attendance for ${students[index].name}`,
      exact: true,
    });
  async function markPage(page: Page, date = todayUTC()) {
    await login(page);
    await page.goto("/dashboard/attendance/mark");
    await expect(row(page, 0)).toBeVisible();
    await page.getByLabel("Attendance date", { exact: true }).fill(date);
    await expect(row(page, 0)).toBeVisible();
  }
  async function gridPage(page: Page) {
    await login(page);
    await page.goto("/dashboard/attendance/grid");
    await page.getByLabel("Year", { exact: true }).fill("2024");
    await select(page, "Month", "February");
    await expect(
      page.getByRole("button", { name: students[0].name, exact: true }),
    ).toBeVisible();
  }
  test.beforeAll(async ({ request }) => {
    schoolCode = `ATTUI_${Date.now()}`;
    const auth = await api(request, "/auth/setup", "POST", {
      school: { name: "Attendance UI School", code: schoolCode },
      campusName: "Main Campus",
      principal: {
        name: "Test Principal",
        username: "admin",
        password: "Attendance12345",
      },
      session: {
        name: "2026-27",
        startDate: "2026-04-01",
        endDate: "2027-03-31",
      },
    });
    token = auth.token;
    const campusId = (await api(request, "/campuses")).items[0].id;
    classId = (
      await api(request, "/classes", "POST", {
        campusId,
        name: "Class 1",
        level: 1,
      })
    ).id;
    sectionId = (
      await api(request, "/sections", "POST", { classId, name: "A" })
    ).id;
    await api(request, "/sections", "POST", { classId, name: "B" });
    for (let index = 0; index < 40; index++)
      students.push(
        await api(request, "/students", "POST", {
          campusId,
          sectionId,
          admissionNo: `AT-${index + 1}`,
          rollNo: index + 1,
          name: `Attendance Student ${String(index + 1).padStart(2, "0")}`,
          fatherName: "Ahmed Khan",
          mobile: "03001234567",
        }),
      );
    const patterns = [
      ["PRESENT", "PRESENT", "ABSENT", "PRESENT"],
      ["LATE", "LATE", "LEAVE", "PRESENT"],
      ["LEAVE", "LEAVE", "ABSENT", "PRESENT"],
      ["PRESENT", "ABSENT", "LEAVE", "PRESENT"],
    ];
    for (let day = 1; day <= 4; day++)
      await api(request, "/attendance/mark", "POST", {
        classId,
        sectionId,
        date: `2024-02-0${day}`,
        entries: students
          .slice(0, day === 1 ? 40 : 4)
          .map((student, index) => ({
            studentId: student.id,
            status: patterns[day - 1][index] ?? "PRESENT",
            note: day === 1 && index === 2 ? "Call father" : null,
          })),
      });
  });
  test("daily marking supports bulk set, keyboard overrides, save counts and persisted prefill", async ({
    page,
  }) => {
    await markPage(page);
    await page
      .getByRole("button", { name: "Mark all Present", exact: true })
      .click();
    await row(page, 0).focus();
    await page.keyboard.press("A");
    await page.keyboard.press("ArrowDown");
    await expect(row(page, 1)).toBeFocused();
    await page.keyboard.press("T");
    await expect(
      row(page, 0).getByRole("button", {
        name: `Absent for ${students[0].name}`,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    const note = page.getByLabel(`Note for ${students[0].name}`, {
      exact: true,
    });
    await note.fill("Parent requested follow-up");
    await note.press("P");
    await expect(
      row(page, 0).getByRole("button", {
        name: `Absent for ${students[0].name}`,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page
      .getByRole("button", { name: "Save attendance", exact: true })
      .click();
    await expect(
      page.getByText("Attendance saved · 40 saved, 0 updated", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByText("Already marked", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      row(page, 0).getByRole("button", {
        name: `Absent for ${students[0].name}`,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      row(page, 1).getByRole("button", {
        name: `Late for ${students[1].name}`,
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page
      .getByRole("button", { name: "Mark all Present", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Save attendance", exact: true })
      .click();
    await expect(
      page.getByText("Attendance saved · 0 saved, 40 updated", { exact: true }),
    ).toBeVisible();
  });
  test("partial save highlights unmarked rows, confirms their count and omits them from payload", async ({
    page,
  }) => {
    await markPage(page, "2024-07-01");
    await row(page, 0)
      .getByRole("button", {
        name: `Present for ${students[0].name}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Save attendance", exact: true })
      .click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "Save without marking 39 students?",
    );
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
    await expect(row(page, 1)).toHaveClass(/ring-amber/);
    await page
      .getByRole("button", { name: "Save attendance", exact: true })
      .click();
    const pending = page.waitForRequest(
      (request) =>
        request.url().endsWith("/api/backend/attendance/mark") &&
        request.method() === "POST",
    );
    await page
      .getByRole("button", { name: "Save marked students", exact: true })
      .click();
    expect((await pending).postDataJSON().entries).toHaveLength(1);
    await expect(
      page.getByText("Attendance saved · 1 saved, 0 updated", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear all", exact: true }).click();
    await page
      .getByRole("button", { name: "Save attendance", exact: true })
      .click();
    await expect(
      page.getByText(
        "Choose at least one status before saving. Clear all only resets this draft.",
      ),
    ).toBeVisible();
  });
  test("future marking is blocked client-side", async ({ page }) => {
    await markPage(page);
    const date = page.getByLabel("Attendance date", { exact: true });
    await expect(date).toHaveAttribute("max", todayUTC());
    let marks = 0;
    page.on("request", (request) => {
      if (
        request.url().endsWith("/attendance/mark") &&
        request.method() === "POST"
      )
        marks++;
    });
    await date.fill(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    await expect(page.getByText("Choose today or a past date.")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save attendance", exact: true }),
    ).toHaveCount(0);
    expect(marks).toBe(0);
  });
  test("monthly matrix shows server totals, colored statuses and summary dialog", async ({
    page,
  }) => {
    await gridPage(page);
    const first = page.getByRole("row").filter({
      has: page.getByRole("button", { name: students[0].name, exact: true }),
    });
    const second = page.getByRole("row").filter({
      has: page.getByRole("button", { name: students[1].name, exact: true }),
    });
    await expect(first.getByText("75.0%", { exact: true })).toBeVisible();
    await expect(second.getByText("50.0%", { exact: true })).toHaveClass(
      /text-red/,
    );
    await expect(
      first.getByTitle(`${students[0].name} · 2024-02-02 · Late`, {
        exact: true,
      }),
    ).toHaveText("La");
    await expect(
      first.getByTitle(`${students[0].name} · 2024-02-03 · Leave`, {
        exact: true,
      }),
    ).toHaveText("L");
    expect(
      await first
        .locator(".attendance-roll")
        .evaluate((element) => getComputedStyle(element).position),
    ).toBe("sticky");
    expect(
      await page
        .locator(".attendance-matrix thead th")
        .first()
        .evaluate((element) => getComputedStyle(element).position),
    ).toBe("sticky");
    await page
      .getByRole("button", { name: students[0].name, exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText("75.0%");
    await expect(page.getByRole("dialog")).toContainText("4 marked days");
  });
  test("absentees excludes Leave and Late and has a positive empty state", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/attendance/absentees");
    const date = page.getByLabel("Absentees date", { exact: true });
    await date.fill("2024-02-02");
    await expect(
      page.getByText("No absentees — full attendance", { exact: true }),
    ).toBeVisible();
    await date.fill("2024-02-01");
    await expect(
      page.getByRole("row", { name: new RegExp(students[2].name) }),
    ).toContainText("Call father");
    await expect(
      page.getByRole("row", { name: new RegExp(students[1].name) }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Print absentees" }).click();
    await expect(page.locator("#fee-print-root tbody tr")).toHaveCount(1);
  });
  test("low report uses strict backend threshold, all-page count and guardian contacts", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/attendance/low");
    await page.getByLabel("From", { exact: true }).fill("2024-02-01");
    await page.getByLabel("To", { exact: true }).fill("2024-02-29");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("low-attendance-count")).toContainText(
      "2 students",
    );
    await expect(
      page.getByRole("row", { name: new RegExp(students[0].name) }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("row", { name: new RegExp(students[1].name) }),
    ).toContainText("03001234567");
    await page.getByLabel("Threshold %", { exact: true }).fill("75.1");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page.getByTestId("low-attendance-count")).toContainText(
      "3 students",
    );
    await expect(
      page.getByRole("row", { name: new RegExp(students[0].name) }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Print low attendance" }).click();
    await expect(page.locator("#fee-print-root tbody tr")).toHaveCount(3);
  });
  test("Students row action opens month and whole-year summaries with 12-month breakdown", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/students");
    await page
      .getByRole("button", {
        name: `Actions for ${students[0].name}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("menuitem", { name: "Attendance", exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/students/${students[0].id}/attendance$`),
    );
    await page.getByLabel("Year", { exact: true }).fill("2024");
    await select(page, "Month", "February");
    await expect(
      page.getByText("75.0%", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: / summary$/ })).toHaveCount(
      12,
    );
    await select(page, "Month", "Whole year");
    await expect(
      page.getByText("Whole year 2024", { exact: true }),
    ).toBeVisible();
    const summary = await page.request
      .get(
        `/api/backend/attendance/students/${students[0].id}/summary?year=2024`,
      )
      .then((response) => response.json());
    await expect(
      page
        .getByText(`${summary.percentage.toFixed(1)}%`, { exact: true })
        .first(),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "February summary", exact: true })
      .click();
    await expect(
      page.getByText("February 2024", { exact: true }),
    ).toBeVisible();
  });
  test("register reuses overlay and prints a landscape matrix with repeating headers", async ({
    page,
  }, info) => {
    await gridPage(page);
    await page
      .getByRole("button", { name: "Print Register", exact: true })
      .click();
    await expect(page.locator("#fee-print-root")).toContainText("A4 landscape");
    await expect(page.locator("#fee-print-root tbody tr")).toHaveCount(40);
    await expect(page.locator("#fee-print-root")).toContainText(
      "Attendance UI School",
    );
    await expect(
      page.getByRole("button", { name: "Print", exact: true }),
    ).toBeEnabled();
    await page.screenshot({ path: info.outputPath("register-preview.png") });
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".fee-print-controls")).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeHidden();
    expect(
      await page
        .locator("#fee-print-root thead")
        .evaluate((element) => getComputedStyle(element).display),
    ).toBe("table-header-group");
    await page.pdf({
      path: info.outputPath("attendance-register.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    const pdf = readFileSync(
      info.outputPath("attendance-register.pdf"),
      "latin1",
    );
    expect([...pdf.matchAll(/\/Type\s*\/Page\b/g)].length).toBeGreaterThan(1);
    const media = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf);
    expect(Number(media?.[1])).toBeCloseTo(841.89, 0);
    expect(Number(media?.[2])).toBeCloseTo(595.28, 0);
  });
  test("mobile marking cards and monthly matrices stay within the viewport", async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await markPage(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    expect(
      (await row(page, 0).getByRole("button").first().boundingBox())?.height,
    ).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath("mark-mobile.png") });
    await page.goto("/dashboard/attendance/grid");
    await expect(page.locator(".attendance-matrix-scroll")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    expect(
      await page
        .locator(".attendance-matrix-scroll")
        .evaluate((element) => element.scrollWidth > element.clientWidth),
    ).toBeTruthy();
  });
  test("low and unknown roles can view sheets but cannot see any marking controls", async ({
    page,
  }) => {
    await login(page);
    let role = "TEACHER";
    await page.route("**/api/auth/session", async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      data.user.role = role;
      await route.fulfill({ response, json: data });
    });
    for (const value of ["TEACHER", "STUDENT", "UNKNOWN"]) {
      role = value;
      await page.goto("/dashboard/attendance/mark");
      await page.evaluate(() => {
        const channel = new BroadcastChannel("next-auth");
        channel.postMessage({ event: "session" });
        channel.close();
      });
      await expect(
        page.getByRole("table", { name: "Daily attendance", exact: true }),
      ).toBeVisible();
      for (const name of ["Save attendance", "Mark all Present", "Clear all"])
        await expect(
          page.getByRole("button", { name, exact: true }),
        ).toHaveCount(0);
      await expect(
        page.getByRole("button", {
          name: `Present for ${students[0].name}`,
          exact: true,
        }),
      ).toHaveCount(0);
    }
  });
});
