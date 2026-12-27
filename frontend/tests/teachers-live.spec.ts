import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { encode } from "next-auth/jwt";
test("W7 real teacher persists attendance, assigned marks and homework; unassigned sheet returns its server detail", async ({
  page,
  context,
  request,
}) => {
  const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000",
    base = process.env.E2E_BASE_URL ?? "http://localhost:3000",
    code = "W7LIVE_" + Date.now(),
    date = new Date().toISOString().slice(0, 10);
  const setup = await request.post(backend + "/api/auth/setup", {
    data: {
      school: { name: "W7 Live School", code },
      campusName: "Main",
      principal: {
        name: "Principal",
        username: "admin",
        password: "W7Live12345",
      },
      session: {
        name: "2026-27",
        startDate: "2026-04-01",
        endDate: "2027-03-31",
      },
    },
  });
  expect(setup.ok(), await setup.text()).toBeTruthy();
  const staff = await setup.json();
  const secret =
    process.env.Jwt__Secret ??
    JSON.parse(
      readFileSync(
        "../backend/src/SchoolManagement.Api/appsettings.Development.json",
        "utf8",
      ),
    ).Jwt.Secret;
  const [header, encoded] = staff.token.split("."),
    payload = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(encoded, "base64url").toString()),
        role: ["PRINCIPAL", "ADMIN"],
      }),
    ).toString("base64url"),
    unsigned = header + "." + payload,
    adminToken =
      unsigned +
      "." +
      createHmac("sha256", secret).update(unsigned).digest("base64url");
  async function api(path: string, method = "GET", data?: unknown) {
    const r = await request.fetch(backend + "/api" + path, {
      method,
      data,
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(r.ok(), method + " " + path + " " + (await r.text())).toBeTruthy();
    return r.json();
  }
  const campus = (await api("/campuses")).items[0],
    cls = await api("/classes", "POST", {
      campusId: campus.id,
      name: "Live Class",
      level: 1,
    }),
    section = await api("/sections", "POST", { classId: cls.id, name: "A" }),
    english = await api("/subjects", "POST", {
      classId: cls.id,
      name: "English",
    }),
    math = await api("/subjects", "POST", { classId: cls.id, name: "Math" });
  const student = await api("/students", "POST", {
    campusId: campus.id,
    sectionId: section.id,
    admissionNo: "LIVE-001",
    name: "Live Student",
    fatherName: "Live Guardian",
    rollNo: 1,
  });
  const teacher = await api("/teachers", "POST", {
    name: "Live Teacher",
    designation: "English Teacher",
    isActive: true,
  });
  await api("/teachers/" + teacher.id + "/assignments", "PUT", {
    items: [
      {
        classId: cls.id,
        sectionId: section.id,
        subjectId: english.id,
        isClassTeacher: false,
        sessionId: null,
      },
    ],
  });
  await api("/teachers/" + teacher.id + "/account", "POST", {
    username: "teacher.live",
    initialPassword: "TeacherUi12345",
    mustChangePassword: false,
  });
  const type = await api("/exams/types", "POST", { name: "Midterm" }),
    exam = await api("/exams", "POST", {
      typeId: type.id,
      title: "Live assessment",
      startDate: date,
      endDate: null,
    }),
    subjects = await api("/exams/" + exam.id + "/subjects", "POST", {
      classId: cls.id,
      subjectIds: [english.id, math.id],
    });
  const assigned = subjects.items.find(
      (s: { subjectId: string }) => s.subjectId === english.id,
    ),
    unassigned = subjects.items.find(
      (s: { subjectId: string }) => s.subjectId === math.id,
    );
  const login = await request.post(backend + "/api/auth/login", {
    data: {
      schoolCode: code,
      username: "teacher.live",
      password: "TeacherUi12345",
    },
  });
  expect(login.ok(), await login.text()).toBeTruthy();
  const auth = await login.json();
  const env = readFileSync(".env.local", "utf8"),
    authSecret =
      process.env.AUTH_SECRET ??
      env
        .split(/\r?\n/)
        .find((s) => s.startsWith("AUTH_SECRET="))!
        .slice(12)
        .replace(/^["']|["']$/g, "");
  const value = await encode({
    secret: authSecret,
    salt: "authjs.session-token",
    maxAge: 3600,
    token: {
      sub: auth.user.id,
      username: auth.user.username,
      schoolId: auth.user.schoolId,
      schoolName: auth.user.schoolName,
      role: "TEACHER",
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
  const requested: string[] = [];
  page.on("request", (r) => {
    const p = new URL(r.url()).pathname;
    if (p.startsWith("/api/backend/")) requested.push(p);
  });
  await page.goto("/teacher/attendance");
  await page
    .getByRole("button", { name: "Mark all Present", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save attendance", exact: true })
    .click();
  await expect(
    page.locator("[data-sonner-toast]").filter({ hasText: "Attendance saved" }),
  ).toBeVisible();
  const savedAttendance = await api(
    "/attendance/sheet?classId=" +
      cls.id +
      "&sectionId=" +
      section.id +
      "&date=" +
      date,
  );
  expect(savedAttendance.students[0].status).toBe("PRESENT");
  await page.goto("/teacher/marks");
  await page.getByLabel("Exam subject ID", { exact: true }).fill(assigned.id);
  await page
    .getByRole("button", { name: "Open marks sheet", exact: true })
    .click();
  await page
    .getByRole("spinbutton", { name: "Marks for Live Student", exact: true })
    .fill("88.50");
  await page.getByRole("button", { name: "Save marks", exact: true }).click();
  await expect(
    page.locator("[data-sonner-toast]").filter({ hasText: "1 saved" }),
  ).toBeVisible();
  const savedMarks = await api("/exams/" + assigned.id + "/marks");
  expect(
    savedMarks.students.find(
      (s: { studentId: string }) => s.studentId === student.id,
    ).marks,
  ).toBe(88.5);
  const forbidden = await request.get(
    backend + "/api/exams/" + unassigned.id + "/marks",
    { headers: { Authorization: "Bearer " + auth.token } },
  );
  expect(forbidden.status()).toBe(403);
  const problem = await forbidden.json(),
    message = problem.detail ?? problem.title;
  await page.getByLabel("Exam subject ID", { exact: true }).fill(unassigned.id);
  await page
    .getByRole("button", { name: "Open marks sheet", exact: true })
    .click();
  await expect(
    page.locator("#teacher-content").getByRole("alert"),
  ).toContainText(message);
  await expect(
    page.locator("[data-sonner-toast]").filter({ hasText: message }),
  ).toBeVisible();
  await page.goto("/teacher/homework");
  await expect(
    page.getByRole("heading", {
      name: "No homework for this assignment",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create homework", exact: true })
    .click();
  for (const [label, option] of [
    ["Class", "Live Class"],
    ["Section", "A"],
    ["Subject", "English"],
  ]) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  }
  await page.getByLabel(/^Title\s*\*?$/).fill("Live teacher homework");
  await page.getByLabel(/^Description\s*\*?$/).fill("Read chapter one.");
  await page
    .getByRole("button", { name: "Save homework", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Live teacher homework", exact: true }),
  ).toBeVisible();
  const savedHomework = await api(
    "/homework?classId=" +
      cls.id +
      "&sectionId=" +
      section.id +
      "&subjectId=" +
      english.id,
  );
  expect(savedHomework.items[0]).toMatchObject({
    title: "Live teacher homework",
    classId: cls.id,
    sectionId: section.id,
    subjectId: english.id,
  });
  expect(
    requested.every((p) => p.startsWith("/api/backend/teaching/")),
  ).toBeTruthy();
  await page.screenshot({
    path: "../backend/.verification/teachers-live-desktop.png",
    fullPage: true,
  });
});
