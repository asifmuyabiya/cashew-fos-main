import { RegisterForm } from "@/features/auth/components/register-form";
export default function RegisterPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-1 text-center"><h1 className="text-2xl font-semibold">Create account</h1><p className="text-sm text-muted-foreground">Start managing your cashew business</p></div>
      <RegisterForm />
      <p className="text-center text-sm text-muted-foreground">Have an account? <a href="/login" className="text-primary">Sign in</a></p>
    </div>
  );
}
