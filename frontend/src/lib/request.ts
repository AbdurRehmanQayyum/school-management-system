import "server-only";
import { ApiError } from "./api-error";

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, {
      status: 400,
      title: "The request body must contain valid JSON.",
    });
  }
}
