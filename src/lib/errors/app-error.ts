export const ErrorCode = {
  VALIDATION: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  CONFLICT: "CONFLICT",
  CONSTRAINT: "CONSTRAINT_VIOLATION",
  INSUFFICIENT_STOCK: "INSUFFICIENT_STOCK",
  UNBALANCED_JOURNAL: "UNBALANCED_JOURNAL",
  DATABASE: "DATABASE_ERROR",
  UNKNOWN: "UNKNOWN_ERROR",
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

export class AppError extends Error {
  readonly code: ErrorCodeType;
  readonly status: number;
  readonly details?: unknown;
  readonly cause?: unknown;

  constructor(code: ErrorCodeType, message: string, opts: { status?: number; details?: unknown; cause?: unknown } = {}) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = opts.status ?? AppError.statusFor(code);
    this.details = opts.details;
    this.cause = opts.cause;
  }

  private static statusFor(code: ErrorCodeType): number {
    switch (code) {
      case ErrorCode.VALIDATION: return 422;
      case ErrorCode.NOT_FOUND: return 404;
      case ErrorCode.UNAUTHORIZED: return 401;
      case ErrorCode.FORBIDDEN: return 403;
      case ErrorCode.CONFLICT:
      case ErrorCode.CONSTRAINT: return 409;
      case ErrorCode.INSUFFICIENT_STOCK:
      case ErrorCode.UNBALANCED_JOURNAL: return 422;
      default: return 500;
    }
  }

  toJSON() {
    return { code: this.code, message: this.message, details: this.details };
  }
}
