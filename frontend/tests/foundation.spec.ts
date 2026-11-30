import { test, expect, type Page } from "@playwright/test";

async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function login(
  page: Page,
  schoolCode = "DEMO",
  username = "admin",
  password = "admin12345",
) {
  await page.goto("/login");
  await page.getByLabel(/^School code\s*\*?$/).fill(schoolCode);
  await page.getByLabel(/^Username\s*\*?$/).fill(username);
  await page.getByLabel(/^Password\s*\*?$/).fill(password);
  await page
    .getByRole("button", { name: "Sign in to your school", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
}
async function logout(page: Page) {
  await page.getByRole("button", { name: "Open account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test("principal foundation works against the real .NET API", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/dashboard/classes");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel(/^School code\s*\*?$/).fill("DEMO");
  await page.getByLabel(/^Username\s*\*?$/).fill("admin");
  await page.getByLabel(/^Password\s*\*?$/).fill("IncorrectPassword");
  await page
    .getByRole("button", { name: "Sign in to your school", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Invalid school code, username or password." }),
  ).toContainText("Invalid school code, username or password.");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Welcome back, admin." }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Active campus" }),
  ).toContainText("Main Campus");
  await page.goto("/dashboard/classes");
  await expect(page.getByRole("row")).toHaveCount(6);
  const demoClasses = await page.request.get("/api/backend/classes");
  const demoClassData = (await demoClasses.json()) as {
    items: { id: string }[];
  };
  await logout(page);

  const code = `UI_${Date.now()}`;
  await page.goto("/signup");
  await page.getByLabel(/^School name\s*\*?$/).fill("Crescent Public School");
  await page.getByLabel(/^School code\s*\*?$/).fill(code);
  await page.getByLabel(/^Owner name\s*\*?$/).fill("Ahmed Khan");
  await page.getByLabel(/^School phone\s*\*?$/).fill("03001234567");
  await page.getByLabel(/^Address\s*\*?$/).fill("Lahore, Pakistan");
  await page.getByLabel(/^Principal name\s*\*?$/).fill("Ahmed Khan");
  await page.getByLabel(/^Username\s*\*?$/).fill("principal");
  await page.getByLabel(/^Password\s*\*?$/).fill("Principal12345");
  await page.getByRole("button", { name: "Create school workspace" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Set the stage for learning" }),
  ).toBeVisible();
  const origin = new URL(page.url()).origin;
  const campusResponse = await page.request.post("/api/backend/campuses", {
    headers: { Origin: origin },
    data: { name: "City Campus" },
  });
  expect(campusResponse.ok()).toBeTruthy();
  await page.reload();
  await select(page, "Active campus", "City Campus");
  await expect(
    page.getByRole("combobox", { name: "Active campus" }),
  ).toContainText("City Campus");
  await page.goto("/dashboard/classes");
  await page
    .getByRole("button", { name: "Add class", exact: true })
    .first()
    .click();
  await page.getByLabel("Class name").fill("Class 6");
  await page.getByLabel("Academic level").fill("6");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add class", exact: true })
    .click();
  await expect(page.getByRole("row", { name: /Class 6/ })).toBeVisible();
  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.getByLabel("New section name").fill("A");
  await page.getByRole("button", { name: "Add section", exact: true }).click();
  await expect(page.getByText("Section A", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Rename section A" }).click();
  await page.getByLabel(/^Rename section\s*\*?$/).fill("B");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Section B", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/dashboard/subjects");
  await page
    .getByRole("button", { name: "Add subject", exact: true })
    .first()
    .click();
  await page.getByLabel("Subject name").fill("English");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add subject", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "English", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add subject", exact: true }).click();
  await page.getByLabel("Subject name").fill("English");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add subject", exact: true })
    .click();
  await expect(
    page
      .getByText("The operation conflicts with an existing or related record.")
      .first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Edit English" }).click();
  await page.getByLabel("Subject name").fill("English Language");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "English Language", exact: true }),
  ).toBeVisible();

  await page.goto("/dashboard/students");
  await page
    .getByRole("button", { name: "Admit student", exact: true })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Admit student", exact: true })
    .click();
  await expect(page.getByText("This field is required.").first()).toBeVisible();
  await page.getByLabel(/^Admission number\s*\*?$/).fill("UI-001");
  await page.getByLabel(/^Student name\s*\*?$/).fill("Hassan Ahmed");
  await page.getByLabel(/^Father’s name\s*\*?$/).fill("Muhammad Ahmed");
  await page.getByLabel(/^Roll number\s*\*?$/).fill("1");
  await page.getByLabel(/^Date of birth\s*\*?$/).fill("2015-05-12");
  await page.getByLabel(/^Mobile number\s*\*?$/).fill("03001234567");
  await page.getByLabel(/^Home address\s*\*?$/).fill("Lahore, Pakistan");
  await page.getByLabel(/^Monthly discount \(Rs\.\)\s*\*?$/).fill("100");
  await select(page, "Class", "Class 6");
  await select(page, "Section", "Section B");
  await page.getByLabel(/^Student photo\s*\*?$/).setInputFiles({
    name: "student.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJ1kAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Admit student", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Hassan Ahmed", exact: true }),
  ).toBeVisible();
  await select(page, "Filter by class", "Class 6");
  await select(page, "Filter by section", "Section B");
  await page.getByRole("textbox", { name: "Search students" }).fill("UI-001");
  await expect(page.getByRole("row", { name: /UI-001/ })).toBeVisible();
  await page.getByRole("link", { name: "Hassan Ahmed", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Hassan Ahmed", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Rs. 100", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Hassan Ahmed" })).toBeVisible();
  await page.getByRole("tab", { name: "Results", exact: true }).click();
  await expect(
    page.getByText(
      "This student’s results will be available in a later phase.",
    ),
  ).toBeVisible();
  await page.goto("/dashboard/students");
  await page.getByRole("button", { name: "Actions for Hassan Ahmed" }).click();
  await page.getByRole("menuitem", { name: "Mark as left" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Mark as left" })
    .click();
  await expect(
    page.getByRole("link", { name: "Hassan Ahmed", exact: true }),
  ).toHaveCount(0);
  await select(page, "Filter by status", "Left students");
  await expect(
    page.getByRole("link", { name: "Hassan Ahmed", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Actions for Hassan Ahmed" }).click();
  await page.getByRole("menuitem", { name: "Restore student" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Restore student" })
    .click();
  await select(page, "Filter by status", "Active students");
  await expect(
    page.getByRole("link", { name: "Hassan Ahmed", exact: true }),
  ).toBeVisible();

  await page.goto("/dashboard/classes");
  await page.getByRole("button", { name: "Sections", exact: true }).click();
  await page.getByRole("button", { name: "Delete section B" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete section" })
    .click();
  await expect(
    page
      .getByText("The operation conflicts with an existing or related record.")
      .first(),
  ).toBeVisible();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  await select(page, "Active campus", "Main Campus");
  await expect(
    page.getByRole("heading", { name: "Build your first classroom" }),
  ).toBeVisible();
  await select(page, "Active campus", "City Campus");
  await expect(page.getByRole("row", { name: /Class 6/ })).toBeVisible();
  await page.goto("/dashboard/students");
  await expect(
    page.getByRole("link", { name: "Hassan Ahmed", exact: true }),
  ).toBeVisible();
  const foreignClass = await page.request.get(
    `/api/backend/classes/${demoClassData.items[0].id}`,
  );
  expect(foreignClass.status()).toBe(404);

  await page.goto("/dashboard/settings");
  await page.getByLabel(/^School phone\s*\*?$/).fill("03112223344");
  await page.getByLabel(/^Late fine \(Rs\.\)\s*\*?$/).fill("75");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByText("Settings saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^School phone\s*\*?$/)).toHaveValue(
    "03112223344",
  );
  await expect(page.getByLabel(/^Late fine \(Rs\.\)\s*\*?$/)).toHaveValue("75");
  for (const feature of [
    "fees",
    "attendance",
    "exams",
    "finance",
    "homework",
    "teachers",
  ]) {
    await page.goto(`/dashboard/${feature}`);
    await expect(
      page.getByText("This module will be available in a later phase."),
    ).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard/students");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("navigation", { name: "Main navigation" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Classes & sections", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard\/classes$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await logout(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  expect(pageErrors).toEqual([]);
});
