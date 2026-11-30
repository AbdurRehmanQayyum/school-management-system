import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ProblemDetails } from "@/types/api";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly problem: ProblemDetails,
  ) {
    super(problem.detail || problem.title);
    this.name = "ApiError";
  }
}
export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
export function applyFormErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
) {
  if (error instanceof ApiError && error.problem.errors) {
    for (const [field, messages] of Object.entries(error.problem.errors))
      setError(field as Path<T>, {
        type: "server",
        message: messages.join(" "),
      });
  }
}
export async function readProblem(response: Response): Promise<ProblemDetails> {
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (
    typeof data === "object" &&
    data !== null &&
    "title" in data &&
    typeof data.title === "string"
  ) {
    const source = data as Record<string, unknown>;
    const errors: Record<string, string[]> = {};
    if (typeof source.errors === "object" && source.errors !== null) {
      for (const [key, value] of Object.entries(source.errors))
        if (Array.isArray(value))
          errors[key] = value.filter(
            (item): item is string => typeof item === "string",
          );
    }
    return {
      title: data.title,
      status: response.status,
      detail: typeof source.detail === "string" ? source.detail : undefined,
      errors,
    };
  }
  return {
    title:
      response.status === 401
        ? "Your session has expired. Please sign in again."
        : "The request could not be completed.",
    status: response.status,
  };
}
