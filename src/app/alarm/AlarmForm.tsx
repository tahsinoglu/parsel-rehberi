"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ErrorNote, Success, useSubmit } from "@/components/forms";
import { normalizeVillage } from "@/lib/text";

type V = { slug: string; name: string; n: number };

export function AlarmForm({ villages }: { villages: V[] }) {
  const sp = useSearchParams();
  const [sel, setSel] = useState<string[]>(sp.get("koy") ? [sp.get("koy")!] : []);
  const [q, setQ] = useState("");
  const [f, setF] = useState({ maxPrice: "", minArea: "", maxArea: "", tapu: "", email: "" });
  const { state, submit } = useSubmit("/api/alarm");
  const name = (s: string) => villages.find((v) => v.slug === s)?.name ?? s;
  const list = villages.filter((v) => !sel.includes(v.slug) && (!q || normalizeVillage(v.name).includes(normalizeVillage(q)))).slice(0, q ? 12 : 10);

  if (state.status === "ok") return <Success title="Alarm kuruldu, onay bekliyor">{state.message}</Success>;
  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ villages: sel, maxPrice: f.maxPrice ? Number(f.maxPrice) * 1000 : null, minArea: f.minArea, maxArea: f.maxArea, tapu: f.tapu, email: f.email });
      }}
    >
      <fieldset className="m-0 p-0 border-0">
        <legend className="label">1. Hangi köyler?</legend>
        <p className="tiny muted mt-1">Boş bırakırsanız Kandıra’nın tüm köyleri.</p>
        <div className="mt-3 flex flex-wrap gap-2 min-h-[10px]">
          {sel.map((s) => (
            <button key={s} type="button" onClick={() => setSel(sel.filter((x) => x !== s))} className="badge badge-accent !text-[14px] !py-2 !px-3 anim-pop" aria-label={`${name(s)} köyünü çıkar`}>
              {name(s)} <Icon name="x" size={14} />
            </button>
          ))}
        </div>
        <div className="relative mt-3">
          <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !pl-11" placeholder="Köy ekle" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Köy ara" />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {list.map((v) => (
            <button key={v.slug} type="button" onClick={() => { setSel([...sel, v.slug]); setQ(""); }} className="badge badge-soft !text-[13.5px] !py-2 !px-3 hover:!bg-[var(--line)] transition-colors">
              + {v.name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="m-0 p-0 border-0">
        <legend className="label">2. Bütçe ve büyüklük</legend>
        <div className="mt-3 grid sm:grid-cols-3 gap-3">
          <label className="field"><span className="tiny font-bold muted">En çok bütçe (bin TL)</span><input inputMode="numeric" className="input" placeholder="ör. 1500" value={f.maxPrice} onChange={(e) => setF({ ...f, maxPrice: e.target.value.replace(/\D/g, "") })} /></label>
          <label className="field"><span className="tiny font-bold muted">En az m²</span><input inputMode="numeric" className="input" placeholder="ör. 1000" value={f.minArea} onChange={(e) => setF({ ...f, minArea: e.target.value.replace(/\D/g, "") })} /></label>
          <label className="field"><span className="tiny font-bold muted">En çok m²</span><input inputMode="numeric" className="input" placeholder="ör. 5000" value={f.maxArea} onChange={(e) => setF({ ...f, maxArea: e.target.value.replace(/\D/g, "") })} /></label>
        </div>
        <div className="mt-3 seg w-full sm:w-auto" role="group" aria-label="Tapu tipi">
          {[["", "Fark etmez"], ["mustakil", "Müstakil"], ["hisseli", "Hisseli"]].map(([k, t]) => (
            <button key={k} type="button" aria-pressed={f.tapu === k} onClick={() => setF({ ...f, tapu: k })} className="flex-1 justify-center">{t}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="m-0 p-0 border-0">
        <legend className="label">3. Nereye gönderelim?</legend>
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <label htmlFor="alarm-email" className="sr-only">E-posta</label>
          <input id="alarm-email" type="email" required className="input flex-1" placeholder="E-posta adresiniz" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
          <button className="btn btn-ink" disabled={state.status === "sending"}><Icon name="bell" /> {state.status === "sending" ? "Kuruluyor…" : "Alarmı kur"}</button>
        </div>
        <label className="check mt-3"><input type="checkbox" required /> <span>Alarm e-postaları için adresimin işlenmesine izin veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link></span></label>
        <div className="mt-2"><ErrorNote message={state.status === "error" ? state.message : undefined} /></div>
      </fieldset>
    </form>
  );
}
