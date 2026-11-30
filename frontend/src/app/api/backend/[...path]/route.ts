import { NextResponse, type NextRequest } from "next/server";
import { apiClient, apiListAll } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";
import {
  getCampusData,
  getOverview,
  getStudent,
  getStudents,
} from "@/lib/school-data";
import type { StudentStatus } from "@/types/api";

type Context = { params: Promise<{ path: string[] }> };
async function handle(request: NextRequest, context: Context) {
  try {
    const { path } = await context.params;
    if (
      path.length > 2 ||
      path.some((segment) => !/^[A-Za-z0-9_-]{1,100}$/.test(segment)) ||
      ![
        "campuses",
        "classes",
        "sections",
        "subjects",
        "students",
        "settings",
        "overview",
      ].includes(path[0])
    )
      return NextResponse.json(
        { title: "Not found.", status: 404 },
        { status: 404 },
      );
    if (
      request.method !== "GET" &&
      request.headers.get("origin") !== request.nextUrl.origin
    )
      return NextResponse.json(
        { title: "Invalid request origin.", status: 403 },
        { status: 403 },
      );
    const query = Object.fromEntries(request.nextUrl.searchParams);
    if (request.method === "GET") {
      if (path[0] === "overview")
        return NextResponse.json(await getOverview(query.campusId ?? ""));
      if (path[0] === "classes" && path.length === 1 && query.campusId)
        return NextResponse.json({
          items: (await getCampusData(query.campusId)).classes,
        });
      if (path[0] === "students" && path.length === 2)
        return NextResponse.json(await getStudent(path[1]));
      if (path[0] === "students" && path.length === 1) {
        const page = Number(query.page ?? 1),
          pageSize = Number(query.pageSize ?? 20);
        if (
          !Number.isSafeInteger(page) ||
          page < 1 ||
          !Number.isInteger(pageSize) ||
          pageSize < 1 ||
          pageSize > 100 ||
          (query.status && !["ACTIVE", "LEFT", "ALL"].includes(query.status))
        )
          throw new ApiError(400, {
            status: 400,
            title: "Invalid student filters or pagination.",
          });
        return NextResponse.json(
          await getStudents({
            campusId: query.campusId ?? "",
            classId: query.classId,
            sectionId: query.sectionId,
            status: query.status as StudentStatus | "ALL" | undefined,
            search: query.search,
            page,
            pageSize,
          }),
        );
      }
      if (
        ["campuses", "classes", "sections", "subjects"].includes(path[0]) &&
        path.length === 1
      )
        return NextResponse.json({
          items: await apiListAll(`/${path[0]}`, query),
        });
    }
    const body: unknown =
      request.method === "GET" || request.method === "DELETE"
        ? undefined
        : await readJson(request);
    return NextResponse.json(
      await apiClient(`/${path.join("/")}`, {
        method: request.method,
        query,
        body,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError)
      return NextResponse.json(error.problem, { status: error.status });
    console.error("API adapter request failed", error);
    return NextResponse.json(
      { title: "The request could not be completed.", status: 500 },
      { status: 500 },
    );
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
