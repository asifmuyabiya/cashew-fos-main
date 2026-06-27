import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";
export default function LoginPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-1 text-center"><h1 className="text-2xl font-semibold">Welcome back</h1><p className="text-sm text-muted-foreground">Sign in to your account</p></div>
      <Suspense><LoginForm /></Suspense>
      <p className="text-center text-sm text-muted-foreground">No account? <a href="/register" className="text-primary">Create one</a></p>
    </div>
  );
}
