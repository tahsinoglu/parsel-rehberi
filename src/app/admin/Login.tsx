"use client";
import { useActionState } from "react";
import { login } from "./actions";

export function Login() {
  const [state, action, pending] = useActionState(login, null as { error?: string } | null);
  return (
    <form action={action} className="card card-pad space-y-3 max-w-sm">
      <label className="field"><span className="label">Yönetici şifresi</span><input name="password" type="password" required className="input" autoComplete="current-password" /></label>
      {state?.error && <p className="small font-semibold text-[var(--r-ink)] m-0">{state.error}</p>}
      <button className="btn btn-ink" disabled={pending}>Giriş</button>
    </form>
  );
}
