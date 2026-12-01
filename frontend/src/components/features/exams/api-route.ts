import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import { canMarkAttendance } from "@/components/features/attendance/roles";

export async function handleExamRequest(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  try {
    const session = await auth();
    if (!session?.token || session.error)
      throw new ApiError(401, { title: "Sign in to continue.", status: 401 });
    const segments = (await context.params).path ?? [];
    if (segments.some((part) => !/^[A-Za-z0-9_-]{1,100}$/.test(part)))
      throw new ApiError(404, { title: "Not found.", status: 404 });
    const joined = segments.join("/"),
      id = "[A-Za-z0-9_-]{1,100}";
    let methods: string[] | undefined;
    if (!joined || joined === "types" || joined === "grades")
      methods = ["GET", "POST"];
    else if (new RegExp(`^types/${id}/active$`).test(joined))
      methods = ["PATCH"];
    else if (new RegExp(`^(types|grades)/${id}$`).test(joined))
      methods = ["PUT", "DELETE"];
    else if (new RegExp(`^${id}/status$`).test(joined)) methods = ["POST"];
    else if (new RegExp(`^${id}/(subjects|marks)$`).test(joined))
      methods = ["GET", "POST"];
    else if (new RegExp(`^${id}/subjects/${id}$`).test(joined))
      methods = ["PUT", "DELETE"];
    else if (new RegExp(`^${id}/report-cards(?:/${id})?$`).test(joined))
      methods = ["GET"];
    else if (segments.length === 1) methods = ["GET", "PUT", "DELETE"];
    if (!methods) throw new ApiError(404, { title: "Not found.", status: 404 });
    if (!methods.includes(request.method))
      throw new ApiError(405, { title: "Method not allowed.", status: 405 });
    if (
      request.method !== "GET" &&
      (request.headers.get("origin") !== request.nextUrl.origin ||
        !canMarkAttendance(session.user.role))
    )
      throw new ApiError(403, {
        title: "Only school administrators can change examinations.",
        status: 403,
      });
    const result = await apiClient(`/exams${joined ? `/${joined}` : ""}`, {
      method: request.method,
      query: Object.fromEntries(request.nextUrl.searchParams),
      body: ["GET", "DELETE"].includes(request.method)
        ? undefined
        : await readJson(request),
    });
    return NextResponse.json(result, {
      status:
        request.method === "POST" && ["", "types", "grades"].includes(joined)
          ? 201
          : 200,
    });
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json(error.problem, {
        status: error.status,
        headers: { "Content-Type": "application/problem+json" },
      });
    console.error("Examinations request failed", error);
    return NextResponse.json(
      {
        title: "The examinations request could not be completed.",
        status: 500,
      },
      { status: 500, headers: { "Content-Type": "application/problem+json" } },
    );
  }
}
