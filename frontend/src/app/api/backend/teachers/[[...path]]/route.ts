import { type NextRequest } from "next/server";
import { handleTeacherRequest } from "@/components/features/teachers/api-route";
const handle = (
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) => handleTeacherRequest("teachers", request, context);
export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
