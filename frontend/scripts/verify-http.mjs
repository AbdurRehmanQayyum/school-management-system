import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// Native HTTP integration tests. No browser automation or mocked API.
// Run against a disposable, migrated and DEMO-seeded .NET backend.
const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
let assertions = 0;
const check = (value, message) => {
  assert.ok(value, message);
  assertions++;
};
class Client {
  cookies = new Map();
  async request(
    path,
    { method = "GET", body, rawBody, status = 200, headers = {} } = {},
  ) {
    const requestHeaders = {
      Cookie: [...this.cookies]
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
      ...headers,
    };
    if (rawBody !== undefined)
      requestHeaders["Content-Type"] = "application/json";
    if (
      body &&
      !(body instanceof FormData) &&
      !(body instanceof URLSearchParams)
    )
      requestHeaders["Content-Type"] = "application/json";
    if (method !== "GET") requestHeaders.Origin ??= base;
    const response = await fetch(base + path, {
      method,
      headers: requestHeaders,
      body:
        rawBody !== undefined
          ? rawBody
          : body === undefined
            ? undefined
            : body instanceof FormData || body instanceof URLSearchParams
              ? body
              : JSON.stringify(body),
      redirect: "manual",
    });
    for (const cookie of response.headers.getSetCookie()) {
      const part = cookie.split(";", 1)[0];
      const split = part.indexOf("=");
      const key = part.slice(0, split),
        value = part.slice(split + 1);
      if (!value || /max-age=0(?:;|$)/i.test(cookie)) this.cookies.delete(key);
      else this.cookies.set(key, value);
    }
    const text = await response.text();
    assert.equal(
      response.status,
      status,
      `${method} ${path}: expected ${status}, got ${response.status}; ${text.slice(0, 400)}`,
    );
    assertions++;
    return {
      response,
      text,
      data: response.headers.get("content-type")?.includes("application/json")
        ? JSON.parse(text)
        : null,
    };
  }
  async login(schoolCode, username, password, valid = true) {
    const csrf = (await this.request("/api/auth/csrf")).data.csrfToken;
    const result = await this.request("/api/auth/callback/credentials", {
      method: "POST",
      body: new URLSearchParams({
        csrfToken: csrf,
        schoolCode,
        username,
        password,
        callbackUrl: `${base}/dashboard`,
      }),
      headers: { "X-Auth-Return-Redirect": "1" },
    });
    check(
      valid
        ? !result.data.url.includes("error=")
        : result.data.url.includes("CredentialsSignin"),
      valid
        ? "Auth.js establishes the principal session"
        : "Wrong credentials have a generic failure",
    );
  }
  async logout() {
    const csrf = (await this.request("/api/auth/csrf")).data.csrfToken;
    await this.request("/api/auth/signout", {
      method: "POST",
      body: new URLSearchParams({
        csrfToken: csrf,
        callbackUrl: `${base}/login`,
      }),
      headers: { "X-Auth-Return-Redirect": "1" },
    });
    check(
      ![...this.cookies.keys()].some((key) => key.includes("session-token")),
      "Logout deletes session cookies",
    );
  }
}

const demo = new Client();
await demo.request("/dashboard/classes", { status: 307 });
check(
  (await demo.request("/login")).text.includes("Good to see you again."),
  "Login page renders",
);
await demo.request("/signup");
await demo.request("/api/backend/settings", { status: 401 });
await demo.login("DEMO", "admin", "WrongPassword123", false);
await demo.login("DEMO", "admin", "admin12345");
const session = (await demo.request("/api/auth/session")).data;
check(
  session.user.role === "PRINCIPAL" &&
    session.user.schoolName === "Demo School" &&
    session.token,
  "Session carries typed principal identity and backend JWT",
);
check(
  [...demo.cookies.keys()].some((key) => key.includes("session-token")),
  "Auth.js session is cookie-based",
);
const dashboard = await demo.request("/dashboard");
check(
  dashboard.text.includes("Welcome back, admin.") &&
    dashboard.text.includes("Session unavailable"),
  "Dashboard and session badge render",
);
const seededClasses = (await demo.request("/api/backend/classes")).data.items;
const campuses = (await demo.request("/api/backend/campuses")).data.items;
const main = campuses[0];
const classes = (await demo.request(`/api/backend/classes?campusId=${main.id}`))
  .data.items;
check(
  classes.length === 5 &&
    classes.every(
      (item) => item.sections.length === 2 && item.studentCount === 6,
    ),
  "Class sections and active student counts are derived correctly",
);
const seededStudents = (
  await demo.request(`/api/backend/students?campusId=${main.id}`)
).data;
check(
  seededStudents.total === 30 &&
    seededStudents.items.length === 20 &&
    seededStudents.suggestedAdmissionNo === "ADM-00031",
  "Server-side campus pagination and admission suggestion",
);
await demo.logout();
await demo.request("/dashboard", { status: 307 });

