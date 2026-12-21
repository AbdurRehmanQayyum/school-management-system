import "server-only";
import { ApiError, readProblem } from "./api-error";

type QueryValue = string | number | boolean | null | undefined;
interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, QueryValue>;
  public?: boolean;
}

// This is the only module which constructs backend URLs. Browser requests go
// through the same-origin Next.js API layer; the backend token stays in Auth.js.
export async function apiClient<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  if (!/^\/[A-Za-z0-9/_-]+$/.test(path)) throw new Error("Invalid API path.");
  const url = new URL(`${base.replace(/\/$/, "")}${path}`);
  for (const [key, value] of Object.entries(options.query ?? {}))
    if (value !== undefined && value !== null && value !== "")
      url.searchParams.set(key, String(value));
  const headers = new Headers(options.headers);
  if (!options.public) {
    const session = await (await import("./auth")).auth();
    if (
      !session?.token ||
      session.error ||
      (!path.startsWith("/fees/") &&
        !path.startsWith("/attendance/") &&
        path !== "/exams" &&
        !path.startsWith("/exams/") &&
        !path.startsWith("/finance/") &&
        session.user.role !== "PRINCIPAL")
    )
      throw new ApiError(401, {
        status: 401,
        title: "Your session has expired. Please sign in again.",
      });
    headers.set("Authorization", `Bearer ${session.token}`);
  }
  if (options.body !== undefined)
    headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");
  const { body, query: _query, public: _public, ...init } = options;
  void _query;
  void _public;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: options.signal ?? AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError(503, {
      status: 503,
      title: "The school server is unavailable. Please try again shortly.",
    });
  }
  if (!response.ok)
    throw new ApiError(response.status, await readProblem(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function apiListAll<T>(
  path: string,
  query: Record<string, QueryValue> = {},
): Promise<T[]> {
  const first = await apiClient<import("@/types/api").PagedResult<T>>(path, {
    query: { ...query, page: 1, pageSize: 100 },
  });
  const items = [...first.items];
  // Small batches avoid flooding the backend on large school rosters.
  const pages = Math.ceil(first.total / 100);
  for (let page = 2; page <= pages; page += 4) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(4, pages - page + 1) }, (_, offset) =>
        apiClient<import("@/types/api").PagedResult<T>>(path, {
          query: { ...query, page: page + offset, pageSize: 100 },
        }),
      ),
    );
    for (const result of batch) items.push(...result.items);
  }
  return items;
}
