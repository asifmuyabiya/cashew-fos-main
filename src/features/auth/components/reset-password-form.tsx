"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetPasswordAction } from "@/features/auth/actions/auth.actions";
export function ResetPasswordForm() {
  const router = useRouter();
  const [isPending, start] = useTransition();
  const [p, setP] = useState(""); const [c, setC] = useState(""); const [err, setErr] = useState("");
  function submit(e: React.FormEvent) { e.preventDefault(); start(async () => { const res = await resetPasswordAction({ password: p, confirm_password: c }); if (!res.ok) setErr(res.error.message); else { router.push("/dashboard"); router.refresh(); } }); }
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <input className="w-full rounded-md border px-3 py-2" type="password" placeholder="New password" value={p} onChange={(e) => setP(e.target.value)} required />
      <input className="w-full rounded-md border px-3 py-2" type="password" placeholder="Confirm password" value={c} onChange={(e) => setC(e.target.value)} required />
      <button type="submit" disabled={isPending} className="w-full rounded-md bg-primary py-2 text-sm text-primary-foreground">{isPending ? "Updating\u2026" : "Update password"}</button>
    </form>
  );
}
