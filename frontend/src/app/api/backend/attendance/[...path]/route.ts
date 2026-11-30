import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import { canMarkAttendance } from "@/components/features/attendance/roles";
async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const session = await auth();
    if (!session?.token || session.error)
      throw new ApiError(401, { title: "Sign in to continue.", status: 401 });
    const path = (await context.params).path.join("/");
    if (
      !/^(mark|sheet|grid|absentees|reports\/low|students\/[A-Za-z0-9_-]+\/summary)$/.test(
        path,
      )
    )
      throw new ApiError(404, { title: "Not found.", status: 404 });
    if (
      (path === "mark" && request.method !== "POST") ||
      (path !== "mark" && request.method !== "GET")
    )
      throw new ApiError(405, { title: "Method not allowed.", status: 405 });
    if (
      request.method === "POST" &&
      (request.headers.get("origin") !== request.nextUrl.origin ||
        !canMarkAttendance(session.user.role))
    )
      throw new ApiError(403, {
        title: "Only school administrators can mark attendance.",
        status: 403,
      });
    const result = await apiClient(`/attendance/${path}`, {
      method: request.method,
      query: Object.fromEntries(request.nextUrl.searchParams),
      body: request.method === "POST" ? await readJson(request) : undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json(error.problem, { status: error.status });
    console.error("Attendance request failed", error);
    return NextResponse.json(
      { title: "Attendance could not be loaded.", status: 500 },
      { status: 500 },
    );
  }
}
export const GET = handle;
export const POST = handle;
