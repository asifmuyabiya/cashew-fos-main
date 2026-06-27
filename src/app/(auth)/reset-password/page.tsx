import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
export default function ResetPasswordPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-1 text-center"><h1 className="text-2xl font-semibold">New password</h1></div>
      <ResetPasswordForm />
    </div>
  );
}
