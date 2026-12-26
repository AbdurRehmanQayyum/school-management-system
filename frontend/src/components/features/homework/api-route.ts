import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { apiClient, apiListAll } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import {
  canManageParents,
  canManageSchoolWork,
  isParentRole,
} from "@/components/features/attendance/roles";
import type {
  Class,
  Section,
  Subject,
  Student,
  StudentDetail,
} from "@/types/api";

type Module = "homework" | "announcements" | "parents" | "portal";
type Context = { params: Promise<{ path?: string[] }> };
export async function handleWorkRequest(
  module: Module,
  request: NextRequest,
  context: Context,
) {
  try {
    const session = await auth();
    if (!session?.token || session.error)
      throw new ApiError(401, { status: 401, title: "Sign in to continue." });
    const role = session.user.role;
    const allowed =
      module === "portal"
        ? isParentRole(role)
        : module === "parents"
          ? canManageParents(role)
          : canManageSchoolWork(role);
    if (!allowed)
      throw new ApiError(403, {
        status: 403,
        title: "This account cannot access this area.",
      });
    const path = (await context.params).path ?? [];
    if (path.some((part) => !/^[A-Za-z0-9_-]{1,100}$/.test(part)))
      throw new ApiError(404, { status: 404, title: "Not found." });
    const joined = path.join("/"),
      id = "[A-Za-z0-9_-]{1,100}";
    let methods: string[] | undefined;
    if (module === "portal") {
      if (
        [
          "overview",
          "bills",
          "attendance",
          "report-cards",
          "homework",
          "announcements",
        ].includes(joined) ||
        new RegExp(`^(bills|report-cards)/${id}$`).test(joined)
      )
        methods = ["GET"];
    } else if (module === "parents") {
      if (!joined) methods = ["GET", "POST"];
      else if (joined === "student-options") methods = ["GET"];
      else if (
        new RegExp(`^${id}/(reset-password|activate|deactivate)$`).test(joined)
      )
        methods = ["POST"];
    } else if (!joined) methods = ["GET", "POST"];
    else if (module === "homework" && joined === "options") methods = ["GET"];
    else if (new RegExp(`^${id}$`).test(joined)) methods = ["PUT", "DELETE"];
    if (!methods) throw new ApiError(404, { status: 404, title: "Not found." });
    if (!methods.includes(request.method))
      throw new ApiError(405, { status: 405, title: "Method not allowed." });
    if (
      request.method !== "GET" &&
      request.headers.get("origin") !== request.nextUrl.origin
    )
      throw new ApiError(403, {
        status: 403,
        title: "Invalid request origin.",
      });
    let result: unknown;
    if (module === "homework" && joined === "options") {
      const classes = await apiListAll<Class>("/classes");
      const groups = await Promise.all(
        classes.map(async (item) => {
          const [sections, subjects] = await Promise.all([
            apiListAll<Section>("/sections", { classId: item.id }),
            apiListAll<Subject>("/subjects", { classId: item.id }),
          ]);
          return { sections, subjects };
        }),
      );
      result = {
        classes,
        sections: groups.flatMap((item) => item.sections),
        subjects: groups.flatMap((item) => item.subjects),
      };
    } else if (module === "parents" && joined === "student-options") {
      const [students, classes] = await Promise.all([
        apiListAll<Student>("/students"),
        apiListAll<Class>("/classes"),
      ]);
      const sections = (
        await Promise.all(
          classes.map((item) =>
            apiListAll<Section>("/sections", { classId: item.id }),
          ),
        )
      ).flat();
      const sectionMap = new Map(sections.map((item) => [item.id, item])),
        classMap = new Map(classes.map((item) => [item.id, item]));
      result = students.map((student): StudentDetail => {
        const section = sectionMap.get(student.sectionId);
        return {
          ...student,
          classId: section?.classId ?? "",
          className:
            classMap.get(section?.classId ?? "")?.name ?? "Class unavailable",
          sectionName: section?.name ?? "Section unavailable",
        };
      });
    } else {
      // Only documented portal parameters are forwarded. There is no child override.
      const query = Object.fromEntries(request.nextUrl.searchParams);
      if (module === "portal") {
        const keys =
          joined === "bills"
            ? ["year", "month", "status", "page", "pageSize"]
            : joined === "attendance"
              ? ["year", "month"]
              : joined === "homework"
                ? ["from", "to", "page", "pageSize"]
                : ["page", "pageSize"];
        for (const key of Object.keys(query))
          if (!keys.includes(key)) delete query[key];
      }
      result = await apiClient("/" + module + (joined ? "/" + joined : ""), {
        method: request.method,
        query,
        body:
          ["GET", "DELETE"].includes(request.method) ||
          (module === "parents" && !!joined)
            ? undefined
            : await readJson(request),
      });
    }
    return NextResponse.json(result, {
      status: request.method === "POST" && !joined ? 201 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json(error.problem, {
        status: error.status,
        headers: {
          "Content-Type": "application/problem+json",
          "Cache-Control": "no-store",
        },
      });
    console.error("School work request failed", error);
    return NextResponse.json(
      { status: 500, title: "The request could not be completed." },
      {
        status: 500,
        headers: {
          "Content-Type": "application/problem+json",
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
