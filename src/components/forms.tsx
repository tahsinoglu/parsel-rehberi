"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";

export type SubmitState = { status: "idle" | "sending" | "ok" | "error"; message?: string; data?: Record<string, unknown> };

export function useSubmit(endpoint: string) {
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  async function submit(body: Record<string, unknown>) {
    setState({ status: "sending" });
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Bir sorun oldu, lütfen tekrar deneyin.");
      setState({ status: "ok", message: json.message, data: json });
      return json;
    } catch (e) {
      setState({ status: "error", message: (e as Error).message });
      return null;
    }
  }
  return { state, submit, reset: () => setState({ status: "idle" }) };
}

export function Consent({ name = "consent", children }: { name?: string; children?: React.ReactNode }) {
  return (
    <label className="check">
      <input type="checkbox" name={name} required />
      <span>
        {children ?? (
          <>
            E-posta adresimin bu amaçla işlenmesine izin veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link>. İstediğim an tek tıkla çıkabilirim.
          </>
        )}
      </span>
    </label>
  );
}

export function Success({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="anim-pop flex gap-3 items-start rounded-[16px] bg-[var(--g-soft)] p-4" role="status">
      <span className="grid place-items-center w-9 h-9 rounded-full bg-[var(--g)] text-white shrink-0">
        <Icon name="check" size={18} strokeWidth={2.6} />
      </span>
      <div>
        <div className="font-bold">{title}</div>
        {children && <div className="small muted mt-0.5">{children}</div>}
      </div>
    </div>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="small font-semibold text-[var(--r-ink)] m-0 anim-up" role="alert">{message}</p>;
}

/** Bülten kayıt kutusu (çift onaylı) */
export function SubscribeForm({ source = "site", compact = false, dark = false }: { source?: string; compact?: boolean; dark?: boolean }) {
  const { state, submit } = useSubmit("/api/abone");
  const [email, setEmail] = useState("");
  if (state.status === "ok")
    return (
      <Success title="Neredeyse tamam!">
        {state.message ?? "E-postanıza bir onay bağlantısı gönderdik. Onayladığınızda her hafta bülten gelecek."}
      </Success>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ email, source });
      }}
      className="flex flex-col gap-3"
    >
      <div className={`flex ${compact ? "flex-col sm:flex-row" : "flex-col sm:flex-row"} gap-2`}>
        <label className="sr-only" htmlFor={`abone-${source}`}>E-posta adresiniz</label>
        <input
          id={`abone-${source}`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-posta adresiniz"
          className={`input flex-1 ${dark ? "!bg-white/10 !border-white/20 !text-white placeholder:!text-white/60" : ""}`}
          autoComplete="email"
        />
        <button className={`btn ${dark ? "btn-accent" : "btn-ink"}`} disabled={state.status === "sending"}>
          {state.status === "sending" ? "Gönderiliyor…" : "Bültene katıl"}
        </button>
      </div>
      <label className={`check ${dark ? "!text-white/75" : ""}`}>
        <input type="checkbox" required />
        <span>
          Haftalık bülten için e-postamın işlenmesine izin veriyorum. <Link href="/kvkk" className={dark ? "underline" : "link"}>Aydınlatma metni</Link>
        </span>
      </label>
      <ErrorNote message={state.message} />
    </form>
  );
}
