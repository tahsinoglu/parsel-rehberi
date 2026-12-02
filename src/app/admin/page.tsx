import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { Page } from "@/components/Page";
import { select, storeKind } from "@/lib/store";
import { act, isAdmin, logout } from "./actions";
import { Login } from "./Login";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Yönetim", robots: { index: false, follow: false } };

type Row = Record<string, unknown> & { id: string; created_at: string };

function Section({ title, rows, render, action, actionLabel, done }: { title: string; rows: Row[]; render: (r: Row) => React.ReactNode; action?: string; actionLabel?: string; done?: (r: Row) => boolean }) {
  const open = rows.filter((r) => !done?.(r));
  return (
    <section className="card card-pad">
      <div className="flex items-center justify-between"><h2 className="t-3">{title}</h2><span className="badge badge-soft">{open.length} bekliyor</span></div>
      <ul className="list-none m-0 p-0 mt-4 divide-y divide-[var(--line)]">
        {open.slice(0, 100).map((r) => (
          <li key={r.id} className="py-3 flex items-start justify-between gap-4">
            <div className="small min-w-0 break-words">{render(r)}<div className="tiny muted">{String(r.created_at).slice(0, 16).replace("T", " ")}</div></div>
            {action && (
              <form action={act}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value={action} /><button className="btn btn-line btn-sm">{actionLabel}</button></form>
            )}
          </li>
        ))}
        {!open.length && <li className="py-3 small muted">Boş.</li>}
      </ul>
    </section>
  );
}

export default async function AdminPage() {
  if (!(await isAdmin()))
    return (
      <Page>
        <section className="wrap py-16">
          <h1 className="t-1 mb-6">Yönetim</h1>
          <Login />
          <p className="tiny muted mt-4">Tek kullanıcılı panel. Şifre `ADMIN_PASSWORD` ortam değişkeninden okunur.</p>
        </section>
      </Page>
    );
  const [checks, flags, sales, subs, alerts, experts, complaints, reveals] = await Promise.all([
    select<Row>("link_checks"), select<Row>("listing_flags"), select<Row>("sale_reports"), select<Row>("subscribers"), select<Row>("alerts"),
    select<Row>("experts"), select<Row>("expert_complaints"), select<Row>("expert_reveals"),
  ]);
  const expertName = (id: unknown) => { const e = experts.find((x) => x.id === id); return e ? `${e.name} (${e.village_slug})` : String(id); };
  const unmatchedPath = path.join(process.cwd(), "data/unmatched-villages.json");
  const unmatched: string[] = fs.existsSync(unmatchedPath) ? JSON.parse(fs.readFileSync(unmatchedPath, "utf8")) : [];
  return (
    <Page>
      <section className="wrap py-12 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="t-1">Yönetim</h1>
            <p className="small muted mt-1">Depo: {storeKind()} · Onaylı abone: {subs.filter((s) => s.confirmed && !s.unsubscribed).length} / {subs.length} · Alarm: {alerts.filter((a) => a.confirmed && !a.unsubscribed).length} · Bilirkişi: {experts.filter((e) => e.status === "onayli").length} onaylı, {reveals.length} numara gösterimi</p>
          </div>
          <form action={logout}><button className="btn btn-line btn-sm">Çıkış</button></form>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Bilirkişi başvuruları" rows={experts.filter((e) => e.status === "bekliyor" || e.status === "askida")} action="bilirkisi_onayla" actionLabel="Onayla"
            render={(r) => (<><b>{String(r.full_name ?? r.name)}</b> · {String(r.village_slug)} · {String(r.phone)}{r.status === "askida" ? <span className="badge badge-pahali ml-2">Şikayetle askıda</span> : null}<div className="tiny muted">{String(r.relation)} · {(r.topics as string[] | undefined)?.join(", ")}{r.note ? ` · “${String(r.note)}”` : ""}</div>
              <form action={act} className="inline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="action" value="bilirkisi_reddet" /><button className="tiny link mt-1">Reddet / listeden çıkar</button></form></>)} />
          <Section title="Bilirkişi şikayetleri" rows={complaints} done={(r) => !!r.resolved} action="sikayet_kapat" actionLabel="Kapat"
            render={(r) => (<><b>{String(r.reason)}</b> · {expertName(r.expert_id)}{r.note ? <div className="muted">{String(r.note)}</div> : null}</>)} />
          <Section title="İlan kontrol kuyruğu" rows={checks} done={(r) => r.status === "islendi"} action="islendi" actionLabel="İşlendi"
            render={(r) => (<><a href={String(r.url)} target="_blank" rel="noopener" className="link font-semibold">{String(r.url).slice(0, 70)}</a>{r.contact_email ? <div className="tiny muted">Sonuç istendi (e-posta var)</div> : null}{r.pasted_text ? <div className="tiny muted line-clamp-2">{String(r.pasted_text).slice(0, 160)}</div> : null}</>)} />
          <Section title="İlan bildirimleri" rows={flags} done={(r) => !!r.resolved} action="cozuldu" actionLabel="Çözüldü"
            render={(r) => (<><b>{String(r.type)}</b> · {String(r.listing_id)}{r.note ? <div className="muted">{String(r.note)}</div> : null}</>)} />
          <Section title="Satış kayıtları (doğrulama)" rows={sales} done={(r) => !!r.verified} action="dogrulandi" actionLabel="Doğrula"
            render={(r) => (<><b>{String(r.village_slug)}</b> · {String(r.year)} · {String(r.area_bucket)} · {String(r.price_bucket)}</>)} />
          <section className="card card-pad">
            <h2 className="t-3">Eşleşmeyen köy adları</h2>
            <p className="small muted mt-1">`config/village-aliases.json` dosyasına ekleyin, sonra `npm run tara` tekrar çalıştırın.</p>
            <ul className="mt-3 small">{unmatched.length ? unmatched.map((u) => <li key={u}>{u}</li>) : <li className="muted list-none">Yok.</li>}</ul>
          </section>
          <section className="card card-pad">
            <h2 className="t-3">Sponsorlu alanlar</h2>
            <p className="small muted mt-1">Durum: <b>{siteConfig.sponsorsEnabled ? "açık" : "kapalı"}</b> (`SPONSORS_ENABLED`). Slotlar: parsel sayfası alt kısmı, rehber yazısı içi, bülten. İçerik `src/components/SponsorSlot.tsx` ya da Supabase `sponsors` tablosundan.</p>
          </section>
        </div>
      </section>
    </Page>
  );
}
