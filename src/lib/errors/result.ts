import { AppError } from "./app-error";

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; details?: unknown } };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail(error: unknown): Result<never> {
  if (error instanceof AppError) return { ok: false, error: error.toJSON() };
  return { ok: false, error: { code: "UNKNOWN_ERROR", message: "Unexpected error" } };
}
