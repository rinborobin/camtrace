import { unstable_rethrow } from "next/navigation";
import type { ApiError } from "@/lib/types";

/** An error that maps to an HTTP status. Throw one from lib/ code; `withErrors` turns it into a JSON response. */
export class HttpError extends Error {
  constructor(
    public readonly httpStatus: number,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends HttpError {
  constructor(message = "Bad request") {
    super(400, message);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message = "Not logged in") {
    super(401, message);
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = "Not allowed") {
    super(403, message);
  }
}

export class NotFoundError extends HttpError {
  constructor(message = "Not found") {
    super(404, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message = "Conflict") {
    super(409, message);
  }
}

/** An upstream service (CamDX) failed. Always 502 to our caller. */
export class UpstreamError extends HttpError {
  constructor(message = "Upstream service failed") {
    super(502, message);
  }
}

export function jsonError(status: number, message: string): Response {
  const body: ApiError = { error: message };
  return Response.json(body, { status });
}

/** Run a route body; known errors become `{ error }` with their status, anything else a 500 with no details. */
export async function withErrors(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    unstable_rethrow(err); // let Next.js internal signals (e.g. prerender bail-out) through
    if (err instanceof HttpError) return jsonError(err.httpStatus, err.message);
    console.error(err);
    return jsonError(500, "Internal error");
  }
}

/** Parse a JSON request body, or throw 400. */
export async function readJson<T = unknown>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new BadRequestError("Body must be valid JSON");
  }
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
