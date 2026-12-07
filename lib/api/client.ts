"use client";

import type { z } from "zod";
import { useAuth } from "@/lib/stores/auth";

/** Where the Admin Control API lives on the backend. */
const API_PATH = "/api/v1/adminControl";

/**
 * The backend's origin from NEXT_PUBLIC_ADMIN_API_URL (e.g. https://host or http://localhost:2041).
 * Only the origin is used, so a trailing slash or an old path (…/api/v1/admin) is ignored.
 * "" when unset or not a valid URL.
 */
function backendOrigin() {
  const raw = (process.env.NEXT_PUBLIC_ADMIN_API_URL || "").trim();
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

/** Base URL of the Admin Control API, e.g. https://host/api/v1/adminControl (no trailing slash). */
export const API_URL = backendOrigin() && backendOrigin() + API_PATH;

export class ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status; 0 = network/config error, -1 = response did not match the expected shape. */
    public status: number,
    /** The error response's `data`, e.g. `{ missing: [...] }` on a Configure submit. */
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type Query = Record<string, string | number | undefined>;
type Options<T extends z.ZodTypeAny> = {
  schema: T;
  body?: unknown;
  query?: Query;
  /** Send the bearer token (default true). */
  authed?: boolean;
};

export type Envelope<T> = { status: number; message: string; data: T; raw: Record<string, unknown> };

/** Fetches a file the API sends as raw bytes (not in the JSON envelope). Errors still come as JSON. */
export async function requestFile(path: string): Promise<Blob> {
  if (!API_URL) throw new ApiError("NEXT_PUBLIC_ADMIN_API_URL is missing or not a valid URL. Set it to the backend's domain in .env.", 0);
  const token = useAuth.getState().token;
  let res: Response;
  try {
    res = await fetch(API_URL + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError("Could not reach the Prospeva API. Check your connection and try again.", 0);
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 401) useAuth.getState().signOut();
    throw new ApiError(typeof json.message === "string" ? json.message : res.statusText || "Download failed", res.status, json.data);
  }
  return res.blob();
}

/**
 * Calls the API, unwraps `{ status, message, data }` and validates `data` with `schema`.
 * Errors come back as `{ message }`. 401 signs the user out (the app shell then redirects to /login);
 * 403 means the role may not do this (e.g. read-only roles writing) and is only shown.
 */
export async function request<T extends z.ZodTypeAny>(
  method: Method,
  path: string,
  { schema, body, query, authed = true }: Options<T>,
): Promise<Envelope<z.output<T>>> {
  if (!API_URL) throw new ApiError("NEXT_PUBLIC_ADMIN_API_URL is missing or not a valid URL. Set it to the backend's domain in .env.", 0);

  const url = new URL(API_URL + (path.startsWith("/") ? path : "/" + path));
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = useAuth.getState().token;
  if (authed && token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError("Could not reach the Prospeva API. Check your connection and try again.", 0);
  }

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const message = typeof json.message === "string" ? json.message : res.statusText || "Request failed";

  if (!res.ok) {
    if (authed && res.status === 401) useAuth.getState().signOut();
    throw new ApiError(message, res.status, json.data);
  }

  const parsed = schema.safeParse(json.data);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    console.error(`[api] ${method} ${path}: unexpected response shape: ${issues}`, json.data);
    throw new ApiError("The server returned data in an unexpected format.", -1);
  }
  return { status: res.status, message, data: parsed.data, raw: json };
}
