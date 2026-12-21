import type { NextRequest } from "next/server";
import { handleWorkRequest } from "@/components/features/homework/api-route";
const handle = (
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) => handleWorkRequest("announcements", request, context);
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
