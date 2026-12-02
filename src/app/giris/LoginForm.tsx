"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ErrorNote, Success, useSubmit } from "@/components/forms";

export function LoginForm() {
  const sp = useSearchParams();
  const takip = sp.get("takip");
  const next = (sp.get("next") ?? "/hesabim") + (takip ? `${(sp.get("next") ?? "").includes("?") ? "&" : "?"}takip=${takip}` : "");
  const { state, submit } = useSubmit("/api/giris");
  const [email, setEmail] = useState("");
  if (sp.get("durum") === "gecersiz" && state.status === "idle")
    return <Retry />;
  if (state.status === "ok")
    return (
      <Success title="Bağlantı yolda">
        {state.message}
        {typeof state.data?.devLink === "string" && (
          <span className="block mt-2">Geliştirme modu: <a className="link" href={state.data.devLink as string}>bağlantıyı aç</a></span>
        )}
      </Success>
    );
  return (
    <form className="card card-pad space-y-3" onSubmit={(e) => { e.preventDefault(); submit({ email, next }); }}>
      {takip && <p className="small m-0 rounded-[12px] bg-[var(--accent-soft)] p-3">Giriş yaptıktan sonra <b>{takip.replace(/^koy:/, "").replace(/^parsel:/, "parsel ")}</b> takibe alınacak.</p>}
      <label className="field"><span className="label">E-posta</span><input type="email" required autoFocus autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <ErrorNote message={state.status === "error" ? state.message : undefined} />
      <button className="btn btn-ink w-full" disabled={state.status === "sending"}>{state.status === "sending" ? "Gönderiliyor…" : "Giriş bağlantısı gönder"}</button>
      <p className="tiny muted m-0">Devam ederek <Link href="/kvkk" className="link">aydınlatma metnini</Link> okuduğunuzu kabul edersiniz. E-postanız sitede görünmez.</p>
    </form>
  );
}

function Retry() {
  return <p className="card card-pad m-0">Bağlantının süresi dolmuş ya da daha önce kullanılmış. <Link href="/giris" className="link">Yeni bağlantı isteyin</Link>.</p>;
}
