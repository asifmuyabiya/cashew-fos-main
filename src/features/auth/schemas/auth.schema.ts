import { z } from "zod";

const password = z.string().min(8, "At least 8 characters").regex(/[A-Z]/, "One uppercase letter").regex(/[a-z]/, "One lowercase letter").regex(/[0-9]/, "One number");

export const loginSchema = z.object({ email: z.string().email("Invalid email"), password: z.string().min(1, "Password is required") });
export const registerSchema = z.object({
  full_name: z.string().min(1).max(200), business_name: z.string().min(1).max(200),
  email: z.string().email("Invalid email"), password, confirm_password: z.string(),
}).refine((d) => d.password === d.confirm_password, { message: "Passwords do not match", path: ["confirm_password"] });
export const forgotPasswordSchema = z.object({ email: z.string().email("Invalid email") });
export const resetPasswordSchema = z.object({ password, confirm_password: z.string() }).refine((d) => d.password === d.confirm_password, { message: "Passwords do not match", path: ["confirm_password"] });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
