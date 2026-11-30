import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return NextResponse.json(
      { title: "Invalid request origin." },
      { status: 403 },
    );
  const session = await auth();
  if (!session?.token || session.error || session.user.role !== "PRINCIPAL")
    return NextResponse.json(
      { title: "Sign in to upload a photo." },
      { status: 401 },
    );
  if (
    Number(request.headers.get("content-length") ?? 0) >
    2 * 1024 * 1024 + 65536
  )
    return NextResponse.json(
      { title: "Choose a photo smaller than 2 MB." },
      { status: 413 },
    );
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 2 * 1024 * 1024)
    return NextResponse.json(
      { title: "Choose a photo smaller than 2 MB." },
      { status: 400 },
    );
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = bytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ? "png"
    : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      ? "jpg"
      : bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP"
        ? "webp"
        : null;
  if (!extension)
    return NextResponse.json(
      { title: "Use a JPEG, PNG or WebP photo." },
      { status: 400 },
    );
  const directory = path.join(process.cwd(), ".uploads", session.user.schoolId);
  await mkdir(directory, { recursive: true });
  const name = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, name), bytes, { flag: "wx" });
  return NextResponse.json(
    { photoUrl: `/api/uploads/${name}` },
    { status: 201 },
  );
}
