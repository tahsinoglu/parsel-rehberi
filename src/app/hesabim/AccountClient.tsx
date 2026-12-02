"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ErrorNote, useSubmit } from "@/components/forms";
import { loadSession } from "@/components/session";
import { AVAILABILITY, TOPICS } from "@/lib/experts";
import { timeAgo } from "@/lib/forum";

export type NoteRow = { id: string; type: string; title: string; body: string; url: string; read: boolean; created_at: string };
export type ExpertRow = {
  id: string; village_slug: string; name: string; phone: string; relation: string; topics: string[]; available: string | null; note: string | null;
  whatsapp: boolean; status: string; paused?: boolean; created_at: string;
};
type FollowItem = { target: string; label: string; sub: string; href: string };

const STATUS: Record<string, [string, string]> = {
  bekliyor: ["İncelemede", "badge-ortalama"], onayli: ["Yayında", "badge-ucuz"], askida: ["Şikayet nedeniyle askıda", "badge-pahali"], reddedildi: ["Reddedildi", "badge-soft"],
};

export function AccountClient({ user, follows, notes, experts }: { user: { name: string | null; notify: string }; follows: FollowItem[]; notes: NoteRow[]; experts: (ExpertRow & { villageName: string; relationLabel: string })[] }) {
  const [list, setList] = useState(follows);
  const [ns, setNs] = useState(notes);
  const profile = useSubmit("/api/hesap");
  const [name, setName] = useState(user.name ?? "");
  const [notify, setNotify] = useState(user.notify);
  const unread = ns.filter((n) => !n.read).length;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <div className="space-y-6">
        <section id="bildirimler" className="card card-pad scroll-mt-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="t-3">Bildirimler {unread > 0 && <span className="badge badge-accent ml-1">{unread} yeni</span>}</h2>
            {unread > 0 && (
              <button type="button" className="tiny font-bold link" onClick={async () => { await fetch("/api/bildirim", { method: "POST" }); setNs(ns.map((n) => ({ ...n, read: true }))); loadSession(true); }}>
                Tümünü okundu say
              </button>
            )}
          </div>
          {ns.length ? (
            <ul className="list-none m-0 p-0 mt-4 divide-y divide-[var(--line)]">
              {ns.map((n) => (
                <li key={n.id}>
                  <Link href={n.url} className="flex gap-3 py-3 no-underline group">
                    <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? "bg-transparent" : "bg-accent"}`} />
                    <span className="min-w-0">
                      <span className="block font-bold group-hover:text-accent-ink">{n.title}</span>
                      <span className="block small muted line-clamp-2">{n.body}</span>
                      <span className="block tiny muted mt-0.5">{timeAgo(n.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted mt-3 mb-0">Henüz bildirim yok. Bir köyü takip edin; yeni ilan, fiyat düşüşü, köy sohbetindeki mesajlar ve duyurular burada görünür.</p>
          )}
        </section>

        <section className="card card-pad">
          <h2 className="t-3">Takip ettiklerim</h2>
          {list.length ? (
            <ul className="list-none m-0 p-0 mt-4 space-y-2">
              {list.map((f) => (
                <li key={f.target} className="flex items-center justify-between gap-3 rounded-[14px] bg-soft px-4 py-3">
                  <Link href={f.href} className="no-underline min-w-0"><span className="block font-bold truncate">{f.label}</span><span className="tiny muted">{f.sub}</span></Link>
                  <button type="button" className="tiny font-bold muted hover:text-[var(--r-ink)] min-h-[40px]" onClick={async () => { await fetch("/api/takip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target: f.target }) }); setList(list.filter((x) => x.target !== f.target)); loadSession(true); }}>
                    Bırak
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted mt-3 mb-0">Henüz takip yok. Köy ve parsel sayfalarındaki <b>Takip et</b> düğmesini kullanın.</p>
          )}
        </section>
      </div>

      <div className="space-y-6">
        <section className="card card-pad">
          <h2 className="t-3">Profil ve e-posta</h2>
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); profile.submit({ name, notify }); }}>
            <label className="field"><span className="label">Görünen ad</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="ör. Ayşe Kaya" /><span className="tiny muted">Sohbette “Ayşe K.” olarak görünür.</span></label>
            <fieldset className="m-0 p-0 border-0">
              <legend className="label">E-posta bildirimi</legend>
              <div className="seg w-full mt-2" role="group">
                {[["aninda", "Anında"], ["haftalik", "Haftalık özet"], ["kapali", "Kapalı"]].map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={notify === k} onClick={() => setNotify(k)} className="flex-1 justify-center">{t}</button>
                ))}
              </div>
            </fieldset>
            <ErrorNote message={profile.state.status === "error" ? profile.state.message : undefined} />
            <button className="btn btn-ink btn-sm" disabled={profile.state.status === "sending"}>{profile.state.status === "ok" ? "Kaydedildi" : "Kaydet"}</button>
          </form>
        </section>

        <section className="card card-pad bg-[color-mix(in_srgb,var(--accent-soft)_60%,var(--card))]">
          <h2 className="t-3">Bilirkişiliğim</h2>
          {experts.length ? experts.map((e) => <ExpertEditor key={e.id} e={e} />) : (
            <p className="small muted mt-3 mb-0">Bir köyü iyi tanıyorsanız o köyün sayfasındaki <b>“Bu köyü biliyorum”</b> düğmesiyle gönüllü bilirkişi olabilirsiniz. Ücretsizdir; istediğiniz an duraklatabilirsiniz.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function ExpertEditor({ e }: { e: ExpertRow & { villageName: string; relationLabel: string } }) {
  const { state, submit } = useSubmit("/api/bilirkisi/benim");
  const [f, setF] = useState({ note: e.note ?? "", topics: e.topics ?? [], available: e.available ?? "", paused: !!e.paused, whatsapp: e.whatsapp });
  const [st, cls] = STATUS[e.status] ?? [e.status, "badge-soft"];
  return (
    <form className="mt-4 space-y-3 border-t border-line pt-4 first:border-0 first:pt-0" onSubmit={(ev) => { ev.preventDefault(); submit({ id: e.id, ...f }); }}>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/kocaeli/kandira/${e.village_slug}#bilirkisi`} className="font-extrabold text-[18px]">{e.villageName}</Link>
        <span className={`badge ${cls}`}>{f.paused && e.status === "onayli" ? "Duraklatıldı" : st}</span>
      </div>
      <p className="tiny muted m-0">{e.name} · {e.relationLabel} · {e.phone}</p>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(TOPICS).map(([k, t]) => {
          const on = f.topics.includes(k);
          return <button key={k} type="button" aria-pressed={on} onClick={() => setF({ ...f, topics: on ? f.topics.filter((x) => x !== k) : [...f.topics, k] })} className={`badge !text-[13px] !py-1.5 !px-2.5 ${on ? "!bg-ink !text-[var(--bg)]" : "badge-soft"}`}>{t}</button>;
        })}
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        <select className="select" value={f.available} onChange={(ev) => setF({ ...f, available: ev.target.value })} aria-label="Uygun zaman">
          <option value="">Fark etmez</option>
          {Object.entries(AVAILABILITY).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <input className="input" maxLength={200} value={f.note} onChange={(ev) => setF({ ...f, note: ev.target.value })} placeholder="Kısa not" aria-label="Not" />
      </div>
      <label className="check"><input type="checkbox" checked={f.whatsapp} onChange={(ev) => setF({ ...f, whatsapp: ev.target.checked })} /> WhatsApp’tan yazılabilir</label>
      <label className="check"><input type="checkbox" checked={f.paused} onChange={(ev) => setF({ ...f, paused: ev.target.checked })} /> Bir süre ara vermek istiyorum (listede görünmem)</label>
      <ErrorNote message={state.status === "error" ? state.message : undefined} />
      <button className="btn btn-ink btn-sm"><Icon name="check" /> {state.status === "ok" ? "Güncellendi" : "Güncelle"}</button>
    </form>
  );
}
