import { NextResponse, type NextRequest } from "next/server";
import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { signupSchema } from "@/lib/validation";
import type { AuthResponse } from "@/types/api";
import { readJson } from "@/lib/request";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return NextResponse.json(
      { title: "Invalid request origin.", status: 403 },
      { status: 403 },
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
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      {
        title: "Check your registration details.",
        status: 400,
        errors: Object.fromEntries(
          parsed.error.issues.map((issue) => [
            issue.path.join("."),
            [issue.message],
          ]),
        ),
      },
      { status: 400 },
    );
  try {
    return NextResponse.json(
      await apiClient<AuthResponse>("/auth/setup", {
        method: "POST",
        body: parsed.data,
        public: true,
      }),
    );
  } catch (error) {
    return NextResponse.json(
      error instanceof ApiError
        ? error.problem
        : {
            title: "Registration is unavailable. Try again shortly.",
            status: 503,
          },
      { status: error instanceof ApiError ? error.status : 503 },
    );
  }
}
