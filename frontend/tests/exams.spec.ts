import { readFileSync } from "node:fs";
import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import { canMarkAttendance } from "../src/components/features/attendance/roles";
import {
  markIssue,
  markPayload,
  overlappingGrade,
  gradeSchema,
  examSchema,
  type MarkDraft,
} from "../src/components/features/exams/validation";
import {
  gradeColor,
  marksLabel,
  percentLabel,
  ordinal,
  examDate,
} from "../src/components/features/exams/format";
import type { GradeScale } from "../src/types/exams";

test("Exam marks validate precision, limits and absence without treating blank as zero", () => {
  const row: MarkDraft = {
    studentId: "s",
    marks: "",
    isAbsent: false,
    remarks: "",
  };
  expect(markIssue(row, 100)).toBeUndefined();
  for (const marks of ["-1", "100.01", "1.001", "NaN"])
    expect(markIssue({ ...row, marks }, 100)).toBeTruthy();
  expect(
    markIssue({ ...row, marks: "0.00", isAbsent: true }, 100),
  ).toBeUndefined();
  expect(markIssue({ ...row, marks: "1", isAbsent: true }, 100)).toContain(
    "absent",
  );
  expect(markIssue({ ...row, marks: "999.99" }, 1000)).toBeUndefined();
  expect(markIssue({ ...row, marks: "1000" }, 1000)).toBeTruthy();
  expect(
    markPayload([
      row,
      { ...row, studentId: "zero", marks: "0" },
      { ...row, studentId: "absent", marks: "0.00", isAbsent: true },
    ]),
  ).toEqual([
    { studentId: "zero", marks: 0, isAbsent: false, remarks: null },
    { studentId: "absent", marks: 0, isAbsent: true, remarks: null },
  ]);
});
test("Grade overlap is inclusive, school scale has gaps, and dates follow backend constraints", () => {
  const grades = [
    { id: "a", gradeName: "A+", minPercent: 90, maxPercent: 100 },
  ] as GradeScale[];
  expect(overlappingGrade(80, 90, grades)?.id).toBe("a");
  expect(overlappingGrade(80, 89.99, grades)).toBeUndefined();
  expect(overlappingGrade(90, 100, grades, "a")).toBeUndefined();
  expect(
    gradeSchema.safeParse({
      gradeName: "A",
      minPercent: 80,
      maxPercent: 79,
      sortOrder: 0,
      remarks: "",
    }).success,
  ).toBeFalsy();
  expect(
    examSchema.safeParse({
      typeId: "t",
      title: "Midterm",
      startDate: "2026-12-02",
      endDate: "2026-12-01",
    }).success,
  ).toBeFalsy();
});
test("Exam formatting preserves two decimals, ordinal exceptions, sensible colors and roles", () => {
  expect(marksLabel(87.5)).toBe("87.50");
  expect(percentLabel(87.5)).toBe("87.50%");
  expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual([
    "1st",
    "2nd",
    "3rd",
    "4th",
    "11th",
    "12th",
    "13th",
    "21st",
  ]);
  expect(examDate("2026-12-10")).toBe("10 Dec 2026");
  for (const grade of ["A", "A+"])
    expect(gradeColor(grade)).toContain("emerald");
  for (const grade of ["B", "C"]) expect(gradeColor(grade)).toContain("amber");
  for (const grade of ["D", "F"]) expect(gradeColor(grade)).toContain("red");
  expect(gradeColor("Distinction")).toContain("slate");
  for (const role of ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"])
    expect(canMarkAttendance(role)).toBeTruthy();
  for (const role of ["TEACHER", "STUDENT", undefined])
    expect(canMarkAttendance(role)).toBeFalsy();
  const css = readFileSync(
    "src/components/features/exams/exams-print.css",
    "utf8",
  );
  expect(css).toContain("size: A4 portrait");
  expect(css).toContain("margin: 8mm");
});

test.describe("Examinations against the real backend", () => {
  const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
  let code: string,
    token: string,
    classId: string,
    typeId: string,
    publishedId: string;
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
    await page.getByLabel("School code", { exact: true }).fill(code);
    await page.getByLabel("Username", { exact: true }).fill("admin");
    await page.getByLabel("Password", { exact: true }).fill("ExamsUi12345");
    await page.getByRole("button", { name: "Sign in to your school" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  async function select(page: Page, label: string, value: string) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  }
  async function createExam(request: APIRequestContext, title: string) {
    const exam = await api(request, "/exams", "POST", {
      typeId,
      title: `${title} ${Date.now()}`,
      startDate: "2026-12-01",
      endDate: "2026-12-05",
    });
    const assigned = await api(request, `/exams/${exam.id}/subjects`, "POST", {
      classId,
    });
    return {
      exam,
      subjects: assigned.items as { id: string; subjectName: string }[],
    };
  }
  test.beforeAll(async ({ request }) => {
    code = `EXAMUI_${Date.now()}`;
    const auth = await api(request, "/auth/setup", "POST", {
      school: { name: "Exams UI School", code },
      campusName: "Main",
      principal: {
        name: "Principal",
        username: "admin",
        password: "ExamsUi12345",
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
    const sectionId = (
      await api(request, "/sections", "POST", { classId, name: "A" })
    ).id;
    for (let index = 1; index <= 3; index++)
      students.push(
        await api(request, "/students", "POST", {
          campusId,
          sectionId,
          admissionNo: `EX-${index}`,
          rollNo: index,
          name: `Exam Student ${index}`,
          fatherName: "Ahmed Khan",
          mobile: "03001234567",
        }),
      );
    for (const name of ["English", "Math"])
      await api(request, "/subjects", "POST", { classId, name });
    typeId = (await api(request, "/exams/types", "POST", { name: "Midterm" }))
      .id;
    const ranges: [string, number, number][] = [
      ["A+", 90, 100],
      ["A", 80, 89.99],
      ["B", 70, 79.99],
      ["C", 60, 69.99],
      ["D", 50, 59.99],
      ["F", 0, 49.99],
    ];
    for (const [
      sortOrder,
      [gradeName, minPercent, maxPercent],
    ] of ranges.entries())
      await api(request, "/exams/grades", "POST", {
        gradeName,
        minPercent,
        maxPercent,
        sortOrder,
      });
    const fixture = await createExam(request, "Published Midterm");
    publishedId = fixture.exam.id;
    for (const subject of fixture.subjects)
      await api(request, `/exams/${subject.id}/marks`, "POST", {
        examSubjectId: subject.id,
        entries: students.map((student, index) => ({
          studentId: student.id,
          marks: index < 2 ? 90 : subject.subjectName === "English" ? 0 : 80,
          isAbsent: index === 2 && subject.subjectName === "English",
          remarks: index === 2 ? "Follow-up" : "Good progress",
        })),
      });
    await api(request, `/exams/${publishedId}/status`, "POST", {
      status: "ONGOING",
    });
    await api(request, `/exams/${publishedId}/status`, "POST", {
      status: "PUBLISHED",
    });
  });
  test("Exam creation, types, filters, assignment settings and forward-only publish confirmation", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/exams");
    await expect(
      page
        .getByRole("navigation")
        .getByRole("link", { name: "Marks Entry", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Create exam", exact: true })
      .click();
    const form = page.getByRole("dialog", { name: "Create exam", exact: true });
    await form
      .getByRole("button", { name: "Create exam", exact: true })
      .click();
    await expect(form.getByText("Enter an exam title.")).toBeVisible();
    await select(page, "Exam type", "Midterm");
    await form.getByLabel(/^Title/).fill("Winter UI exam");
    await form.getByLabel(/^Start date/).fill("2026-12-01");
    await form
      .getByRole("button", { name: "Create exam", exact: true })
      .click();
    const row = page.getByRole("row").filter({ hasText: "Winter UI exam" });
    await expect(row).toBeVisible();
    await expect(
      row.getByRole("button", { name: "Publish", exact: true }),
    ).toHaveCount(0);
    await row.getByRole("button", { name: "View / Manage Subjects" }).click();
    await page.getByRole("button", { name: "Assign all subjects" }).click();
    await expect(page.getByText("2 subjects assigned, 0 reused")).toBeVisible();
    await page
      .getByRole("row")
      .filter({ hasText: "English" })
      .getByRole("button", { name: "Edit subject" })
      .click();
    const edit = page.getByRole("dialog", { name: "Edit English" });
    await edit.getByLabel(/^Total marks/).fill("80");
    await edit.getByLabel(/^Passing marks/).fill("30");
    await edit.getByRole("button", { name: "Save subject" }).click();
    await expect(edit).toHaveCount(0);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close", exact: true })
      .click();
    await row.getByRole("button", { name: "Start", exact: true }).click();
    await expect(row.getByText("ONGOING", { exact: true })).toBeVisible();
    await row.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "Publishing locks all marks entry. This cannot be undone.",
    );
    await page
      .getByRole("button", { name: "Publish exam", exact: true })
      .click();
    await expect(row.getByText("PUBLISHED", { exact: true })).toBeVisible();
    await select(page, "Status", "PUBLISHED");
    await expect(row).toBeVisible();
  });
  test("Referenced type deletion surfaces 409 details; types can be created and toggled", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/exams");
    await page.getByRole("button", { name: "Types", exact: true }).click();
    const row = page.getByRole("row").filter({ hasText: "Midterm" });
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("button", { name: "Delete type", exact: true })
      .click();
    await expect(
      page.getByText(
        "This exam type is referenced by an exam. Deactivate it instead.",
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByLabel(/^Type name/).fill("Practice");
    await page.getByRole("button", { name: "Add type", exact: true }).click();
    const practice = page.getByRole("row").filter({ hasText: "Practice" });
    await expect(practice).toBeVisible();
    await practice
      .getByRole("button", { name: "Deactivate", exact: true })
      .click();
    await expect(practice.getByText("Inactive", { exact: true })).toBeVisible();
  });
  test("Marks grid blocks over-total, zeroes absent inputs, saves and reloads persisted entries", async ({
    page,
    request,
  }) => {
    const fixture = await createExam(request, "Marks save");
    await login(page);
    await page.goto(`/dashboard/exams/marks?examId=${fixture.exam.id}`);
    const first = page.getByRole("spinbutton", {
      name: `Marks for ${students[0].name}`,
      exact: true,
    });
    await first.fill("101");
    await expect(
      page.getByText("Marks must be between 0 and 100.00."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save marks", exact: true }),
    ).toBeDisabled();
    await first.fill("89.99");
    await first.press("Enter");
    await expect(
      page.getByRole("spinbutton", {
        name: `Marks for ${students[1].name}`,
        exact: true,
      }),
    ).toBeFocused();
    await page
      .getByLabel(`Absent ${students[1].name}`, { exact: true })
      .check();
    const second = page.getByRole("spinbutton", {
      name: `Marks for ${students[1].name}`,
      exact: true,
    });
    await expect(second).toHaveValue("0.00");
    await expect(second).toBeDisabled();
    const payload = page.waitForRequest(
      (req) =>
        req
          .url()
          .endsWith(`/api/backend/exams/${fixture.subjects[0].id}/marks`) &&
        req.method() === "POST",
    );
    await page.getByRole("button", { name: "Save marks", exact: true }).click();
    expect((await payload).postDataJSON().entries).toHaveLength(2);
    await expect(page.getByText("2 saved, 0 updated")).toBeVisible();
    await page.reload();
    await expect(first).toHaveValue("89.99");
    await expect(second).toHaveValue("0.00");
    await expect(page.getByLabel("Entry progress")).toHaveText("2/3 entered");
    await first.fill("88.5");
    await page.getByRole("button", { name: "Save marks", exact: true }).click();
    await expect(page.getByText("0 saved, 2 updated")).toBeVisible();
    await page.reload();
    await expect(first).toHaveValue("88.50");
  });
  test("Server validation details remain inline without losing the marks draft", async ({
    page,
    request,
  }) => {
    const fixture = await createExam(request, "Server validation");
    await login(page);
    await page.goto(`/dashboard/exams/marks?examId=${fixture.exam.id}`);
    const input = page.getByRole("spinbutton", {
      name: `Marks for ${students[0].name}`,
      exact: true,
    });
    await input.fill("50");
    await page.route(
      `**/api/backend/exams/${fixture.subjects[0].id}/marks`,
      (route) =>
        route.request().method() === "POST"
          ? route.fulfill({
              status: 400,
              contentType: "application/problem+json",
              body: JSON.stringify({
                status: 400,
                title:
                  "Exam Student 1: an absent student must have exactly 0 marks.",
                errors: {
                  "entries[0].marks": ["Absence requires zero marks."],
                },
              }),
            })
          : route.continue(),
    );
    await page.getByRole("button", { name: "Save marks", exact: true }).click();
    await expect(
      page.getByText("Absence requires zero marks.", { exact: true }),
    ).toBeVisible();
    await expect(input).toHaveValue("50.00");
  });
  test("Published sheets and subjects are locked and expose no save or edit controls", async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/dashboard/exams/marks?examId=${publishedId}`);
    await expect(
      page.getByText("Exam published — academic data locked"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save marks", exact: true }),
    ).toHaveCount(0);
    await expect(page.getByRole("spinbutton").first()).toBeDisabled();
    await page.goto("/dashboard/exams");
    await page
      .getByRole("row")
      .filter({ hasText: "Published Midterm" })
      .getByRole("button", { name: "View / Manage Subjects" })
      .click();
    await expect(
      page.getByText("Exam published — academic data locked"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Assign all subjects" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit subject" }),
    ).toHaveCount(0);
  });
  test("Published reports show competition positions, exact grades, chips, absent totals and full cards", async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/dashboard/exams/report-cards?examId=${publishedId}`);
    const rows = page.getByRole("row").filter({ hasText: /Exam Student/ });
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("1st");
    await expect(rows.nth(1)).toContainText("1st");
    await expect(rows.nth(2)).toContainText("3rd");
    await expect(rows.nth(0).getByText("A+", { exact: true })).toHaveClass(
      /status-success/,
    );
    await expect(rows.nth(0)).toContainText("90.00%");
    await rows
      .nth(2)
      .getByRole("button", { name: "View", exact: true })
      .click();
    const card = page.getByRole("dialog", { name: "Student report card" });
    await expect(card).toContainText("Ahmed Khan");
    await expect(card).toContainText("Absent");
    await expect(card).toContainText("80.00%");
    await expect(card).toContainText("3rd");
    await expect(card).toContainText("of 3");
    await expect(card).toContainText("Class Teacher");
  });
  test("A4 portrait preview reuses the overlay, fits one page and prints only report content", async ({
    page,
  }, info) => {
    await page.addInitScript(() => {
      (window as unknown as { printCount: number }).printCount = 0;
      window.print = () => {
        (window as unknown as { printCount: number }).printCount++;
      };
    });
    await login(page);
    await page.goto(`/dashboard/exams/report-cards?examId=${publishedId}`);
    await page
      .getByRole("row")
      .filter({ hasText: students[0].name })
      .getByRole("button", { name: "Print", exact: true })
      .click();
    const overlay = page.locator("#fee-print-root");
    await expect(overlay).toBeVisible();
    await expect(overlay.locator(".exam-report-sheet")).toHaveCount(1);
    for (const text of [
      "Exams UI School",
      code,
      students[0].name,
      "Ahmed Khan",
      "English",
      "Math",
      "Total possible",
      "Percentage",
      "Position",
      "Class Teacher",
      "Principal",
      "Parent",
      "Issue date",
    ])
      await expect(overlay).toContainText(text);
    expect(
      await overlay
        .locator(".fee-copy")
        .evaluate(
          (element) => element.scrollHeight <= element.clientHeight + 2,
        ),
    ).toBeTruthy();
    await expect(
      overlay.getByRole("button", { name: "Print", exact: true }),
    ).toBeEnabled();
    await overlay.getByRole("button", { name: "Print", exact: true }).click();
    expect(
      await page.evaluate(
        () => (window as unknown as { printCount: number }).printCount,
      ),
    ).toBe(1);
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeHidden();
    const box = await overlay.locator(".exam-report-sheet").boundingBox();
    expect(box!.width).toBeCloseTo((194 * 96) / 25.4, 0);
    expect(box!.height).toBeCloseTo((281 * 96) / 25.4, 0);
    await page.pdf({
      path: info.outputPath("report-card-a4.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    const pdf = readFileSync(info.outputPath("report-card-a4.pdf"), "latin1");
    expect([...pdf.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(1);
    const media = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf);
    expect(Number(media?.[1])).toBeCloseTo(595.28, 0);
    expect(Number(media?.[2])).toBeCloseTo(841.89, 0);
    await page.emulateMedia({ media: "screen" });
    await overlay.getByRole("button", { name: "Close preview" }).click();
    await expect(overlay).toHaveCount(0);
  });
  test("Print all confirms the complete class page count and steps through one overlay page at a time", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { classPrintCount: number }).classPrintCount = 0;
      window.print = () => {
        (window as unknown as { classPrintCount: number }).classPrintCount++;
      };
    });
    await login(page);
    await page.goto(`/dashboard/exams/report-cards?examId=${publishedId}`);
    await page.getByRole("button", { name: "Print all", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      "3 pages, one page per student",
    );
    await page.getByRole("button", { name: "Prepare 3 pages" }).click();
    const overlay = page.locator("#fee-print-root");
    await expect(overlay).toHaveAccessibleName("Report card · 1 of 3");
    await expect(overlay.locator(".exam-report-sheet")).toHaveCount(1);
    const firstName = await overlay
      .locator(".exam-report-student dd")
      .first()
      .textContent();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { classPrintCount: number }).classPrintCount,
        ),
      )
      .toBe(1);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(overlay).toHaveAccessibleName("Report card · 2 of 3");
    expect(
      await overlay.locator(".exam-report-student dd").first().textContent(),
    ).not.toBe(firstName);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { classPrintCount: number }).classPrintCount,
        ),
      )
      .toBe(2);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { classPrintCount: number }).classPrintCount,
        ),
      )
      .toBe(3);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(
      overlay.getByRole("button", { name: "Next student", exact: true }),
    ).toBeDisabled();
  });
  test("Grading prevents inclusive overlaps locally and preserves a backend 409 detail", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/exams/grading");
    await page.getByRole("button", { name: "Add grade", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/^Grade name/).fill("Clash");
    await dialog.getByLabel(/^Min %/).fill("89");
    await dialog.getByLabel(/^Max %/).fill("90");
    await dialog
      .getByRole("button", { name: "Create grade", exact: true })
      .click();
    await expect(dialog.getByRole("alert").first()).toContainText("overlaps");
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await page
      .getByRole("row")
      .filter({ has: page.getByText("F", { exact: true }) })
      .getByRole("button", { name: "Edit grade" })
      .click();
    const edit = page.getByRole("dialog");
    await edit.getByLabel("Remarks", { exact: true }).fill("Follow up");
    await page.route("**/api/backend/exams/grades/*", (route) =>
      route.request().method() === "PUT"
        ? route.fulfill({
            status: 409,
            contentType: "application/problem+json",
            body: JSON.stringify({
              status: 409,
              title: "The scale changed concurrently; this grade now overlaps.",
            }),
          })
        : route.continue(),
    );
    await edit.getByRole("button", { name: "Save grade" }).click();
    await expect(
      page.getByText(
        "The scale changed concurrently; this grade now overlaps.",
      ),
    ).toBeVisible();
    await expect(edit.getByLabel("Remarks", { exact: true })).toHaveValue(
      "Follow up",
    );
  });
  test("Mobile marks become cards and report tables remain within the viewport", async ({
    page,
    request,
  }) => {
    const fixture = await createExam(request, "Mobile");
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.goto(`/dashboard/exams/marks?examId=${fixture.exam.id}`);
    await expect(page.getByRole("spinbutton").first()).toBeVisible();
    expect(
      await page
        .locator(".exam-marks-grid tbody tr")
        .first()
        .evaluate((element) => getComputedStyle(element).display),
    ).toBe("grid");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.goto(`/dashboard/exams/report-cards?examId=${publishedId}`);
    await expect(page.getByText("1st").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: "test-results/exams-mobile.png",
      fullPage: true,
    });
  });
  test("Read-only client roles keep views but hide Exams navigation and write controls", async ({
    page,
    request,
  }) => {
    const fixture = await createExam(request, "Read only");
    await login(page);
    let role = "TEACHER";
    await page.route("**/api/auth/session", async (route) => {
      const response = await route.fetch();
      const session = await response.json();
      session.user.role = role;
      await route.fulfill({ response, json: session });
    });
    async function visit(path: string) {
      await page.goto(path);
      await page.evaluate(() => {
        const channel = new BroadcastChannel("next-auth");
        channel.postMessage({ event: "session" });
        channel.close();
      });
    }
    for (const value of ["TEACHER", "STUDENT", "UNKNOWN"]) {
      role = value;
      await visit("/dashboard/exams");
      await expect(
        page.getByRole("heading", { name: "Exams", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Create exam", exact: true }),
      ).toHaveCount(0);
      await expect(
        page
          .getByRole("navigation")
          .getByRole("link", { name: "Marks Entry", exact: true }),
      ).toHaveCount(0);
      await visit(`/dashboard/exams/marks?examId=${fixture.exam.id}`);
      await expect(page.getByRole("spinbutton").first()).toBeDisabled();
      await expect(
        page.getByRole("button", { name: "Save marks", exact: true }),
      ).toHaveCount(0);
      await visit("/dashboard/exams/grading");
      await expect(
        page.getByRole("button", { name: "Add grade", exact: true }),
      ).toHaveCount(0);
      await expect(page.getByText("A+", { exact: true })).toBeVisible();
    }
  });
  test("Exams adapter enforces authentication, origins, methods and tenant isolation", async ({
    page,
    request,
  }) => {
    expect((await page.request.get("/api/backend/exams")).status()).toBe(401);
    await login(page);
    expect(
      (
        await page.request.post("/api/backend/exams/types", {
          data: { name: "Blocked" },
          headers: { Origin: "https://untrusted.example" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await page.request.patch("/api/backend/exams", {
          data: {},
          headers: { Origin: new URL(page.url()).origin },
        })
      ).status(),
    ).toBe(405);
    const foreign = await request.post(`${backend}/api/auth/setup`, {
      data: {
        school: { name: "Foreign Exams", code: `FOREIGNEX_${Date.now()}` },
        campusName: "Main",
        principal: {
          name: "Other",
          username: "admin",
          password: "ExamsUi12345",
        },
        session: {
          name: "2026",
          startDate: "2026-01-01",
          endDate: "2026-12-31",
        },
      },
    });
    const other = await foreign.json();
    const type = await request.post(`${backend}/api/exams/types`, {
      data: { name: "Foreign" },
      headers: { Authorization: `Bearer ${other.token}` },
    });
    const foreignType = await type.json();
    const response = await page.request.put(
      `/api/backend/exams/types/${foreignType.id}`,
      {
        data: { name: "No", isActive: true },
        headers: { Origin: new URL(page.url()).origin },
      },
    );
    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toContain(
      "application/problem+json",
    );
  });
});
