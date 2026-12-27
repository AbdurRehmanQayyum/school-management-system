import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { apiClient, apiListAll } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import {
  isTeacherRole,
  isStaffRole,
  canManageTeacherAccounts,
} from "@/components/features/attendance/roles";
import type { Class, Section, Subject } from "@/types/api";
import type { TeacherMe } from "@/types/teachers";
export async function handleTeacherRequest(
  module: "teachers" | "teaching",
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  try {
    const session = await auth();
    if (!session?.token || session.error)
      throw new ApiError(401, { status: 401, title: "Sign in to continue." });
    const parts = (await context.params).path ?? [];
    if (parts.some((p) => !/^[A-Za-z0-9_-]{1,100}$/.test(p)))
      throw new ApiError(404, { status: 404, title: "Not found." });
    const joined = parts.join("/"),
      id = "[A-Za-z0-9_-]{1,100}";
    let methods: string[] = [];
    if (module === "teaching") {
      if (!isTeacherRole(session.user.role))
        throw new ApiError(403, {
          status: 403,
          title: "Teacher access required.",
        });
      if (
        [
          "me",
          "students",
          "attendance/sheet",
          "attendance/grid",
          "announcements",
        ].includes(joined)
      )
        methods = ["GET"];
      else if (joined === "attendance/mark") methods = ["POST"];
      else if (new RegExp("^exams/" + id + "/marks$").test(joined))
        methods = ["GET", "POST"];
      else if (joined === "homework") methods = ["GET", "POST"];
      else if (new RegExp("^homework/" + id + "$").test(joined))
        methods = ["PUT"];
    } else {
      if (!isStaffRole(session.user.role))
        throw new ApiError(403, {
          status: 403,
          title: "Staff access required.",
        });
      if (!joined) methods = ["GET", "POST"];
      else if (joined === "options") methods = ["GET"];
      else if (new RegExp("^" + id + "/assignments$").test(joined))
        methods = ["GET", "PUT"];
      else if (
        new RegExp(
          "^" + id + "/(account|reset-password|activate|deactivate)$",
        ).test(joined)
      ) {
        if (!canManageTeacherAccounts(session.user.role))
          throw new ApiError(403, {
            status: 403,
            title: "Account management requires an administrator.",
          });
        methods = parts[1] === "account" ? ["GET", "POST"] : ["POST"];
      } else if (
        new RegExp("^" + id + "$").test(joined) &&
        !["me", "assignments", "options"].includes(joined)
      )
        methods = ["GET", "PUT", "DELETE"];
    }
    if (!methods.length)
      throw new ApiError(404, { status: 404, title: "Not found." });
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
    if (module === "teachers" && joined === "options") {
      const [classes, me] = await Promise.all([
        apiListAll<Class>("/classes"),
        apiClient<{ activeSession: TeacherMe["activeSession"] }>("/auth/me"),
      ]);
      const groups = await Promise.all(
        classes.map(async (c) => ({
          sections: await apiListAll<Section>("/sections", { classId: c.id }),
          subjects: await apiListAll<Subject>("/subjects", { classId: c.id }),
        })),
      );
      result = {
        classes,
        sections: groups.flatMap((g) => g.sections),
        subjects: groups.flatMap((g) => g.subjects),
        activeSession: me.activeSession,
      };
    } else if (module === "teaching" && joined === "me") {
      const [me, current] = await Promise.all([
        apiClient<Omit<TeacherMe, "activeSession">>("/teachers/me"),
        apiClient<{ activeSession: TeacherMe["activeSession"] }>("/auth/me"),
      ]);
      result = { ...me, activeSession: current.activeSession };
    } else {
      const path =
        module === "teachers"
          ? "/teachers" + (joined ? "/" + joined : "")
          : joined === "students"
            ? "/teachers/me/students"
            : "/" + joined;
      const bodyless =
        ["GET", "DELETE"].includes(request.method) ||
        /\/(reset-password|activate|deactivate)$/.test(path);
      result = await apiClient(path, {
        method: request.method,
        query: Object.fromEntries(request.nextUrl.searchParams),
        body: bodyless ? undefined : await readJson(request),
      });
    }
    return NextResponse.json(result ?? null, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const problem =
      error instanceof ApiError
        ? error.problem
        : { status: 500, title: "The request could not be completed." };
    return NextResponse.json(problem, {
      status: problem.status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/problem+json",
      },
    });
  }
}
