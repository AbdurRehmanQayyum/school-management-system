import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { encode } from "next-auth/jwt";
import DashboardLoading from "../src/app/(dashboard)/loading";
import PortalLoading from "../src/app/(portal)/portal/loading";
import TeacherLoading from "../src/app/(teacher)/teacher/loading";
import RootLoading from "../src/app/loading";
import { StatusBadge } from "../src/components/shared/StatusBadge";
import { SubmitButton } from "../src/components/shared/SubmitButton";
import { Button } from "../src/components/ui/button";
const base = process.env.E2E_BASE_URL ?? "http://localhost:3000",
  backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
type Auth = {
  token: string;
  user: { id: string; username: string; schoolId: string; schoolName: string };
};
const auths: Record<string, Auth> = {};
function authSecret() {
  return (
    process.env.AUTH_SECRET ??
    readFileSync(".env.local", "utf8")
      .split(/\r?\n/)
      .find((s) => s.startsWith("AUTH_SECRET="))!
      .slice(12)
      .replace(/^["']|["']$/g, "")
  );
}
async function session(context: BrowserContext, role: string) {
  const a = auths[role],
    value = await encode({
      secret: authSecret(),
      salt: "authjs.session-token",
      maxAge: 3600,
      token: {
        sub: a.user.id,
        username: a.user.username,
        schoolId: a.user.schoolId,
        schoolName: a.user.schoolName,
        role,
        mustChangePassword: false,
        backendToken: a.token,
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
async function ready(page: Page) {
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(
    page.locator('main [aria-label="Loading school data"]'),
  ).toHaveCount(0);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
async function firePrompt(page: Page) {
  await page.evaluate(() => {
    const w = window as Window & { installCalls?: number };
    w.installCalls = 0;
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, {
      prompt: async () => {
        w.installCalls = (w.installCalls ?? 0) + 1;
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    });
    window.dispatchEvent(event);
  });
}
test.beforeAll(async ({ request }) => {
  for (const [role, username, password] of [
    ["PRINCIPAL", "admin", "admin12345"],
    ["PARENT", "parent1", "parent123"],
    ["TEACHER", "teacher1", "teacher123"],
  ]) {
    const r = await request.post(backend + "/api/auth/login", {
      data: { schoolCode: "DEMO", username, password },
    });
    expect(r.ok(), await r.text()).toBeTruthy();
    auths[role] = await r.json();
  }
  const a = auths.PRINCIPAL,
    secret =
      process.env.Jwt__Secret ??
      JSON.parse(
        readFileSync(
          "../backend/src/SchoolManagement.Api/appsettings.Development.json",
          "utf8",
        ),
      ).Jwt.Secret,
    [header, payload] = a.token.split("."),
    encoded = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(payload, "base64url").toString()),
        role: ["PRINCIPAL", "ADMIN"],
      }),
    ).toString("base64url"),
    unsigned = header + "." + encoded;
  auths.ADMIN = {
    ...a,
    token:
      unsigned +
      "." +
      createHmac("sha256", secret).update(unsigned).digest("base64url"),
  };
});
test("shared semantic badges consistently map fee, attendance, exam, grade and activity statuses", () => {
  for (const [tone, statuses] of Object.entries({
    success: ["PAID", "PRESENT", "PUBLISHED", "ACTIVE", "A+"],
    warning: ["UNPAID", "PARTIALLY_PAID", "DRAFT", "ONGOING"],
    late: ["LATE"],
    danger: ["ABSENT", "F", "OVERDUE"],
    neutral: ["WAIVED", "LEAVE", "INACTIVE"],
  })) {
    for (const status of statuses) {
      const html = renderToStaticMarkup(createElement(StatusBadge, { status }));
      expect(html).toContain("status-" + tone);
      expect(html).toContain('data-status="' + status + '"');
    }
  }
});
test("all three route skeletons render card blocks and six table rows; initial shell reserves sidebar space", () => {
  for (const Component of [DashboardLoading, PortalLoading, TeacherLoading]) {
    const html = renderToStaticMarkup(createElement(Component));
    expect(html).toContain("data-route-skeleton");
    expect(html.match(/data-skeleton-row/g)).toHaveLength(6);
    expect(html.match(/min-h-32/g)).toHaveLength(3);
    expect(html).not.toContain("animate-spin");
  }
  expect(renderToStaticMarkup(createElement(RootLoading))).toContain(
    "lg:grid-cols-[288px_1fr]",
  );
});
test("shared submit and mutation buttons keep labels, reserve size, expose busy state and disable while saving", () => {
  for (const html of [
    renderToStaticMarkup(
      createElement(SubmitButton, { pending: true, children: "Save teacher" }),
    ),
    renderToStaticMarkup(
      createElement(Button, { loading: true, children: "Delete teacher" }),
    ),
  ]) {
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("disabled");
    expect(html).toContain("animate-spin");
    expect(html).toContain("data-loading-slot");
    expect(html).not.toContain("opacity-0");
    expect(html).not.toContain("Please wait");
  }
  const sources = [
    "attendance/MarkAttendancePage",
    "exams/MarksPage",
    "teaching/AttendanceEditor",
    "teaching/MarksEditor",
    "teachers/Assignments",
  ].map((p) => readFileSync("src/components/features/" + p + ".tsx", "utf8"));
  for (const source of sources) {
    expect(source).toContain("loading={");
    expect(source).not.toMatch(/\? "Saving…"/);
  }
});
test("emerald tokens, full-height sidebar, pinned footer, themed scrollbar and icon-only collapse work together", async ({
  page,
  context,
}) => {
  await session(context, "ADMIN");
  await page.goto("/dashboard");
  await ready(page);
  await expect(
    page.getByRole("link", { name: "Manage students", exact: true }),
  ).toHaveCSS("background-color", "rgb(4, 120, 87)");
  const sidebar = page.locator("aside [data-school-sidebar]");
  const bounds = await sidebar.boundingBox();
  expect(bounds!.height).toBe(page.viewportSize()!.height);
  const footer = await sidebar.locator("[data-sidebar-footer]").boundingBox();
  expect(
    Math.abs(footer!.y + footer!.height - page.viewportSize()!.height),
  ).toBeLessThan(2);
  await expect(sidebar.locator("[data-sidebar-footer]")).toContainText(
    "School code · DEMO",
  );
  await expect(sidebar.locator("nav")).toHaveCSS("scrollbar-width", "thin");
  const overview = sidebar.getByRole("link", { name: "Overview", exact: true });
  await expect(overview).toHaveAttribute("aria-current", "page");
  await expect(overview).toHaveCSS("background-color", "rgb(236, 253, 245)");
  expect(
    await overview.evaluate((n) => getComputedStyle(n, "::before").width),
  ).toBe("3px");
  await page
    .getByRole("button", { name: "Collapse navigation", exact: true })
    .click();
  await expect(sidebar).toHaveAttribute("data-collapsed", "true");
  await sidebar.getByRole("link", { name: "Students", exact: true }).hover();
  await expect(page.getByRole("tooltip")).toHaveText("Students");
  await expect(
    sidebar.getByRole("link", { name: "Students", exact: true }),
  ).toHaveAccessibleName("Students");
  await page
    .getByRole("button", { name: "Expand navigation", exact: true })
    .click();
  await expect(sidebar).toHaveAttribute("data-collapsed", "false");
  await page
    .getByRole("button", { name: "Open account menu", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  const item = page.getByRole("menuitem", { name: "Sign out", exact: true });
  await item.focus();
  await expect(item).toHaveCSS("outline-color", "rgb(14, 159, 110)");
  await expect(item).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Escape");
  await page.route("**/api/backend/attendance/grid?**", async (route) => {
    const url = new URL(route.request().url());
    await route.fulfill({
      json: {
        class: { id: url.searchParams.get("classId"), name: "Class 1" },
        section: { id: url.searchParams.get("sectionId"), name: "A" },
        year: 2026,
        month: 12,
        days: [
          { day: 1, date: "2026-12-01", isMarked: true },
          { day: 2, date: "2026-12-02", isMarked: true },
        ],
        students: [
          {
            studentId: "theme-student",
            name: "Theme Student",
            rollNo: 1,
            statuses: { "1": "ABSENT", "2": "PRESENT" },
            totals: {
              present: 1,
              absent: 1,
              leave: 0,
              late: 0,
              markedDays: 2,
              percentage: 50,
            },
            percentage: 50,
          },
        ],
      },
    });
  });
  await page.goto("/dashboard/attendance/grid");
  await expect(page.locator("td.attendance-status-ABSENT").first()).toHaveCSS(
    "background-color",
    "rgb(254, 226, 226)",
  );
  await expect(page.locator("td.attendance-status-PRESENT").first()).toHaveCSS(
    "background-color",
    "rgb(209, 250, 229)",
  );
  await page.goto("/dashboard/exams/marks");
  await expect(
    page.locator('.exam-marks-grid input[type="checkbox"]').first(),
  ).toHaveCSS("accent-color", "rgb(4, 120, 87)");
});
test("navigation remounts the page transition and reduced-motion disables transitions, skeleton pulses and card lift", async ({
  page,
  context,
}) => {
  await session(context, "ADMIN");
  await page.goto("/dashboard");
  await ready(page);
  await expect(page.locator("[data-page-transition]")).toHaveCSS(
    "animation-name",
    "enter",
  );
  const prior = await page.locator("[data-page-transition]").elementHandle();
  await page.getByRole("link", { name: "Students", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/students$/);
  await expect(page.locator("[data-page-transition]")).toHaveCSS(
    "animation-name",
    "enter",
  );
  expect(await prior!.evaluate((n) => n.isConnected)).toBeFalsy();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("[data-page-transition]")).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.goto("/dashboard");
  await ready(page);
  await page.locator(".stat-card").first().hover();
  await expect(page.locator(".stat-card").first()).toHaveCSS(
    "transform",
    "none",
  );
});
test("teachers table loads six matching skeleton rows and save/delete expose stable pending buttons without layout shift", async ({
  page,
  context,
}) => {
  await session(context, "ADMIN");
  let release: () => void = () => {},
    gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/backend/teachers", async (route) => {
    if (route.request().method() === "GET") await gate;
    await route.continue();
  });
  await page.goto("/dashboard/teachers");
  await expect(page.locator("[data-skeleton-row]")).toHaveCount(6);
  release();
  await page.unroute("**/api/backend/teachers");
  await expect(
    page.getByRole("button", { name: /Edit / }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create teacher", exact: true })
    .click();
  const name = "Visual Teacher " + Date.now();
  await page.getByLabel(/^Name\s*\*?$/).fill(name);
  let writeRelease: () => void = () => {};
  const writeGate = new Promise<void>((resolve) => (writeRelease = resolve));
  await page.route("**/api/backend/teachers", async (route) => {
    if (route.request().method() === "POST") await writeGate;
    await route.continue();
  });
  const save = page.getByRole("button", { name: "Save teacher", exact: true }),
    before = await save.evaluate((node) => ({
      width: getComputedStyle(node).width,
      height: getComputedStyle(node).height,
    }));
  await save.click();
  await expect(save).toBeDisabled();
  await expect(save).toHaveAttribute("aria-busy", "true");
  await expect(save.locator(".animate-spin")).toBeVisible();
  await expect(save.locator(".opacity-0")).toHaveCount(0);
  const during = await save.evaluate((node) => ({
    width: getComputedStyle(node).width,
    height: getComputedStyle(node).height,
  }));
  expect(during!.width).toBe(before!.width);
  expect(during!.height).toBe(before!.height);
  writeRelease();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.unroute("**/api/backend/teachers");
  await page
    .getByRole("button", { name: "Delete " + name, exact: true })
    .click();
  let deleteRelease: () => void = () => {};
  const deleteGate = new Promise<void>((resolve) => (deleteRelease = resolve));
  await page.route("**/api/backend/teachers/*", async (route) => {
    if (route.request().method() === "DELETE") await deleteGate;
    await route.continue();
  });
  const remove = page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete teacher", exact: true });
  await remove.click();
  await expect(remove).toHaveAttribute("aria-busy", "true");
  await expect(remove).toHaveAccessibleName("Delete teacher");
  deleteRelease();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});
test("manifest, install metadata and all logo-derived PNG sizes are served correctly", async ({
  page,
  request,
}) => {
  const r = await request.get("/manifest.webmanifest");
  expect(r.status()).toBe(200);
  const m = await r.json();
  expect(m).toMatchObject({
    name: "SchoolDesk",
    short_name: "SchoolDesk",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#047857",
  });
  expect(m.icons).toHaveLength(3);
  expect(
    m.icons.find((i: { purpose: string }) => i.purpose === "maskable").sizes,
  ).toBe("512x512");
  for (const [url, size] of [
    ["/icons/icon-192.png", 192],
    ["/icons/icon-512.png", 512],
    ["/icons/icon-maskable-512.png", 512],
    ["/icons/apple-touch-icon.png", 180],
  ] as const) {
    const icon = await request.get(url),
      bytes = await icon.body();
    expect(icon.status()).toBe(200);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(size);
    expect(bytes.readUInt32BE(20)).toBe(size);
  }
  await page.goto("/login");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/icons/apple-touch-icon.png",
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#047857",
  );
  await expect(
    page.locator('meta[name="apple-mobile-web-app-capable"]'),
  ).toHaveAttribute("content", "yes");
});
test("service worker registers, caches only public assets, provides offline fallback and never caches API or authenticated pages", async ({
  page,
  context,
  request,
}) => {
  const r = await request.get("/sw.js");
  expect(r.status()).toBe(200);
  await session(context, "ADMIN");
  await page.goto("/dashboard");
  await ready(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const keys = await page.evaluate(async () => {
    const all: string[] = [];
    for (const key of await caches.keys())
      for (const r of await (await caches.open(key)).keys())
        all.push(new URL(r.url).pathname);
    return all;
  });
  expect(keys).toContain("/offline.html");
  expect(
    keys.some(
      (k) =>
        k.startsWith("/api/") ||
        k.startsWith("/dashboard") ||
        k.startsWith("/portal") ||
        k.startsWith("/teacher"),
    ),
  ).toBeFalsy();
  await context.setOffline(true);
  await page.goto("/dashboard/students");
  await expect(
    page.getByRole("heading", { name: "You’re offline", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(async () => {
      try {
        await fetch("/api/backend/teachers");
        return false;
      } catch {
        return true;
      }
    }),
  ).toBeTruthy();
  await context.setOffline(false);
});
for (const [role, path] of [
  ["ADMIN", "/dashboard"],
  ["PARENT", "/portal"],
  ["TEACHER", "/teacher"],
] as const)
  test(
    role +
      " shell exposes Install App for beforeinstallprompt, invokes prompt, and hides after appinstalled",
    async ({ page, context }) => {
      await session(context, role);
      await page.goto(path);
      await ready(page);
      await firePrompt(page);
      const button = page
        .getByRole("button", { name: "Install App", exact: true })
        .filter({ visible: true });
      await expect(button).toBeVisible();
      await button.click();
      await expect
        .poll(() =>
          page.evaluate(
            () => (window as Window & { installCalls?: number }).installCalls,
          ),
        )
        .toBe(1);
      await firePrompt(page);
      await expect(button).toBeVisible();
      await page.evaluate(() =>
        window.dispatchEvent(new Event("appinstalled")),
      );
      await expect(button).toHaveCount(0);
    },
  );
test("install prompts captured on login survive authentication into the dashboard", async ({
  page,
}) => {
  await page.goto("/login");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await firePrompt(page);
  await page.getByLabel("School code", { exact: true }).fill("DEMO");
  await page.getByLabel(/^Username\s*\*?$/).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin12345");
  await page
    .getByRole("button", { name: "Sign in to your school", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await ready(page);
  const button = page
    .getByRole("button", { name: "Install App", exact: true })
    .filter({ visible: true });
  await expect(button).toBeVisible();
  await button.click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as Window & { installCalls?: number }).installCalls,
      ),
    )
    .toBe(1);
});
test("iOS install opens the Share then Add to Home Screen instruction sheet", async ({
  browser,
}) => {
  const context = await browser.newContext({
    baseURL: base,
    viewport: { width: 360, height: 780 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1",
  });
  try {
    await session(context, "PARENT");
    const page = await context.newPage();
    await page.goto("/portal");
    await ready(page);
    await page
      .getByRole("button", { name: "Install App", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Install SchoolDesk", exact: true }),
    ).toBeVisible();
    await expect(dialog).toContainText("1. Share");
    await expect(dialog).toContainText("2. Add to Home Screen");
    await expect(dialog).toHaveCSS("width", "360px");
    await page.screenshot({
      path: "../backend/.verification/w8-install-ios.png",
      fullPage: true,
      animations: "disabled",
    });
  } finally {
    await context.close();
  }
});
test("standalone installations hide the install affordance even if a prompt event is fired", async ({
  page,
  context,
}) => {
  await context.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", {
      value: true,
      configurable: true,
    }),
  );
  await session(context, "TEACHER");
  await page.goto("/teacher");
  await ready(page);
  await firePrompt(page);
  await expect(
    page.getByRole("button", { name: "Install App", exact: true }),
  ).toHaveCount(0);
});
const staffPaths = [
  "/dashboard",
  "/dashboard/students",
  "/dashboard/classes",
  "/dashboard/subjects",
  "/dashboard/teachers",
  "/dashboard/fees/heads",
  "/dashboard/fees/bills",
  "/dashboard/fees/payments",
  "/dashboard/fees/defaulters",
  "/dashboard/attendance/mark",
  "/dashboard/attendance/grid",
  "/dashboard/attendance/absentees",
  "/dashboard/attendance/low",
  "/dashboard/exams",
  "/dashboard/exams/marks",
  "/dashboard/exams/report-cards",
  "/dashboard/exams/grading",
  "/dashboard/finance",
  "/dashboard/finance/expenses",
  "/dashboard/finance/income",
  "/dashboard/finance/profit-loss",
  "/dashboard/homework",
  "/dashboard/announcements",
  "/dashboard/parents",
  "/dashboard/settings",
];
for (const width of [360, 768, 1024, 1440])
  test(
    "all visual routes fit " + width + "px with 44px navigation targets",
    async ({ browser }) => {
      test.setTimeout(300_000);
      for (const [role, paths] of [
        ["ADMIN", staffPaths],
        [
          "PARENT",
          [
            "/portal",
            "/portal/bills",
            "/portal/attendance",
            "/portal/report-cards",
            "/portal/homework",
            "/portal/announcements",
          ],
        ],
        [
          "TEACHER",
          [
            "/teacher",
            "/teacher/attendance",
            "/teacher/marks",
            "/teacher/homework",
            "/teacher/announcements",
          ],
        ],
      ] as [string, string[]][]) {
        const context = await browser.newContext({
          baseURL: base,
          viewport: { width, height: 900 },
        });
        try {
          await session(context, role);
          const page = await context.newPage();
          for (const path of paths) {
            await page.goto(path);
            await ready(page);
            await expect
              .poll(
                () =>
                  page.evaluate(
                    () =>
                      document.documentElement.scrollWidth - window.innerWidth,
                  ),
                { message: role + " " + path + " at " + width },
              )
              .toBeLessThanOrEqual(1);
            if (
              [360, 1440].includes(width) &&
              [
                "/dashboard",
                "/dashboard/students",
                "/dashboard/attendance/mark",
                "/dashboard/fees/bills",
                "/portal",
                "/teacher",
                "/teacher/marks",
              ].includes(path)
            )
              await page.screenshot({
                path:
                  "../backend/.verification/w8-" +
                  path.slice(1).replaceAll("/", "-") +
                  "-" +
                  width +
                  ".png",
                fullPage: true,
                animations: "disabled",
              });
          }
          if (role === "ADMIN" && width < 1024) {
            await page
              .getByRole("button", { name: "Open navigation", exact: true })
              .click();
            await expect(page.getByRole("dialog")).toBeVisible();
          }
          const nav = page.getByRole("navigation", {
            name:
              role === "ADMIN"
                ? "Main navigation"
                : role === "PARENT"
                  ? "Parent portal"
                  : "Teacher navigation",
            exact: true,
          });
          const sizes = await nav
            .getByRole("link")
            .evaluateAll((nodes) =>
              nodes
                .filter((n) => n.getBoundingClientRect().width > 0)
                .map((n) => n.getBoundingClientRect().height),
            );
          expect(sizes.length).toBeGreaterThan(3);
          expect(sizes.every((h) => h >= 44)).toBeTruthy();
        } finally {
          await context.close();
        }
      }
      const context = await browser.newContext({
        baseURL: base,
        viewport: { width, height: 900 },
      });
      try {
        const page = await context.newPage();
        await page.goto("/login");
        await expect(
          page.getByRole("button", {
            name: "Sign in to your school",
            exact: true,
          }),
        ).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          ),
        ).toBeLessThanOrEqual(1);
        if (width === 360 || width === 1440)
          await page.screenshot({
            path: "../backend/.verification/w8-login-" + width + ".png",
            fullPage: true,
            animations: "disabled",
          });
      } finally {
        await context.close();
      }
    },
  );
