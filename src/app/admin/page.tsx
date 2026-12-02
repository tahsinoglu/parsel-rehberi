import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { currentUser } from "@/lib/auth";
import { select, storeKind } from "@/lib/store";
import { activeListings, getVillage, meta, villages } from "@/lib/data";
import { AVAILABILITY, COMPLAINT_REASONS, RELATIONS, TOPICS } from "@/lib/experts";
import { POST_KINDS, timeAgo } from "@/lib/forum";
import { dateTr } from "@/lib/format";
import { act, announce, redeploy, saveExpert } from "./actions";
import { IlanEkle } from "./IlanEkle";

export const metadata: Metadata = { title: "Yönetim", robots: { index: false, follow: false } };

type Row = Record<string, unknown> & { id: string; created_at: string };

const TABS = [
  ["genel", "Genel"],
  ["bilirkisi", "Bilirkişiler"],
  ["kullanici", "Kullanıcılar"],
  ["ilan", "İlan ekle"],
  ["sohbet", "Sohbet"],
  ["kuyruk", "Kuyruklar"],
  ["duyuru", "Duyuru"],
] as const;

const EXPERT_STATUS: Record<string, string> = { bekliyor: "Onay bekliyor", onayli: "Yayında", askida: "Askıda (şikayet)", reddedildi: "Reddedildi" };

