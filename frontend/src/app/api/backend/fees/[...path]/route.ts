import { NextResponse, type NextRequest } from "next/server";
import { apiClient, apiListAll } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import { auth } from "@/lib/auth";
import { canManageFees } from "@/lib/fees/money";
import type { Student, PagedResult } from "@/types/api";

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    const session = await auth();
    if (!session?.token || session.error)
      throw new ApiError(401, { title: "Sign in to continue.", status: 401 });
    const { path } = await context.params;
    const joined = path.join("/");
    const valid =
      /^(heads(?:\/[A-Za-z0-9_-]+(?:\/active)?)?|plans\/[A-Za-z0-9_-]+|bills(?:\/generate|\/[A-Za-z0-9_-]+(?:\/waive)?)?|payments(?:\/[A-Za-z0-9_-]+)?|reports\/defaulters|lookups\/(students|rolls))$/.test(
        joined,
      );
    if (!valid) throw new ApiError(404, { title: "Not found.", status: 404 });
    if (request.method !== "GET") {
      if (
        request.headers.get("origin") !== request.nextUrl.origin ||
        !canManageFees(session.user.role)
      )
        throw new ApiError(403, {
          title: "Only school administrators can change fees.",
          status: 403,
        });
      if (path[0] === "lookups")
        throw new ApiError(405, { title: "Method not allowed.", status: 405 });
    }
    const query = Object.fromEntries(request.nextUrl.searchParams);
    if (joined === "lookups/rolls")
      return NextResponse.json(
        (await apiListAll<Student>("/students")).map((student) => ({
          id: student.id,
          rollNo: student.rollNo,
        })),
      );
    if (joined === "lookups/students")
      return NextResponse.json(
        await apiClient<PagedResult<Student>>("/students", {
          query: { search: query.search, page: 1, pageSize: 20 },
        }),
      );
    const result = await apiClient(`/fees/${joined}`, {
      method: request.method,
      query,
      body: ["GET", "DELETE"].includes(request.method)
        ? undefined
        : await readJson(request),
    });
    return NextResponse.json(result, {
      status:
        request.method === "POST" && ["heads", "payments"].includes(joined)
          ? 201
          : 200,
    });
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json(error.problem, { status: error.status });
    console.error("Fees API request failed", error);
    return NextResponse.json(
      { title: "The fees request could not be completed.", status: 500 },
      { status: 500 },
    );
  }
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
