"use client";
import Link from "next/link";
import { useState } from "react";
import { ErrorNote, Success, useSubmit } from "@/components/forms";

export function ContactForm() {
  const { state, submit } = useSubmit("/api/iletisim");
  const [f, setF] = useState({ email: "", message: "", consent: false });
  if (state.status === "ok") return <Success title="Teşekkürler!">{state.message}</Success>;
  return (
    <form className="card card-pad space-y-4" onSubmit={(e) => { e.preventDefault(); submit(f); }}>
      <label className="field"><span className="label">E-posta</span><input type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
      <label className="field"><span className="label">Mesajınız</span><textarea required className="textarea" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /> <span>Size dönebilmemiz için e-postamın işlenmesine izin veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link></span></label>
      <ErrorNote message={state.status === "error" ? state.message : undefined} />
      <button className="btn btn-ink" disabled={state.status === "sending"}>Gönder</button>
    </form>
  );
}
