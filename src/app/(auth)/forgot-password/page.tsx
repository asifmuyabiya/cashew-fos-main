import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
export default function ForgotPasswordPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-1 text-center"><h1 className="text-2xl font-semibold">Reset password</h1><p className="text-sm text-muted-foreground">We'll email you a reset link</p></div>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-muted-foreground"><a href="/login" className="text-primary">Back to sign in</a></p>
    </div>
  );
}
