"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { registerAction } from "@/features/auth/actions/auth.actions";

export function RegisterForm() {
  const router = useRouter();
  const [isPending, start] = useTransition();
  const [f, setF] = useState({ full_name: "", business_name: "", email: "", password: "", confirm_password: "" });
  const [err, setErr] = useState(""); const [done, setDone] = useState(false);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => { const res = await registerAction(f); if (!res.ok) setErr(res.error.message); else setDone(true); });
  }
  if (done) return <p className="text-sm text-muted-foreground">Check your email to confirm your account, then sign in.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <input className="w-full rounded-md border px-3 py-2" placeholder="Full name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required />
      <input className="w-full rounded-md border px-3 py-2" placeholder="Business name" value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} required />
      <input className="w-full rounded-md border px-3 py-2" type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      <input className="w-full rounded-md border px-3 py-2" type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
      <input className="w-full rounded-md border px-3 py-2" type="password" placeholder="Confirm password" value={f.confirm_password} onChange={(e) => setF({ ...f, confirm_password: e.target.value })} required />
      <button type="submit" disabled={isPending} className="w-full rounded-md bg-primary py-2 text-sm text-primary-foreground">{isPending ? "Creating\u2026" : "Create account"}</button>
    </form>
  );
}
