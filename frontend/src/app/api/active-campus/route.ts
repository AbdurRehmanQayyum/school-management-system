import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { apiListAll } from "@/lib/api-client";
import type { Campus } from "@/types/api";
import { ApiError } from "@/lib/api-error";
import { readJson } from "@/lib/request";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return NextResponse.json(
      { title: "Invalid request origin." },
      { status: 403 },
    );
  const session = await auth();
  if (!session?.token || session.error || session.user.role !== "PRINCIPAL")
    return NextResponse.json(
      { title: "Sign in to continue." },
      { status: 401 },
    );
  let body: unknown;
  try {
    body = await readJson(request);
  } catch (error) {
    return NextResponse.json(
      error instanceof ApiError ? error.problem : { title: "Invalid request." },
      { status: 400 },
    );
  }
  const id =
    typeof body === "object" &&
    body !== null &&
    "campusId" in body &&
    typeof body.campusId === "string"
      ? body.campusId
      : "";
  const campuses = await apiListAll<Campus>("/campuses");
  if (!campuses.some((campus) => campus.id === id))
    return NextResponse.json({ title: "Campus not found." }, { status: 404 });
  const response = NextResponse.json({ campusId: id });
  response.cookies.set("activeCampusId", id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