function Btn({ action, id, label, tone = "line" }: { action: string; id: string; label: string; tone?: "line" | "ink" }) {
  return (
    <form action={act} className="inline">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button className={`btn btn-sm ${tone === "ink" ? "btn-ink" : "btn-line"}`}>{label}</button>
    </form>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="small muted py-4 m-0">{children}</p>;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/giris?next=/admin");
  if (u.role !== "admin")
    return (
      <Page>
        <section className="wrap py-20"><h1 className="t-2">Bu sayfa yöneticiler içindir</h1><p className="muted">Yönetici e-postaları <code>ADMIN_EMAILS</code> ortam değişkeninde tanımlanır.</p></section>
      </Page>
    );
  const tab = (await searchParams).b ?? "genel";
  const [checks, flags, sales, subs, alerts, experts, complaints, reveals, users, follows, posts, reports, manual, anns] = await Promise.all([
    select<Row>("link_checks"), select<Row>("listing_flags"), select<Row>("sale_reports"), select<Row>("subscribers"), select<Row>("alerts"),
    select<Row>("experts"), select<Row>("expert_complaints"), select<Row>("expert_reveals"), select<Row>("users"), select<Row>("follows"),
    select<Row>("posts"), select<Row>("post_reports"), select<Row>("manual_listings"), select<Row>("announcements"),
  ]);
  const vName = (s: unknown) => getVillage(String(s))?.name ?? String(s);
  const pending = {
    bilirkisi: experts.filter((e) => e.status === "bekliyor" || e.status === "askida").length,
    sohbet: reports.filter((r) => !r.resolved).length,
    kuyruk: checks.filter((c) => c.status !== "islendi").length + flags.filter((f) => !f.resolved).length + sales.filter((s) => !s.verified).length,
  } as Record<string, number>;
  const unmatchedPath = path.join(process.cwd(), "data/unmatched-villages.json");
  const unmatched: string[] = fs.existsSync(unmatchedPath) ? JSON.parse(fs.readFileSync(unmatchedPath, "utf8")) : [];

  return (
    <Page>
      <section className="wrap pt-8 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">Yönetim</div>
            <h1 className="t-2 mt-1">Parsel Rehberi paneli</h1>
            <p className="tiny muted mt-1 mb-0">Depo: {storeKind() === "supabase" ? "Supabase" : "yerel dosya (geliştirme)"} · Son tarama {dateTr(meta.lastScan)} · {meta.mode === "ornek" ? "örnek veri" : "canlı veri"}</p>
          </div>
          <Link href="/hesabim" className="btn btn-line btn-sm">Hesabım</Link>
        </div>

        <nav className="mt-6 seg no-scrollbar overflow-x-auto max-w-full" aria-label="Panel bölümleri">
          {TABS.map(([k, t]) => (
            <Link key={k} href={`/admin?b=${k}`} aria-current={tab === k ? "page" : undefined} scroll={false}>
              {t}{pending[k] ? <span className="badge badge-accent !text-[11px] !py-0">{pending[k]}</span> : null}
            </Link>
          ))}
        </nav>

        <div key={tab} className="mt-6 anim-up">
          {tab === "genel" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  ["Aktif ilan", activeListings.length],
                  ["Kullanıcı", users.length],
                  ["Onaylı bülten abonesi", subs.filter((s) => s.confirmed && !s.unsubscribed).length],
                  ["Takip", follows.length],
                  ["Onaylı bilirkişi", experts.filter((e) => e.status === "onayli").length],
                  ["Numara gösterimi", reveals.length],
                  ["Sohbet mesajı", posts.length],
                  ["Arazi alarmı", alerts.filter((a) => a.confirmed && !a.unsubscribed).length],
                ].map(([k, v]) => (
                  <div key={String(k)} className="panel-soft p-4"><div className="tiny muted font-bold">{k}</div><div className="big-num mt-2">{v}</div></div>
                ))}
              </div>
              <div className="card card-pad grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="font-bold">Yayına al</div>
                  <p className="small muted m-0 mt-1">Panelden eklenen ilanlar ve yeni tarama verisi siteye yeniden derlemeyle girer (~2 dk). {process.env.VERCEL_DEPLOY_HOOK_URL ? "" : "VERCEL_DEPLOY_HOOK_URL tanımlı değil."}</p>
                </div>
                <form action={redeploy}><button className="btn btn-ink" disabled={!process.env.VERCEL_DEPLOY_HOOK_URL}>Yeniden yayınla</button></form>
              </div>
              {unmatched.length > 0 && (
                <div className="card card-pad"><div className="font-bold">Eşleşmeyen köy adları</div><p className="small muted mt-1">config/village-aliases.json dosyasına ekleyin: {unmatched.join(", ")}</p></div>
              )}
            </div>
          )}

          {tab === "bilirkisi" && (
            <div className="space-y-3">
              {!experts.length && <Empty>Henüz başvuru yok.</Empty>}
              {["bekliyor", "askida", "onayli", "reddedildi"].flatMap((st) => experts.filter((e) => e.status === st)).map((e) => {
                const cs = complaints.filter((c) => c.expert_id === e.id);
                const open = cs.filter((c) => !c.resolved);
                const owner = users.find((x) => x.id === e.user_id);
                return (
                  <details key={e.id} className="card group" open={e.status === "bekliyor" || e.status === "askida"}>
                    <summary className="flex flex-wrap items-center gap-3 p-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <b>{String(e.full_name ?? e.name)}</b>
                      <span className="small muted">{vName(e.village_slug)} · {RELATIONS[String(e.relation)] ?? String(e.relation)}</span>
                      <span className={`badge ${e.status === "onayli" ? "badge-ucuz" : e.status === "askida" ? "badge-pahali" : e.status === "bekliyor" ? "badge-ortalama" : "badge-soft"}`}>{EXPERT_STATUS[String(e.status)]}</span>
                      {e.paused ? <span className="badge badge-soft">Duraklatmış</span> : null}
                      {open.length > 0 && <span className="badge badge-pahali">{open.length} açık şikayet</span>}
                      <span className="ml-auto tiny muted">{reveals.filter((r) => r.expert_id === e.id).length} gösterim · {timeAgo(e.created_at)}</span>
                    </summary>
                    <div className="border-t border-line p-4 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
                      <form action={saveExpert} className="space-y-3">
                        <input type="hidden" name="id" value={e.id} />
                        <div className="grid sm:grid-cols-2 gap-2">
                          <label className="field"><span className="tiny font-bold muted">Görünen ad</span><input name="name" className="input" defaultValue={String(e.name)} /></label>
                          <label className="field"><span className="tiny font-bold muted">Telefon</span><input name="phone" className="input" defaultValue={String(e.phone)} /></label>
                          <label className="field"><span className="tiny font-bold muted">Köyle bağı</span>
                            <select name="relation" className="select" defaultValue={String(e.relation)}>{Object.entries(RELATIONS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
                          </label>
                          <label className="field"><span className="tiny font-bold muted">Uygun zaman</span>
                            <select name="available" className="select" defaultValue={String(e.available ?? "")}><option value="">Fark etmez</option>{Object.entries(AVAILABILITY).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
                          </label>
                        </div>
                        <label className="field"><span className="tiny font-bold muted">Not</span><input name="note" className="input" defaultValue={String(e.note ?? "")} /></label>
                        <div className="flex flex-wrap gap-3">
                          {Object.entries(TOPICS).map(([k, t]) => (
                            <label key={k} className="check !text-ink"><input type="checkbox" name="topics" value={k} defaultChecked={(e.topics as string[] | undefined)?.includes(k)} /> {t}</label>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select name="status" className="select !w-auto" defaultValue={String(e.status)}>{Object.entries(EXPERT_STATUS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
                          <button className="btn btn-ink btn-sm">Kaydet</button>
                          {e.status !== "onayli" && <button name="status" value="onayli" className="btn btn-accent btn-sm">Onayla ve yayınla</button>}
                        </div>
                        <p className="tiny muted m-0">Hesap: {String(owner?.email ?? "—")} · Taahhüt: {e.pledge ? "evet" : "hayır"} · Rıza: {e.consent ? "evet" : "hayır"}</p>
                      </form>
                      <div>
                        <div className="tiny font-bold muted mb-2">Şikayetler</div>
                        {cs.length ? (
                          <ul className="list-none m-0 p-0 space-y-2">
                            {cs.map((c) => (
                              <li key={c.id} className="rounded-[12px] bg-soft p-3 small">
                                <b>{COMPLAINT_REASONS[String(c.reason)] ?? String(c.reason)}</b> <span className="tiny muted">· {timeAgo(c.created_at)}</span>
                                {c.note ? <div className="muted">{String(c.note)}</div> : null}
                                {!c.resolved ? <div className="mt-2"><Btn action="sikayet_kapat" id={c.id} label="Kapat" /></div> : <div className="tiny muted mt-1">Kapatıldı</div>}
                              </li>
                            ))}
                          </ul>
                        ) : <Empty>Şikayet yok.</Empty>}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          )}

          {tab === "kullanici" && (
            <div className="card overflow-x-auto">
              <table className="w-full small">
                <thead><tr className="text-left border-b border-line">{["E-posta", "Ad", "Rol", "Takip", "Mesaj", "Bilirkişi", "Kayıt"].map((h) => <th key={h} className="p-3 tiny muted font-bold">{h}</th>)}</tr></thead>
                <tbody>
                  {users.map((x) => (
                    <tr key={x.id} className="border-b border-line last:border-0">
                      <td className="p-3 font-semibold">{String(x.email)}</td>
                      <td className="p-3">{String(x.name ?? "—")}</td>
                      <td className="p-3">{(process.env.ADMIN_EMAILS ?? "").toLowerCase().includes(String(x.email)) ? "yönetici" : "kullanıcı"}</td>
                      <td className="p-3 tabular">{follows.filter((f) => f.user_id === x.id).length}</td>
                      <td className="p-3 tabular">{posts.filter((p) => p.user_id === x.id).length}</td>
                      <td className="p-3">{experts.filter((e) => e.user_id === x.id).map((e) => `${vName(e.village_slug)} (${EXPERT_STATUS[String(e.status)]})`).join(", ") || "—"}</td>
                      <td className="p-3 muted">{timeAgo(x.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!users.length && <div className="p-4"><Empty>Henüz kullanıcı yok.</Empty></div>}
            </div>
          )}

          {tab === "ilan" && <Suspense><IlanEkle villages={villages.map((v) => ({ slug: v.slug, name: v.name }))} initial={manual as never} /></Suspense>}

          {tab === "sohbet" && (
            <div className="space-y-3">
              {!posts.length && <Empty>Henüz mesaj yok.</Empty>}
              {[...posts].sort((a, b) => reports.filter((r) => r.post_id === b.id && !r.resolved).length - reports.filter((r) => r.post_id === a.id && !r.resolved).length || (a.created_at < b.created_at ? 1 : -1)).map((p) => {
                const rs = reports.filter((r) => r.post_id === p.id && !r.resolved);
                return (
                  <div key={p.id} className={`card p-4 ${p.status === "gizli" ? "opacity-70" : ""}`}>
                    <div className="flex flex-wrap items-center gap-2 tiny">
                      <b className="text-[14px]">{String(p.author)}</b>
                      <span className="muted">{vName(p.village_slug)} · {POST_KINDS[String(p.kind)] ?? "Yanıt"} · {timeAgo(p.created_at)}</span>
                      {p.status === "gizli" && <span className="badge badge-pahali">Gizli</span>}
                      {rs.length > 0 && <span className="badge badge-ortalama">{rs.length} bildirim</span>}
                    </div>
                    <p className="small m-0 mt-2 whitespace-pre-line">{String(p.body)}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {p.status === "gizli" ? <Btn action="mesaj_yayinla" id={p.id} label="Yayınla" /> : <Btn action="mesaj_gizle" id={p.id} label="Gizle" />}
                      <Btn action="mesaj_sil" id={p.id} label="Sil" />
                      {rs.map((r) => <Btn key={r.id} action="rapor_kapat" id={r.id} label="Bildirimi kapat" />)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "kuyruk" && (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="card card-pad">
                <div className="font-bold">“Bu ilan makul mu?” kuyruğu</div>
                {checks.filter((c) => c.status !== "islendi").map((c) => (
                  <div key={c.id} className="border-t border-line py-3 small">
                    <a href={String(c.url)} target="_blank" rel="noopener" className="link font-semibold break-all">{String(c.url).slice(0, 80)}</a>
                    <div className="tiny muted">{c.contact_email ? `Sonuç istendi: ${String(c.contact_email)}` : "E-posta yok"} · {timeAgo(c.created_at)}</div>
                    <div className="mt-2 flex gap-2"><Link href={`/admin?b=ilan&url=${encodeURIComponent(String(c.url))}`} className="btn btn-ink btn-sm">İlana dönüştür</Link><Btn action="islendi" id={c.id} label="İşlendi" /></div>
                  </div>
                ))}
                {!checks.some((c) => c.status !== "islendi") && <Empty>Boş.</Empty>}
              </div>
              <div className="card card-pad">
                <div className="font-bold">İlan bildirimleri</div>
                {flags.filter((f) => !f.resolved).map((f) => (
                  <div key={f.id} className="border-t border-line py-3 small"><b>{String(f.type)}</b> · {String(f.listing_id)}{f.note ? <div className="muted">{String(f.note)}</div> : null}<div className="mt-2"><Btn action="cozuldu" id={f.id} label="Çözüldü" /></div></div>
                ))}
                {!flags.some((f) => !f.resolved) && <Empty>Boş.</Empty>}
              </div>
              <div className="card card-pad">
                <div className="font-bold">Satış kayıtları</div>
                {sales.filter((s) => !s.verified).map((s) => (
                  <div key={s.id} className="border-t border-line py-3 small"><b>{vName(s.village_slug)}</b> · {String(s.year)} · {String(s.area_bucket)} · {String(s.price_bucket)}<div className="mt-2"><Btn action="dogrulandi" id={s.id} label="Doğrula" /></div></div>
                ))}
                {!sales.some((s) => !s.verified) && <Empty>Boş.</Empty>}
              </div>
            </div>
          )}

          {tab === "duyuru" && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
              <form action={announce} className="card card-pad space-y-3">
                <div className="font-bold">Köy takipçilerine duyuru gönder</div>
                <p className="small muted m-0">Ör. “Köy yolu asfaltlandı”, “Yeni imar planı askıya çıktı”. Takip edenlere site içi bildirim, “anında” seçenlere e-posta gider.</p>
                <select name="village" className="select" required defaultValue=""><option value="" disabled>Köy seçin</option>{villages.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select>
                <input name="title" className="input" placeholder="Başlık" required maxLength={120} />
                <textarea name="body" className="textarea" placeholder="Ayrıntı (isteğe bağlı)" maxLength={800} />
                <button className="btn btn-ink">Gönder</button>
              </form>
              <div className="card card-pad">
                <div className="font-bold">Gönderilenler</div>
                {anns.length ? anns.map((a) => <div key={a.id} className="border-t border-line py-3 small"><b>{vName(a.village_slug)}: {String(a.title)}</b><div className="tiny muted">{String(a.recipients ?? 0)} kişiye · {timeAgo(a.created_at)}</div></div>) : <Empty>Henüz duyuru yok.</Empty>}
              </div>
            </div>
          )}
        </div>
      </section>
    </Page>
  );
}
