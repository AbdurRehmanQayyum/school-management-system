import { readFileSync } from "node:fs";
import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import { canMarkAttendance } from "../src/components/features/attendance/roles";
import {
  financeMoney,
  financeDate,
  monthName,
  totalIncome,
  todayUTC,
} from "../src/components/features/finance/format";
import {
  expenseSchema,
  incomeSchema,
  customRangeSchema,
  monthRangeSchema,
  ledgerRangeSchema,
} from "../src/components/features/finance/validation";

test("Finance retains PKR grouping, two decimals, negative signs and exact income addition", () => {
  expect(financeMoney(150000)).toBe("Rs 150,000.00");
  expect(financeMoney(0)).toBe("Rs 0.00");
  expect(financeMoney(-1250.5)).toBe("−Rs 1,250.50");
  expect(totalIncome({ feeCollection: 0.1, otherIncome: 0.2 })).toBe(0.3);
  expect(financeDate("2026-12-10")).toBe("10 Dec 2026");
  expect([1, 2, 12].map(monthName)).toEqual([
    "January",
    "February",
    "December",
  ]);
});
test("Finance forms reject future dates, nonpositive amounts and excess precision", () => {
  const valid = {
    categoryId: "cat",
    expenseDate: "2024-02-29",
    amount: 10.25,
    description: "",
    paidTo: "",
  };
  expect(expenseSchema.safeParse(valid).success).toBeTruthy();
  expect(
    expenseSchema.safeParse({ ...valid, amount: 0.29 }).success,
  ).toBeTruthy();
  for (const patch of [
    { amount: 0 },
    { amount: -1 },
    { amount: 1.001 },
    { amount: 1.00000001 },
    { expenseDate: "9999-12-31" },
    { expenseDate: "2024-02-30" },
    { description: "x".repeat(501) },
    { paidTo: "x".repeat(201) },
  ])
    expect(expenseSchema.safeParse({ ...valid, ...patch }).success).toBeFalsy();
  const income = {
    source: "Donation",
    incomeDate: "2024-02-29",
    amount: 25,
    description: "",
  };
  expect(incomeSchema.safeParse(income).success).toBeTruthy();
  for (const patch of [
    { amount: 0 },
    { incomeDate: "9999-12-31" },
    { source: "x".repeat(101) },
  ])
    expect(incomeSchema.safeParse({ ...income, ...patch }).success).toBeFalsy();
});
test("Finance range and role policies match the backend and legacy principal alias", () => {
  expect(
    monthRangeSchema.safeParse({ year: 2024, month: 2 }).success,
  ).toBeTruthy();
  expect(
    monthRangeSchema.safeParse({ year: 0, month: 13 }).success,
  ).toBeFalsy();
  expect(
    customRangeSchema.safeParse({ from: "2024-03-01", to: "2024-02-01" })
      .success,
  ).toBeFalsy();
  expect(
    ledgerRangeSchema.safeParse({ from: "2024-01-01", to: "" }).success,
  ).toBeTruthy();
  for (const role of ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"])
    expect(canMarkAttendance(role)).toBeTruthy();
  for (const role of ["TEACHER", "STUDENT", "UNKNOWN", undefined])
    expect(canMarkAttendance(role)).toBeFalsy();
});

test.describe("Finance against the real backend", () => {
  const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
  let code: string,
    token: string,
    salaryId: string,
    examId: string,
    feeStudentId: string,
    feeBillId: string;
  const today = todayUTC(),
    year = Number(today.slice(0, 4)),
    month = Number(today.slice(5, 7));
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
    await page.getByLabel("Password", { exact: true }).fill("FinanceUi12345");
    await page.getByRole("button", { name: "Sign in to your school" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  async function select(page: Page, label: string, value: string) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  }
  async function reportPage(page: Page) {
    await login(page);
    await page.goto("/dashboard/finance/profit-loss");
    await page.getByLabel("Year", { exact: true }).fill("2024");
    await page.getByRole("button", { name: "Apply year" }).click();
    await expect(
      page.getByRole("heading", { name: "January–December 2024" }),
    ).toBeVisible();
  }
  test.beforeAll(async ({ request }) => {
    code = `FINUI_${Date.now()}`;
    const auth = await api(request, "/auth/setup", "POST", {
      school: { name: "Finance UI School", code },
      campusName: "Main",
      principal: {
        name: "Principal",
        username: "admin",
        password: "FinanceUi12345",
      },
      session: {
        name: "2026-27",
        startDate: "2026-04-01",
        endDate: "2027-03-31",
      },
    });
    token = auth.token;
    salaryId = (
      await api(request, "/finance/expense-categories", "POST", {
        name: "Salaries",
      })
    ).id;
    const utilityId = (
      await api(request, "/finance/expense-categories", "POST", {
        name: "Utilities",
      })
    ).id;
    for (const [categoryId, expenseDate, amount] of [
      [salaryId, today, 150000],
      [utilityId, today, 20000],
      [salaryId, "2024-02-29", 60.1],
      [utilityId, "2024-02-29", 20.2],
      [salaryId, "2024-03-01", 150000],
    ])
      await api(request, "/finance/expenses", "POST", {
        categoryId,
        expenseDate,
        amount,
        description: "Seeded expense",
        paidTo: "Staff",
      });
    await api(request, "/finance/incomes", "POST", {
      source: "Donation",
      incomeDate: today,
      amount: 25000,
      description: "Current donation",
    });
    await api(request, "/finance/incomes", "POST", {
      source: "Grant",
      incomeDate: "2024-02-29",
      amount: 100.25,
    });
    for (let index = 1; index <= 21; index++) {
      await api(request, "/finance/expenses", "POST", {
        categoryId: salaryId,
        expenseDate: "2023-12-01",
        amount: index,
        description: `Pagination ${index}`,
      });
      await api(request, "/finance/incomes", "POST", {
        source: `Pagination ${index}`,
        incomeDate: "2023-12-01",
        amount: index,
      });
    }
    const campusId = (await api(request, "/campuses")).items[0].id;
    const classId = (
      await api(request, "/classes", "POST", {
        campusId,
        name: "Class 1",
        level: 1,
      })
    ).id;
    const sectionId = (
      await api(request, "/sections", "POST", { classId, name: "A" })
    ).id;
    const student = await api(request, "/students", "POST", {
      campusId,
      sectionId,
      admissionNo: "FIN-1",
      name: "Finance Student",
      fatherName: "Ahmed Khan",
    });
    const head = await api(request, "/fees/heads", "POST", {
      name: "Tuition",
      code: "TUITION",
      amount: 400,
      frequency: "MONTHLY",
    });
    await api(request, `/fees/plans/${student.id}`, "PUT", {
      items: [{ feeHeadId: head.id }],
    });
    await api(request, "/fees/bills/generate", "POST", {
      mode: "MONTHLY",
      year,
      month,
    });
    const bill = (await api(request, "/fees/bills")).items[0];
    feeStudentId = student.id;
    feeBillId = bill.id;
    await api(request, "/fees/payments", "POST", {
      studentId: student.id,
      amount: 200.5,
      method: "CASH",
      allocations: [{ billId: bill.id, amount: 200.5 }],
    });
    const type = await api(request, "/exams/types", "POST", {
      name: "Midterm",
    });
    await api(request, "/subjects", "POST", { classId, name: "Math" });
    examId = (
      await api(request, "/exams", "POST", {
        typeId: type.id,
        title: "Session binding check",
        startDate: "2026-12-01",
      })
    ).id;
    await api(request, `/exams/${examId}/subjects`, "POST", { classId });
    await api(request, `/exams/${examId}/status`, "POST", {
      status: "ONGOING",
    });
    await api(request, `/exams/${examId}/status`, "POST", {
      status: "PUBLISHED",
    });
  });
  test("Summary shows API cards, W2 collection and negative red net; custom ranges never mix month parameters", async ({
    page,
    request,
  }) => {
    const expected = await api(
      request,
      `/finance/reports/summary?year=${year}&month=${month}`,
    );
    await login(page);
    await page.goto("/dashboard/finance");
    for (const [label, amount] of [
      ["Fee Collection", expected.income.feeCollection],
      ["Other Income", expected.income.otherIncome],
      ["Total Income", expected.income.total],
      ["Total Expenses", expected.expenses.total],
      ["Net", expected.net],
    ] as [string, number][])
      await expect(
        page.getByRole("region", { name: label, exact: true }),
      ).toContainText(financeMoney(amount));
    await expect(
      page.getByRole("region", { name: "Net", exact: true }).locator("span"),
    ).toHaveClass(/text-red/);
    await expect(
      page.getByRole("region", { name: "Expense breakdown" }),
    ).toContainText("Salaries");
    await select(page, "Range", "Custom dates");
    await page.getByLabel("From", { exact: true }).fill("2024-02-01");
    await page.getByLabel("To", { exact: true }).fill("2024-02-29");
    const outgoing = page.waitForRequest(
      (req) =>
        req.url().includes("/api/backend/finance/reports/summary?") &&
        req.url().includes("from=2024-02-01"),
    );
    await page.getByRole("button", { name: "Apply range" }).click();
    const url = new URL((await outgoing).url());
    expect(url.searchParams.has("year")).toBeFalsy();
    expect(url.searchParams.has("month")).toBeFalsy();
    await expect(
      page.getByRole("region", { name: "Net", exact: true }),
    ).toContainText("Rs 19.95");
    await expect(
      page.getByRole("region", { name: "Net", exact: true }).locator("span"),
    ).toHaveClass(/emerald/);
  });
  test("Summary refreshes fee income when returning after a W2 payment", async ({
    page,
    request,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance");
    await expect(
      page.getByRole("region", { name: "Fee Collection", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Expenses", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Expenses", exact: true }),
    ).toBeVisible();
    await api(request, "/fees/payments", "POST", {
      studentId: feeStudentId,
      amount: 1.25,
      method: "CASH",
      allocations: [{ billId: feeBillId, amount: 1.25 }],
    });
    const fresh = await api(
      request,
      `/finance/reports/summary?year=${year}&month=${month}`,
    );
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Summary", exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: "Fee Collection", exact: true }),
    ).toContainText(financeMoney(fresh.income.feeCollection));
  });
  test("Summary handles empty periods and failed queries with a working retry", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance");
    await page.getByLabel("Year", { exact: true }).fill("2010");
    await page.getByRole("button", { name: "Apply range" }).click();
    await expect(
      page.getByRole("heading", { name: "No activity in this period" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Net", exact: true }),
    ).toContainText("Rs 0.00");
    await page.route("**/api/backend/finance/reports/summary?*", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/problem+json",
        body: JSON.stringify({
          status: 503,
          title: "Finance is temporarily unavailable.",
        }),
      }),
    );
    await page.reload();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Finance is temporarily unavailable." }),
    ).toContainText("Finance is temporarily unavailable.");
    await page.unroute("**/api/backend/finance/reports/summary?*");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(
      page.getByRole("region", { name: "Fee Collection", exact: true }),
    ).toBeVisible();
  });
  test("Expense create, edit and delete show voucher numbers and invalidate cached summary", async ({
    page,
    request,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance");
    await expect(
      page.getByRole("region", { name: "Net", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Expenses", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Expenses", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Create expense" });
    await select(page, "Expense category", "Utilities");
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("300.25");
    await dialog
      .getByLabel("Description", { exact: true })
      .fill("UI electricity");
    await dialog.getByLabel("Paid to", { exact: true }).fill("UI provider");
    const createdResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/backend/finance/expenses") &&
        response.request().method() === "POST",
    );
    await dialog
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    const created = await (await createdResponse).json();
    await expect(
      page.getByText(`Expense ${created.voucherNo} created`, { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Summary", exact: true })
      .click();
    const summary = await api(
      request,
      `/finance/reports/summary?year=${year}&month=${month}`,
    );
    await expect(
      page.getByRole("region", { name: "Net", exact: true }),
    ).toContainText(financeMoney(summary.net));
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Expenses", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Expenses", exact: true }),
    ).toBeVisible();
    let row = page.getByRole("row").filter({ hasText: created.voucherNo });
    await row.getByRole("button", { name: "Edit", exact: true }).click();
    const edit = page.getByRole("dialog", { name: "Edit expense" });
    await expect(edit.getByLabel(/^Amount \(PKR\)/)).toHaveValue("300.25");
    await edit.getByLabel(/^Amount \(PKR\)/).fill("350.50");
    await edit
      .getByRole("button", { name: "Save expense", exact: true })
      .click();
    await expect(row).toContainText("Rs 350.50");
    await expect(
      page.getByText(`Expense ${created.voucherNo} updated`, { exact: true }),
    ).toBeVisible();
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText(
      created.voucherNo,
    );
    await page
      .getByRole("button", { name: "Delete expense", exact: true })
      .click();
    await expect(row).toHaveCount(0);
    await expect(
      page.getByText(`Expense ${created.voucherNo} deleted`, { exact: true }),
    ).toBeVisible();
  });
  test("Expense form blocks zero, fractional cents and future dates before any POST", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance/expenses");
    await page
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    await select(page, "Expense category", "Salaries");
    const dialog = page.getByRole("dialog", { name: "Create expense" });
    let writes = 0;
    page.on("request", (request) => {
      if (
        request.method() === "POST" &&
        request.url().endsWith("/api/backend/finance/expenses")
      )
        writes++;
    });
    await dialog
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    await expect(
      dialog.getByText(/Amount must be greater than zero/),
    ).toBeVisible();
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("1.001");
    await dialog
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    await expect(dialog.getByText(/at most two decimal places/)).toBeVisible();
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("10");
    const future = new Date(Date.parse(`${today}T00:00:00Z`) + 86400000)
      .toISOString()
      .slice(0, 10);
    await dialog.getByLabel(/^Expense date/).fill(future);
    await dialog
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    await expect(
      dialog.getByText("Date cannot be in the future (UTC).", { exact: true }),
    ).toBeVisible();
    expect(writes).toBe(0);
  });
  test("Category management creates, edits, toggles and deletes, while referenced deletion surfaces 409", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance/expenses");
    await page
      .getByRole("button", { name: "Manage Categories", exact: true })
      .click();
    const salary = page.getByRole("row").filter({ hasText: "Salaries" });
    await salary.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("button", { name: "Delete category", exact: true })
      .click();
    await expect(
      page.getByText(
        "This category is referenced by expenses. Deactivate it instead.",
        { exact: true },
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByLabel(/^Category name/).fill("UI supplies");
    await page
      .getByRole("button", { name: "Add category", exact: true })
      .click();
    let spare = page.getByRole("row").filter({ hasText: "UI supplies" });
    await spare
      .getByRole("button", { name: "Deactivate", exact: true })
      .click();
    await expect(spare.getByText("Inactive", { exact: true })).toBeVisible();
    await spare.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel(/^Category name/).fill("UI supplies renamed");
    await page
      .getByRole("button", { name: "Save category", exact: true })
      .click();
    spare = page.getByRole("row").filter({ hasText: "UI supplies renamed" });
    await spare.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("button", { name: "Delete category", exact: true })
      .click();
    await expect(spare).toHaveCount(0);
  });
  test("Income creates, prefills, edits and deletes with assigned numbers and the fee-payment hint", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/finance/income");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Fees → Payments", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Create income", exact: true })
      .click();
    let dialog = page.getByRole("dialog", { name: "Create income" });
    await dialog.getByLabel(/^Source/).fill("UI fundraiser");
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("500.25");
    await dialog.getByLabel("Description", { exact: true }).fill("Book drive");
    const response = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/backend/finance/incomes") &&
        response.request().method() === "POST",
    );
    await dialog
      .getByRole("button", { name: "Create income", exact: true })
      .click();
    const created = await (await response).json();
    await expect(
      page.getByText(`Income ${created.incomeNo} created`, { exact: true }),
    ).toBeVisible();
    const row = page.getByRole("row").filter({ hasText: created.incomeNo });
    await row.getByRole("button", { name: "Edit", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Edit income" });
    await expect(dialog.getByLabel(/^Amount \(PKR\)/)).toHaveValue("500.25");
    await dialog.getByLabel(/^Source/).fill("UI hall hire");
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("511.50");
    await dialog
      .getByRole("button", { name: "Save income", exact: true })
      .click();
    await expect(row).toContainText("Rs 511.50");
    await expect(row).toContainText("UI hall hire");
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("button", { name: "Delete income", exact: true })
      .click();
    await expect(row).toHaveCount(0);
  });
  test("Ledger filters retain dates and category across pagination and reset to page one", async ({
    page,
  }) => {
    await login(page);
    for (const path of ["expenses", "income"]) {
      await page.goto(`/dashboard/finance/${path}`);
      await expect(page.locator("tbody tr").first()).toBeVisible();
      await page.getByLabel("From", { exact: true }).fill("2023-12-01");
      await page.getByLabel("To", { exact: true }).fill("2023-12-01");
      if (path === "expenses") await select(page, "Category", "Salaries");
      await page.getByRole("button", { name: "Apply filters" }).click();
      await expect(page.getByText("of 21", { exact: false })).toBeVisible();
      await expect(page.locator("tbody tr")).toHaveCount(20);
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(
        page.getByText("Page 2 of 2", { exact: true }),
      ).toBeVisible();
      await expect(page.locator("tbody tr")).toHaveCount(1);
      await page.getByLabel("To", { exact: true }).fill("2023-12-31");
      const request = page.waitForRequest(
        (request) =>
          request
            .url()
            .includes(
              `/api/backend/finance/${path === "income" ? "incomes" : "expenses"}?`,
            ) && new URL(request.url()).searchParams.get("page") === "1",
      );
      await page.getByRole("button", { name: "Apply filters" }).click();
      const params = new URL((await request).url()).searchParams;
      expect(params.get("from")).toBe("2023-12-01");
      expect(params.get("to")).toBe("2023-12-31");
      if (path === "expenses") expect(params.get("categoryId")).toBe(salaryId);
    }
  });
  test("Profit & Loss shows twelve named months, zero amounts, exact totals and red/green net cells", async ({
    page,
    request,
  }) => {
    const report = await api(request, "/finance/reports/profit-loss?year=2024");
    await reportPage(page);
    const table = page.getByRole("table", { name: "Profit and loss" });
    await expect(table.locator("tbody tr")).toHaveCount(12);
    const january = table.getByRole("row", { name: /^January/ });
    await expect(january.getByText("Rs 0.00", { exact: true })).toHaveCount(5);
    const february = table.getByRole("row", { name: /^February/ });
    await expect(february.locator("td").last().locator("span")).toHaveClass(
      /emerald/,
    );
    await expect(february).toContainText("Rs 19.95");
    const march = table.getByRole("row", { name: /^March/ });
    await expect(march.locator("td").last().locator("span")).toHaveClass(
      /text-red/,
    );
    await expect(table.locator("tfoot")).toContainText(
      financeMoney(report.totals.net),
    );
    await expect(table.locator("tfoot")).toContainText(
      financeMoney(totalIncome(report.totals)),
    );
  });
  test("P&L reuses the A4 portrait overlay with totals, signatures and natural repeating-header pages", async ({
    page,
  }, info) => {
    await page.addInitScript(() => {
      (window as unknown as { financePrintCalls: number }).financePrintCalls =
        0;
      window.print = () => {
        (window as unknown as { financePrintCalls: number })
          .financePrintCalls++;
      };
    });
    await reportPage(page);
    await page
      .getByRole("button", { name: "Print Report", exact: true })
      .click();
    const root = page.locator("#fee-print-root");
    await expect(root).toBeVisible();
    for (const text of [
      "Finance UI School",
      code,
      "Year 2024",
      "Totals",
      "Prepared By",
      "Principal",
    ])
      await expect(root).toContainText(text);
    await expect(
      root.getByRole("button", { name: "Print", exact: true }),
    ).toBeEnabled();
    await root.getByRole("button", { name: "Print", exact: true }).click();
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { financePrintCalls: number })
            .financePrintCalls,
      ),
    ).toBe(1);
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeHidden();
    await expect(root.locator(".fee-print-controls")).toBeHidden();
    expect(
      await root
        .locator("thead")
        .evaluate((element) => getComputedStyle(element).display),
    ).toBe("table-header-group");
    await page.pdf({
      path: info.outputPath("profit-loss-a4.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    const pdf = readFileSync(info.outputPath("profit-loss-a4.pdf"), "latin1");
    expect([...pdf.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(1);
    const media = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf);
    expect(Number(media?.[1])).toBeCloseTo(595.28, 0);
    expect(Number(media?.[2])).toBeCloseTo(841.89, 0);
    await root.locator("tbody").evaluate((body) => {
      const rows = Array.from(body.children);
      for (let repeat = 0; repeat < 4; repeat++)
        for (const row of rows) body.appendChild(row.cloneNode(true));
    });
    await page.pdf({
      path: info.outputPath("profit-loss-multiple-pages.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    const multiple = readFileSync(
      info.outputPath("profit-loss-multiple-pages.pdf"),
      "latin1",
    );
    expect([...multiple.matchAll(/\/Type\s*\/Page\b/g)].length).toBeGreaterThan(
      1,
    );
    await page.emulateMedia({ media: "screen" });
    await root.getByRole("button", { name: "Close preview" }).click();
    await expect(root).toHaveCount(0);
  });
  test("Finance views remain readable for lower client roles while navigation and write controls hide", async ({
    page,
  }) => {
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
      await visit("/dashboard/finance/expenses");
      await expect(page.locator("tbody tr").first()).toBeVisible();
      for (const name of [
        "Create expense",
        "Manage Categories",
        "Edit",
        "Delete",
      ])
        await expect(
          page.getByRole("button", { name, exact: true }),
        ).toHaveCount(0);
      await expect(
        page
          .getByRole("navigation")
          .getByRole("link", { name: "Summary", exact: true }),
      ).toHaveCount(0);
      await visit("/dashboard/finance/income");
      await expect(page.locator("tbody tr").first()).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Create income", exact: true }),
      ).toHaveCount(0);
    }
  });
  test("W4 report cards render the backend sessionName both on screen and in the reused print sheet", async ({
    page,
  }) => {
    await login(page);
    await page.goto(`/dashboard/exams/report-cards?examId=${examId}`);
    await page
      .getByRole("row")
      .filter({ hasText: "Finance Student" })
      .getByRole("button", { name: "View", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Student report card" });
    await expect(
      dialog.getByText("Session: 2026-27", { exact: true }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Print report card" }).click();
    await expect(
      page
        .locator("#fee-print-root")
        .getByText("Session: 2026-27", { exact: true }),
    ).toBeVisible();
    await expect(
      page
        .locator("#fee-print-root")
        .getByText("Session unavailable", { exact: true }),
    ).toHaveCount(0);
  });
  test("Finance cards and tables fit mobile, and create dialogs use the full small-screen viewport", async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.goto("/dashboard/finance");
    await expect(
      page.getByRole("region", { name: "Net", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: info.outputPath("finance-summary-mobile.png"),
      fullPage: true,
    });
    await page.goto("/dashboard/finance/expenses");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page
      .getByRole("button", { name: "Create expense", exact: true })
      .click();
    await expect
      .poll(async () => {
        const box = await page
          .getByRole("dialog", { name: "Create expense" })
          .boundingBox();
        return box ? [box.x, box.y, box.width, box.height].map(Math.round) : [];
      })
      .toEqual([0, 0, 390, 844]);
  });
  test("Finance adapter enforces auth, origins, methods, tenant isolation and RFC7807 detail toasts", async ({
    page,
    request,
  }) => {
    expect(
      (await page.request.get("/api/backend/finance/expenses")).status(),
    ).toBe(401);
    await login(page);
    const origin = new URL(page.url()).origin;
    expect(
      (
        await page.request.post("/api/backend/finance/expenses", {
          data: {},
          headers: { Origin: "https://untrusted.example" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await page.request.post("/api/backend/finance/reports/summary", {
          data: {},
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(405);
    const foreignAuthResponse = await request.post(
      `${backend}/api/auth/setup`,
      {
        data: {
          school: { name: "Other finance", code: `FINOTHER_${Date.now()}` },
          campusName: "Main",
          principal: {
            name: "Other",
            username: "admin",
            password: "FinanceUi12345",
          },
          session: {
            name: "2026-27",
            startDate: "2026-04-01",
            endDate: "2027-03-31",
          },
        },
      },
    );
    const foreign = await foreignAuthResponse.json();
    const categoryResponse = await request.post(
      `${backend}/api/finance/expense-categories`,
      {
        data: { name: "Other" },
        headers: { Authorization: `Bearer ${foreign.token}` },
      },
    );
    const category = await categoryResponse.json();
    const foreignRead = await page.request.get(
      `/api/backend/finance/expenses?categoryId=${category.id}`,
    );
    expect(foreignRead.status()).toBe(404);
    expect(foreignRead.headers()["content-type"]).toContain(
      "application/problem+json",
    );
    await page.goto("/dashboard/finance/income");
    await page
      .getByRole("button", { name: "Create income", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Create income" });
    await dialog.getByLabel(/^Source/).fill("Conflict test");
    await dialog.getByLabel(/^Amount \(PKR\)/).fill("5");
    await page.route("**/api/backend/finance/incomes", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            status: 409,
            contentType: "application/problem+json",
            body: JSON.stringify({
              status: 409,
              title: "Conflict",
              detail: "Finance numbering changed; please retry this record.",
            }),
          })
        : route.continue(),
    );
    await dialog
      .getByRole("button", { name: "Create income", exact: true })
      .click();
    await expect(
      page
        .getByText("Finance numbering changed; please retry this record.", {
          exact: true,
        })
        .first(),
    ).toBeVisible();
    await expect(dialog.getByLabel(/^Source/)).toHaveValue("Conflict test");
  });
});
