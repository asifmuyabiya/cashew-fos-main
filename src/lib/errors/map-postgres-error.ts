import { PostgrestError } from "@supabase/supabase-js";
import { AppError, ErrorCode } from "./app-error";

export function mapPostgresError(error: PostgrestError | null, context?: string): AppError {
  if (!error) return new AppError(ErrorCode.UNKNOWN, "Unknown database error");
  const msg = error.message ?? "";
  if (error.code === "42501" || msg.includes("row-level security"))
    return new AppError(ErrorCode.FORBIDDEN, "You do not have access to this resource", { cause: error });
  if (error.code === "23505")
    return new AppError(ErrorCode.CONFLICT, "A record with these values already exists", { details: error.details, cause: error });
  if (error.code === "23503")
    return new AppError(ErrorCode.CONSTRAINT, "Related record missing or still referenced", { details: error.details, cause: error });
  if (error.code === "23514")
    return new AppError(ErrorCode.CONSTRAINT, "A data constraint was violated", { details: error.details, cause: error });
  if (msg.includes("Insufficient stock"))
    return new AppError(ErrorCode.INSUFFICIENT_STOCK, msg, { cause: error });
  if (msg.includes("unbalanced"))
    return new AppError(ErrorCode.UNBALANCED_JOURNAL, "Journal entry is not balanced", { cause: error });
  if (error.code === "PGRST116")
    return new AppError(ErrorCode.NOT_FOUND, context ? `${context} not found` : "Record not found", { cause: error });
  return new AppError(ErrorCode.DATABASE, "A database error occurred", { details: { pgCode: error.code }, cause: error });
}
