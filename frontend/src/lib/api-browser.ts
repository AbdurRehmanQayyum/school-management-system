"use client";

import { ApiError, readProblem } from "./api-error";

export async function browserApi<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    query?: Record<string, string | number | undefined>;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {}))
    if (value !== undefined && value !== "") query.set(key, String(value));
  const response = await fetch(
    `/api/backend${path}${query.size ? `?${query}` : ""}`,
    {
      method: options.method ?? "GET",
      credentials: "same-origin",
      signal: options.signal,
      headers:
        options.body === undefined
          ? undefined
          : { "Content-Type": "application/json" },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    },
  );
  if (!response.ok) {
    if (
      response.status === 401 &&
      !window.location.pathname.startsWith("/login")
    )
      window.location.assign("/login?expired=1");
    throw new ApiError(response.status, await readProblem(response));
  }
  return (await response.json()) as T;
}
