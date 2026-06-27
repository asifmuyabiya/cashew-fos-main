"use client";
import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginAction, googleLoginAction } from "@/features/auth/actions/auth.actions";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = params.get("redirect") ?? "/dashboard";
  const [isPending, start] = useTransition();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [err, setErr] = useState("");
  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await loginAction({ email, password }, redirectTo);
      if (!res.ok) { setErr(res.error.message); return; }
      router.push(res.data.redirectTo); router.refresh();
    });
  }
  async function google() {
    const res = await googleLoginAction(redirectTo);
    if (res.ok) window.location.href = res.data.url;
  }
  return (
    <div className="space-y-6">
      <button onClick={google} className="w-full rounded-md border py-2 text-sm">Continue with Google</button>
      <form onSubmit={submit} className="space-y-4">
        {err && <p className="text-sm text-rose-600">{err}</p>}
        <input className="w-full rounded-md border px-3 py-2" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full rounded-md border px-3 py-2" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <a href="/forgot-password" className="block text-xs text-primary">Forgot password?</a>
        <button type="submit" disabled={isPending} className="w-full rounded-md bg-primary py-2 text-sm text-primary-foreground">{isPending ? "Signing in\u2026" : "Sign in"}</button>
      </form>
    </div>
  );
}
