import type { NextRequest } from "next/server";
import { handleWorkRequest } from "@/components/features/homework/api-route";
const handle = (
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) => handleWorkRequest("portal", request, context);
export const GET = handle;
