import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.token || session.error || session.user.role !== "PRINCIPAL")
    return new Response(null, { status: 401 });
  const { id } = await context.params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(id))
    return new Response(null, { status: 404 });
  try {
    const file = await readFile(
      path.join(process.cwd(), ".uploads", session.user.schoolId, id),
    );
    const type = id.endsWith(".png")
      ? "image/png"
      : id.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
    return new NextResponse(file, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
