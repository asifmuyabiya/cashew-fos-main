import { z } from "zod";
import { AppError, ErrorCode } from "@/lib/errors/app-error";

export function validate<T>(schema: z.ZodSchema<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new AppError(
      ErrorCode.VALIDATION,
      JSON.stringify(result.error.flatten().fieldErrors)
    );
  }

  return result.data;
}