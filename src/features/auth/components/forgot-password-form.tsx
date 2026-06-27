"use client";
import { useState, useTransition } from "react";
import { forgotPasswordAction } from "@/features/auth/actions/auth.actions";
export function ForgotPasswordForm() {
  const [isPending, start] = useTransition();
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false);
  function submit(e: React.FormEvent) { e.preventDefault(); start(async () => { await forgotPasswordAction({ email }); setSent(true); }); }
  if (sent) return <p className="text-sm text-muted-foreground">If an account exists for that email, a reset link has been sent.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <input className="w-full rounded-md border px-3 py-2" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <button type="submit" disabled={isPending} className="w-full rounded-md bg-primary py-2 text-sm text-primary-foreground">{isPending ? "Sending\u2026" : "Send reset link"}</button>
    </form>
  );
}
