import { readFileSync } from "node:fs";
import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import {
  amountInWords,
  autoAllocate,
  canManageFees,
  discountNet,
  money,
  totalMoney,
} from "../src/lib/fees/money";
import { feeHeadSchema, paymentSchema } from "../src/lib/fees/validation";
import type { Bill, Payment, Defaulter } from "../src/types/fees";

test("discounts use decimal cents, half-up rounding and zero floor", () => {
  expect(discountNet(333.35, "PERCENT", 10)).toBe(300.01);
  expect(discountNet(100, "FIXED", 20.25)).toBe(79.75);
  expect(discountNet(100, "FIXED", 101)).toBe(0);
  expect(discountNet(100, "PERCENT", 110)).toBe(0);
  expect(totalMoney([0.1, 0.2, 99.7])).toBe(100);
  expect(amountInWords(3500)).toBe("Rupees Three Thousand Five Hundred Only");
  expect(money(3500)).toContain("3,500");
});
test("fee head schema rejects missing names, negative and fractional-paisa amounts", () => {
  const valid = {
    name: "Tuition",
    code: "TUITION",
    classId: "",
    amount: 3500,
    frequency: "MONTHLY",
    isActive: true,
  };
  expect(feeHeadSchema.safeParse(valid).success).toBeTruthy();
  for (const patch of [
    { name: "" },
    { code: "" },
    { amount: -1 },
    { amount: 0.001 },
  ])
    expect(feeHeadSchema.safeParse({ ...valid, ...patch }).success).toBeFalsy();
});
test("manual payment validation rejects mismatched sums and over-allocation", () => {
  const bill = {
    id: "b1",
    netAmount: 100,
    paidAmount: 25,
    status: "PARTIALLY_PAID",
    dueDate: "2026-09-10",
    createdAt: "2026-09-01",
    billNo: "B1",
  } as Bill;
  const valid = {
    studentId: "s1",
    amount: 50,
    method: "CASH",
    note: "",
    manual: true,
    allocations: [{ billId: "b1", amount: 50 }],
  };
  const schema = paymentSchema([bill]);
  expect(schema.safeParse(valid).success).toBeTruthy();
  expect(
    schema.safeParse({
      ...valid,
      allocations: [{ billId: "b1", amount: 49.99 }],
    }).success,
  ).toBeFalsy();
  expect(
    schema.safeParse({
      ...valid,
      amount: 76,
      allocations: [{ billId: "b1", amount: 76 }],
    }).success,
  ).toBeFalsy();
  expect(
    schema.safeParse({ ...valid, amount: 76, manual: false }).success,
  ).toBeFalsy();
  expect(autoAllocate([bill], 50)).toEqual([{ billId: "b1", amount: 50 }]);
});
test("fees role policy includes legacy principal and excludes lower roles", () => {
  for (const role of ["ADMIN", "SUPER_ADMIN", "PRINCIPAL"])
    expect(canManageFees(role)).toBeTruthy();
  for (const role of ["TEACHER", "STUDENT", undefined])
    expect(canManageFees(role)).toBeFalsy();
});