const client = new Client();
await client.request("/api/setup", {
  method: "POST",
  rawBody: "{",
  status: 400,
});
const code = `HTTP_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
const setup = {
  school: {
    name: "Crescent Public School",
    code,
    ownerName: "Ahmed Khan",
    phone: "03001234567",
    address: "Lahore, Pakistan",
  },
  campusName: "Main Campus",
  principal: {
    name: "Ahmed Khan",
    username: "principal",
    password: "Principal12345",
  },
  session: { name: "2026-27", startDate: "2026-04-01", endDate: "2027-03-31" },
};
await client.request("/api/setup", {
  method: "POST",
  body: { ...setup, school: { ...setup.school, name: "" } },
  status: 400,
});
await client.request("/api/setup", { method: "POST", body: setup });
await client.request("/api/setup", {
  method: "POST",
  body: setup,
  status: 409,
});
await client.login(code, "principal", "Principal12345");
await client.request("/api/active-campus", {
  method: "POST",
  rawBody: "{",
  status: 400,
});
await client.request("/api/backend/classes", {
  method: "POST",
  rawBody: "{",
  status: 400,
});
const firstCampus = (await client.request("/api/backend/campuses")).data
  .items[0];
const secondCampus = (
  await client.request("/api/backend/campuses", {
    method: "POST",
    body: { name: "City Campus" },
  })
).data;
const switched = await client.request("/api/active-campus", {
  method: "POST",
  body: { campusId: secondCampus.id },
});
check(
  switched.response.headers
    .getSetCookie()
    .some(
      (cookie) =>
        cookie.includes("activeCampusId=") &&
        cookie.includes("HttpOnly") &&
        cookie.includes("SameSite=lax"),
    ),
  "Campus cookie is HttpOnly and SameSite=Lax",
);
check(
  (await client.request("/dashboard/classes")).text.includes("City Campus"),
  "The shell reads the selected campus cookie",
);
const createdClass = (
  await client.request("/api/backend/classes", {
    method: "POST",
    body: { campusId: secondCampus.id, name: "Class 6", level: 6 },
  })
).data;
const createdSection = (
  await client.request("/api/backend/sections", {
    method: "POST",
    body: { classId: createdClass.id, name: "A" },
  })
).data;
await client.request(`/api/backend/sections/${createdSection.id}`, {
  method: "PATCH",
  body: { name: "B" },
});
const subject = (
  await client.request("/api/backend/subjects", {
    method: "POST",
    body: { classId: createdClass.id, name: "English" },
  })
).data;
await client.request("/api/backend/subjects", {
  method: "POST",
  body: { classId: createdClass.id, name: "English" },
  status: 409,
});
await client.request(`/api/backend/subjects/${subject.id}`, {
  method: "PATCH",
  body: { name: "English Language" },
});
const invalidClass = await client.request("/api/backend/classes", {
  method: "POST",
  body: { campusId: secondCampus.id, name: "", level: -1 },
  status: 400,
});
check(
  invalidClass.data.errors.name && invalidClass.data.errors.level,
  "Backend field errors are preserved",
);
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJ1kAAAAASUVORK5CYII=",
  "base64",
);
const file = new FormData();
file.set("file", new File([png], "student.png", { type: "image/png" }));
const photo = (
  await client.request("/api/upload", {
    method: "POST",
    body: file,
    status: 201,
  })
).data;
check(
  photo.photoUrl.startsWith("/api/uploads/"),
  "Photo upload returns a protected image URL",
);
await client.request(photo.photoUrl);
const badFile = new FormData();
badFile.set(
  "file",
  new File(["<svg></svg>"], "fake.png", { type: "image/png" }),
);
await client.request("/api/upload", {
  method: "POST",
  body: badFile,
  status: 400,
});
const student = (
  await client.request("/api/backend/students", {
    method: "POST",
    body: {
      campusId: secondCampus.id,
      sectionId: createdSection.id,
      admissionNo: "HTTP-001",
      name: "Hassan Ahmed",
      fatherName: "Muhammad Ahmed",
      rollNo: 1,
      dateOfBirth: "2015-05-12",
      gender: "M",
      mobile: "03001234567",
      address: "Lahore, Pakistan",
      monthlyDiscount: 100,
      photoUrl: photo.photoUrl,
    },
  })
).data;
const list = (
  await client.request(
    `/api/backend/students?campusId=${secondCampus.id}&classId=${createdClass.id}&sectionId=${createdSection.id}&search=HASSAN&status=ACTIVE&pageSize=1`,
  )
).data;
check(
  list.total === 1 &&
    list.items[0].className === "Class 6" &&
    list.items[0].sectionName === "B",
  "Dependent class/section and case-insensitive search filters",
);
check(
  (await client.request(`/dashboard/students/${student.id}`)).text.includes(
    "Hassan Ahmed",
  ),
  "Student profile server-renders real saved data",
);
check(
  (await client.request(`/api/backend/students/${student.id}`)).data
    .monthlyDiscount === 100,
  "Student profile retains integer rupees",
);
await client.request(`/api/backend/students/${student.id}`, {
  method: "PATCH",
  body: { status: "LEFT" },
});
check(
  (
    await client.request(
      `/api/backend/students?campusId=${secondCampus.id}&status=ACTIVE`,
    )
  ).data.total === 0,
  "Mark as left hides active enrollment",
);
check(
  (
    await client.request(
      `/api/backend/students?campusId=${secondCampus.id}&status=LEFT`,
    )
  ).data.total === 1,
  "Left filter retains the student record",
);
await client.request(`/api/backend/students/${student.id}`, {
  method: "PATCH",
  body: { status: "ACTIVE" },
});
check(
  (
    await client.request(
      `/api/backend/students?campusId=${secondCampus.id}&status=ACTIVE`,
    )
  ).data.total === 1,
  "Restore returns the student to active enrollment",
);
await client.request(`/api/backend/sections/${createdSection.id}`, {
  method: "DELETE",
  status: 409,
});
await client.request(`/api/backend/classes/${createdClass.id}`, {
  method: "DELETE",
  status: 409,
});
await client.request("/api/active-campus", {
  method: "POST",
  body: { campusId: firstCampus.id },
});
const emptyCampus = await client.request("/dashboard/classes");
check(
  emptyCampus.text.includes("Build your first classroom") &&
    !emptyCampus.text.includes(">Class 6<"),
  "Switching campus changes the class list",
);
check(
  (await client.request(`/api/backend/students?campusId=${firstCampus.id}`))
    .data.total === 0,
  "Students remain campus-scoped",
);
await client.request("/api/active-campus", {
  method: "POST",
  body: { campusId: secondCampus.id },
});
await client.request(`/api/backend/classes/${seededClasses[0].id}`, {
  status: 404,
});
await client.request(`/api/backend/students/${seededStudents.items[0].id}`, {
  status: 404,
});
await client.request("/api/active-campus", {
  method: "POST",
  body: { campusId: main.id },
  status: 404,
});
await client.request(`/api/backend/students?campusId=${main.id}`, {
  status: 404,
});
await demo.login("DEMO", "admin", "admin12345");
await demo.request(photo.photoUrl, { status: 404 });
await demo.logout();
await demo.request(photo.photoUrl, { status: 401 });
await client.request("/api/backend/settings", {
  method: "PATCH",
  body: {
    name: "Crescent Model School",
    phone: "03112223344",
    lateFine: 75,
    passingPercentage: 55,
  },
});
const settings = (await client.request("/api/backend/settings")).data;
check(
  settings.phone === "03112223344" &&
    settings.lateFine === 75 &&
    settings.passingPercentage === 55,
  "Settings changes persist",
);
const settingsHtml = await client.request("/dashboard/settings");
check(
  settingsHtml.text.includes("Crescent Model School") &&
    settingsHtml.text.includes("03112223344"),
  "Saved school details survive a fresh server render",
);
await client.request(
  `/api/backend/students?campusId=${secondCampus.id}&page=0`,
  { status: 400 },
);
await client.request("/api/backend/classes", {
  method: "POST",
  body: { campusId: secondCampus.id, name: "Blocked", level: 1 },
  headers: { Origin: "https://untrusted.example" },
  status: 403,
});
for (const feature of [
  "fees",
  "attendance",
  "exams",
  "finance",
  "homework",
  "teachers",
])
  check(
    (await client.request(`/dashboard/${feature}`)).text.includes(
      "This module will be available in a later phase.",
    ),
    `${feature} is a ComingSoon page`,
  );
await client.request(`/api/backend/subjects/${subject.id}`, {
  method: "DELETE",
});
await client.request(`/api/backend/subjects/${subject.id}`, { status: 404 });
const spareClass = (
  await client.request("/api/backend/classes", {
    method: "POST",
    body: { campusId: secondCampus.id, name: "Temporary class", level: 1 },
  })
).data;
await client.request(`/api/backend/classes/${spareClass.id}`, {
  method: "PATCH",
  body: { name: "Renamed class" },
});
const spareSection = (
  await client.request("/api/backend/sections", {
    method: "POST",
    body: { classId: spareClass.id, name: "A" },
  })
).data;
await client.request(`/api/backend/sections/${spareSection.id}`, {
  method: "DELETE",
});
await client.request(`/api/backend/classes/${spareClass.id}`, {
  method: "DELETE",
});
await client.logout();
await client.request("/dashboard", { status: 307 });
await client.request("/api/backend/settings", { status: 401 });
console.log(
  `PASS: ${assertions} HTTP integration assertions against Auth.js and the real .NET API.`,
);