test.describe("Fees against the real backend", () => {
  let code: string,
    token: string,
    studentId: string,
    classId: string,
    monthlyId: string,
    oneTimeId: string,
    receipt: Payment;
  let bill: Bill;
  const backend = process.env.E2E_BACKEND_URL ?? "http://localhost:5000";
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
  async function select(page: Page, label: string, option: string) {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  }
  async function login(page: Page) {
    await page.goto("/login");
    await page.getByLabel("School code", { exact: true }).fill(code);
    await page.getByLabel("Username", { exact: true }).fill("admin");
    await page.getByLabel("Password", { exact: true }).fill("FeesTest12345");
    await page.getByRole("button", { name: "Sign in to your school" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }
  test.beforeAll(async ({ request }) => {
    code = `FEESUI_${Date.now()}`;
    const auth = await api(request, "/auth/setup", "POST", {
      school: { name: "Fees UI Test School", code },
      campusName: "Main Campus",
      principal: {
        name: "Test Principal",
        username: "admin",
        password: "FeesTest12345",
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
    for (let level = 2; level <= 21; level++)
      await api(request, "/classes", "POST", {
        campusId,
        name: `Class ${level}`,
        level: Math.min(level, 14),
      });
    const sectionId = (
      await api(request, "/sections", "POST", { classId, name: "A" })
    ).id;
    monthlyId = (
      await api(request, "/fees/heads", "POST", {
        name: "Tuition",
        code: "TUITION",
        classId: null,
        amount: 1000,
        frequency: "MONTHLY",
        isActive: true,
      })
    ).id;
    oneTimeId = (
      await api(request, "/fees/heads", "POST", {
        name: "Admission",
        code: "ADMISSION",
        classId: null,
        amount: 3000,
        frequency: "ONE_TIME",
        isActive: true,
      })
    ).id;
    for (let i = 1; i <= 21; i++) {
      const student = await api(request, "/students", "POST", {
        campusId,
        sectionId,
        admissionNo: `ST-${i}`,
        rollNo: i,
        name: `Fee Student ${String(i).padStart(2, "0")}`,
        fatherName: "Ahmed Khan",
      });
      if (i === 1) studentId = student.id;
      await api(request, `/fees/plans/${student.id}`, "PUT", {
        items: [
          { feeHeadId: monthlyId },
          ...(i === 1 ? [{ feeHeadId: oneTimeId }] : []),
        ],
      });
    }
    await api(request, "/fees/bills/generate", "POST", {
      mode: "MONTHLY",
      year: 2026,
      month: 9,
    });
    bill = (await api(request, `/fees/bills?studentId=${studentId}`)).items[0];
    receipt = await api(request, "/fees/payments", "POST", {
      studentId,
      amount: 100,
      method: "CASH",
      note: "First installment",
    });
  });
  test("fee head dialog validates, creates, edits, filters and preserves conflict details", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/fees/heads");
    await page
      .getByRole("button", { name: "Add fee head", exact: true })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await select(page, "Fee head class", "Class 21");
    await select(page, "Fee head class", "All classes");
    await dialog.getByRole("button", { name: "Create fee head" }).click();
    await expect(dialog.getByText("Enter a fee head name.")).toBeVisible();
    await dialog.locator("#fee-name").fill("Transport");
    await dialog.locator("#fee-code").fill("TRANSPORT");
    await dialog.getByLabel("Amount (PKR)").fill("-1");
    await dialog.getByRole("button", { name: "Create fee head" }).click();
    await expect(dialog.getByText(/Use a nonnegative amount/)).toBeVisible();
    await dialog.getByLabel("Amount (PKR)").fill("250.50");
    await dialog.getByRole("button", { name: "Create fee head" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("row", { name: /Transport/ })).toBeVisible();
    await page.getByRole("button", { name: "Edit Transport" }).click();
    await dialog.locator("#fee-name").fill("Transport revised");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByRole("row", { name: /Transport revised/ }),
    ).toBeVisible();
    await page
      .getByRole("switch", { name: "Active status for Transport revised" })
      .click();
    await select(page, "Filter fee heads by active status", "Inactive");
    await expect(
      page.getByRole("row", { name: /Transport revised/ }),
    ).toBeVisible();
    await expect(page.getByRole("row", { name: /Tuition/ })).toHaveCount(0);
    await select(page, "Filter fee heads by active status", "All statuses");
    await page
      .getByRole("button", { name: "Delete Tuition", exact: true })
      .click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete fee head" })
      .click();
    await expect(page.getByText(/in use/i)).toBeVisible();
  });
  test("student row opens plan and discount totals update before replacing", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/students");
    await page
      .getByRole("button", { name: "Actions for Fee Student 01" })
      .click();
    await page.getByRole("menuitem", { name: "Fee Plan" }).click();
    await expect(page).toHaveURL(new RegExp(`/students/${studentId}/fees$`));
    await select(page, "Discount type for Tuition", "Percent");
    await page.getByLabel("Discount value for Tuition").fill("10");
    await expect(page.getByTestId("monthly-total")).toContainText("900");
    await select(page, "Discount type for Tuition", "Fixed (PKR)");
    await page.getByLabel("Discount value for Tuition").fill("150");
    await expect(page.getByTestId("monthly-total")).toContainText("850");
    await page.getByRole("button", { name: "Save fee plan" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("entire set");
    await page.getByRole("button", { name: "Replace fee plan" }).click();
    await expect(
      page.getByText("Fee plan saved", { exact: true }),
    ).toBeVisible();
  });
  test("bill filters send actual contract values and status badges have correct colors", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/fees/bills");
    await page.getByLabel("Filter by year").fill("2026");
    await select(page, "Filter by month", "September");
    await select(page, "Filter by status", "Partially paid");
    await expect(
      page.getByRole("row", { name: /Fee Student 01/ }),
    ).toBeVisible();
    await expect(
      page.getByText("Partially paid", { exact: true }).last(),
    ).toHaveClass(/status-warning/);
    const request = page.waitForRequest(
      (req) =>
        req.url().includes("/api/backend/fees/bills?") &&
        req.url().includes("status=UNPAID"),
    );
    await select(page, "Filter by status", "Unpaid");
    expect((await request).url()).toContain("month=9");
    await expect(page.getByText("Unpaid", { exact: true }).last()).toHaveClass(
      /status-warning/,
    );
    await page.getByRole("button", { name: "Generate bills" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Re-running is safe");
    await dialog.getByLabel("Year", { exact: true }).fill("2026");
    await dialog.locator("#generate-month").click();
    await page.getByRole("option", { name: "September", exact: true }).click();
    await dialog.getByRole("button", { name: "Generate bills" }).click();
    await expect(page.getByText("0 created · 21 skipped")).toBeVisible();
  });
  test("payment UI blocks bad manual totals and over-allocation, then records immutable receipt", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/dashboard/fees/payments");
    await page
      .getByRole("button", { name: "Record payment", exact: true })
      .first()
      .click();
    await select(page, "Student", "Fee Student 01 · ST-1");
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Amount (PKR)").fill("50");
    await expect(dialog).toContainText("Auto-allocation preview");
    await dialog.getByLabel("Advanced: allocate manually").check();
    await dialog.getByLabel(`Allocation for ${bill.billNo}`).fill("40");
    await dialog
      .getByRole("button", { name: "Record payment", exact: true })
      .click();
    await expect(
      dialog.getByText("Allocation total must equal the payment amount."),
    ).toBeVisible();
    await dialog.getByLabel(`Allocation for ${bill.billNo}`).fill("901");
    await dialog
      .getByRole("button", { name: "Record payment", exact: true })
      .click();
    await expect(
      dialog.getByText("Allocation exceeds the bill's remaining balance."),
    ).toBeVisible();
    await dialog.getByLabel(`Allocation for ${bill.billNo}`).fill("50");
    await dialog
      .getByRole("button", { name: "Record payment", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "View receipt", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /edit|delete/i }),
    ).toHaveCount(0);
  });
  test("defaulter footer and printed report cover all filtered pages", async ({
    page,
    request,
  }) => {
    await login(page);
    await page.goto("/dashboard/fees/defaulters");
    await page.getByLabel("As of date").fill("2027-01-01");
    const report = (await api(
      request,
      "/fees/reports/defaulters?asOf=2027-01-01&pageSize=100",
    )) as { items: Defaulter[] };
    const footer = page.getByTestId("defaulters-totals");
    await expect(footer).toContainText("21 students");
    await expect(footer).toContainText(
      money(totalMoney(report.items.map((row) => row.totalDue))),
    );
    await page.getByRole("button", { name: "Print report" }).click();
    await expect(page.locator("#fee-print-root tbody tr")).toHaveCount(21);
    await expect(page.locator("#fee-print-root")).toContainText("Roll: 1");
    await page.getByRole("button", { name: "Close preview" }).click();
  });
  test("bill and receipt previews print only the sheet with exact copy counts on one A4", async ({
    page,
  }, info) => {
    await login(page);
    await page.goto(`/dashboard/fees/bills/${bill.id}?print=1`);
    await expect(page.locator("#fee-print-root .fee-copy")).toHaveCount(3);
    await expect(page.locator("#fee-print-root .fee-cut")).toHaveCount(2);
    await expect(
      page.getByRole("button", { name: "Print", exact: true }),
    ).toBeEnabled();
    await page.emulateMedia({ media: "print" });
    const paper = page.locator(".fee-sheet");
    expect((await paper.boundingBox())?.width).toBeCloseTo(733.23, 0);
    await expect(page.locator(".fee-print-controls")).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeHidden();
    await page.pdf({
      path: info.outputPath("bill-a4.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    await page.emulateMedia({ media: "screen" });
    await page.screenshot({
      path: info.outputPath("bill-preview.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Close preview" }).click();
    await page.goto(`/dashboard/fees/payments/${receipt.id}?print=1`);
    await expect(page.locator("#fee-print-root .fee-copy")).toHaveCount(2);
    await expect(page.locator("#fee-print-root .fee-cut")).toHaveCount(1);
    await expect(page.locator("#fee-print-root")).toContainText(
      "Rupees One Hundred Only",
    );
    await expect(
      page.getByRole("button", { name: "Print", exact: true }),
    ).toBeEnabled();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".fee-print-controls")).toBeHidden();
    await page.pdf({
      path: info.outputPath("receipt-a4.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
    });
    for (const filename of ["bill-a4.pdf", "receipt-a4.pdf"]) {
      const pdf = readFileSync(info.outputPath(filename), "latin1");
      expect([...pdf.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(1);
      expect(pdf).toMatch(/\/MediaBox\s*\[0 0 594\.\d+ 841\.\d+\]/);
    }
    await page.emulateMedia({ media: "screen" });
    await page.screenshot({
      path: info.outputPath("receipt-preview.png"),
      fullPage: true,
    });
  });
  test("lower-role client session hides fee navigation and every write action", async ({
    page,
  }) => {
    await login(page);
    await page.route("**/api/auth/session", async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      data.user.role = "TEACHER";
      await route.fulfill({ response, json: data });
    });
    for (const [path, label] of [
      ["heads", "Add fee head"],
      ["bills", "Generate bills"],
      ["payments", "Record payment"],
    ]) {
      await page.goto(`/dashboard/fees/${path}`);
      await page.evaluate(() => {
        const channel = new BroadcastChannel("next-auth");
        channel.postMessage({ event: "session" });
        channel.close();
      });
      await expect(
        page.getByRole("button", { name: label, exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: "Fee Heads", exact: true }),
      ).toHaveCount(0);
    }
    await page.goto(`/dashboard/students/${studentId}/fees`);
    await page.evaluate(() => {
      const channel = new BroadcastChannel("next-auth");
      channel.postMessage({ event: "session" });
      channel.close();
    });
    await expect(
      page.getByRole("button", { name: "Save fee plan" }),
    ).toHaveCount(0);
    await expect(page.getByLabel("Discount value for Tuition")).toBeDisabled();
  });
});
