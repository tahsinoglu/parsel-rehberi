"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { BandBadge, DropBadge, HisseliBadge } from "@/components/Badges";
import { PriceGauge } from "@/components/PriceGauge";
import { ParcelShape } from "@/components/ParcelShape";
import { ErrorNote, Success, useSubmit } from "@/components/forms";
import { durationTr, m2, ppm2, tl, tlShort } from "@/lib/format";
import { normalizeVillage, ek } from "@/lib/text";
import type { Band } from "@/lib/stats";

export type KListing = {
  sourceId: string; id: string; key: string | null; village: string; villageName: string; ppm2: number; price: number; area: number; band: Band | null;
  vs: number | null; days: number; relist: number; tapu: "mustakil" | "hisseli" | null; ada: string | null; parsel: string | null; median: number | null;
  coords: number[][][] | null; dropped: boolean; dropPct: number | null; url: string;
};
export type KVillage = { slug: string; name: string; aliases: string[]; median: number | null; p25: number | null; p75: number | null; n: number };

function site(url: string) {
  if (/emlakjet\.com/i.test(url)) return "emlakjet";
  if (/sahibinden\.com/i.test(url)) return "sahibinden";
  if (/hepsiemlak\.com/i.test(url)) return "hepsiemlak";
  return "diger";
}

/** Yapıştırılan ilan metninden fiyat, m², köy, ada/parsel ayrıştırma (otomatik çekim yok; metni kullanıcı verir). */
function parseText(t: string, villages: KVillage[]) {
  const s = t.replace(/ /g, " ");
  const priceM = s.match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,})\s*(?:TL|₺)/i) ?? s.match(/(?:₺|TL)\s*(\d{1,3}(?:[.\s]\d{3})+|\d{4,})/i);
  const areaM = s.match(/(\d{1,3}(?:[.\s]\d{3})+|\d{2,})(?:,\d+)?\s*m²|(\d{1,3}(?:[.\s]\d{3})+|\d{2,})\s*m2/i);
  const adaM = s.match(/ada\s*(?:no)?\s*[:\-]?\s*(\d{1,5})/i);
  const parM = s.match(/parsel\s*(?:no)?\s*[:\-]?\s*(\d{1,5})/i);
  const n = (x?: string) => (x ? Number(x.replace(/[.\s]/g, "")) : null);
  const ns = normalizeVillage(s);
  const village = villages.find((v) => [v.name, ...v.aliases].some((a) => normalizeVillage(a).length > 3 && ns.includes(normalizeVillage(a)))) ?? null;
  const price = n(priceM?.[1]);
  const area = n(areaM?.[1] ?? areaM?.[2]);
  return { price, area, ada: adaM?.[1] ?? null, parsel: parM?.[1] ?? null, village, hisseli: /hisseli/i.test(s) };
}

export function IlanKontrol({ listings, villages }: { listings: KListing[]; villages: KVillage[] }) {
  const sp = useSearchParams();
  const [url, setUrl] = useState(sp.get("url") ?? "");
  const [checked, setChecked] = useState(!!sp.get("url"));
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const { state, submit } = useSubmit("/api/ilan-kontrol");

  const kind = site(url);
  const found = useMemo(() => {
    if (kind !== "emlakjet") return null;
    const m = url.match(/-(\d{5,})(?:[/?#]|$)/) ?? url.match(/(\d{6,})/);
    return m ? listings.find((l) => l.sourceId === m[1]) ?? null : null;
  }, [url, kind, listings]);
  const parsed = useMemo(() => (text.trim().length > 10 ? parseText(text, villages) : null), [text, villages]);
  const similar = found ? listings.filter((l) => l.village === found.village && l.id !== found.id).sort((a, b) => Math.abs(a.area - found.area) - Math.abs(b.area - found.area)).slice(0, 3) : [];

  return (
    <div>
      <form
        onSubmit={(e) => { e.preventDefault(); setChecked(true); }}
        className="flex flex-col sm:flex-row gap-2 rounded-[18px] border-[1.5px] border-line bg-card p-2 shadow-[var(--sh-float)] focus-within:border-ink transition-colors"
      >
        <label htmlFor="ilan-url" className="sr-only">İlan linki</label>
        <input id="ilan-url" className="flex-1 min-w-0 bg-transparent outline-none px-3 h-12 font-semibold text-[16px]" placeholder="https://www.emlakjet.com/ilan/…" value={url} onChange={(e) => { setUrl(e.target.value); setChecked(false); }} inputMode="url" />
        <button className="btn btn-ink">Kontrol et</button>
      </form>
      <p className="tiny muted mt-2">Emlakjet, Sahibinden ve Hepsiemlak linkleri kabul edilir. Sahibinden ilanlarını otomatik çekmiyoruz; isterseniz ilan metnini aşağıya yapıştırabilirsiniz.</p>

      {checked && url && (
        <div key={url} className="mt-8 anim-up">
          {found ? (
            <div className="card card-pad">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="eyebrow">Bu ilan haritamızda var</div>
                  <h2 className="text-[26px] font-extrabold tracking-tight mt-1">{found.villageName}{found.ada ? ` ${found.ada}/${found.parsel}` : ""}</h2>
                  <div className="small muted font-semibold">{tl(found.price)} · {m2(found.area)}</div>
                </div>
                {found.coords && <div className="rounded-[16px] bg-soft p-1.5 anim-pop"><ParcelShape coords={found.coords} size={72} /></div>}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <BandBadge band={found.band} vs={found.vs} />
                {found.tapu === "hisseli" && <HisseliBadge />}
                {found.dropped && <DropBadge pct={found.dropPct} />}
              </div>
              <div className="mt-5 big-num">{ppm2(found.ppm2)}</div>
              {found.median && <div className="mt-8"><PriceGauge value={found.ppm2} median={found.median} /></div>}
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                <div className="panel-soft p-4"><div className="tiny muted font-bold">Satışta</div><div className="font-extrabold text-[18px] mt-1">{durationTr(found.days)}{found.relist > 1 ? `, ${found.relist}. kez ilanda` : ""}</div></div>
                <div className="panel-soft p-4"><div className="tiny muted font-bold">Köy medyanına göre</div><div className="font-extrabold text-[18px] mt-1">{found.vs ? (found.vs < 1 ? `%${Math.round((1 - found.vs) * 100)} daha ucuz` : `%${Math.round((found.vs - 1) * 100)} daha pahalı`) : "Kıyas yok"}</div></div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {found.key && <Link href={`/parsel/${found.key}`} transitionTypes={["nav-forward"]} className="btn btn-ink">Parsel sayfası <Icon name="arrow" /></Link>}
                <Link href={`/harita?ilan=${found.id}`} className="btn btn-line">Haritada gör</Link>
              </div>
              {similar.length > 0 && (
                <div className="mt-8">
                  <div className="font-bold mb-2">{ek(found.villageName, "da")} benzer büyüklükte ilanlar</div>
                  <ul className="list-none m-0 p-0 divide-y divide-[var(--line)]">
                    {similar.map((s) => (
                      <li key={s.id}>
                        <Link href={s.key ? `/parsel/${s.key}` : `/harita?ilan=${s.id}`} className="flex items-center justify-between gap-3 py-3 no-underline hover:text-accent-ink">
                          <span className="small font-semibold">{m2(s.area)} · {tlShort(s.price)}</span>
                          <span className="font-extrabold tabular">{ppm2(s.ppm2)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="panel-soft p-5">
                <div className="font-extrabold text-[19px]">{kind === "sahibinden" ? "Sahibinden ilanlarını otomatik çekmiyoruz" : kind === "diger" ? "Bu site şimdilik desteklenmiyor" : "Bu ilan henüz veritabanımızda yok"}</div>
                <p className="small muted mt-1 mb-0">
                  İsterseniz ilanı biz inceleyip sonucu e-postanıza gönderelim. İlan metnini yapıştırırsanız (fiyat, m², köy, ada/parsel) aşağıda hemen bir ön kıyas da gösteririz.
                </p>
              </div>
              <div>
                <label htmlFor="ilan-metni" className="label">İlan metni (isteğe bağlı)</label>
                <textarea id="ilan-metni" className="textarea mt-2" placeholder="İlandaki başlık, fiyat, m², ada/parsel bilgilerini buraya yapıştırın" value={text} onChange={(e) => setText(e.target.value)} />
                {parsed && (
                  <div className="mt-3 card p-4 anim-up">
                    <div className="tiny muted font-bold">Metinden okuduklarımız</div>
                    <div className="mt-2 flex flex-wrap gap-2 small">
                      <span className="badge badge-soft">Fiyat: {parsed.price ? tl(parsed.price) : "bulunamadı"}</span>
                      <span className="badge badge-soft">Alan: {parsed.area ? m2(parsed.area) : "bulunamadı"}</span>
                      <span className="badge badge-soft">Köy: {parsed.village?.name ?? "bulunamadı"}</span>
                      {parsed.ada && <span className="badge badge-soft">Ada/parsel: {parsed.ada}/{parsed.parsel ?? "?"}</span>}
                      {parsed.hisseli && <span className="badge badge-line">Hisseli</span>}
                    </div>
                    {parsed.price && parsed.area && parsed.village?.median ? (
                      <div className="mt-6">
                        <div className="font-extrabold text-[20px]">{ppm2(parsed.price / parsed.area)}</div>
                        <div className="mt-8"><PriceGauge value={parsed.price / parsed.area} median={parsed.village.median} p25={parsed.village.p25 ?? undefined} p75={parsed.village.p75 ?? undefined} /></div>
                        <p className="tiny muted mt-3 mb-0">{ek(parsed.village.name, "daki")} {parsed.village.n} aktif tarla ilanına göre. {parsed.hisseli ? "Hisseli ilanlarda m² fiyatı yanıltıcı olabilir." : ""}</p>
                      </div>
                    ) : parsed.village && !parsed.village.median ? (
                      <p className="small muted mt-3 mb-0">{parsed.village.name} için kıyas yapacak kadar ilan yok (en az 3 gerekiyor).</p>
                    ) : null}
                  </div>
                )}
              </div>
              {state.status === "ok" ? (
                <Success title="Katkınız için teşekkürler, bu ilan Kandıra haritasına eklenecek.">{email ? "İncelediğimizde sonucu e-postanıza göndereceğiz." : "Sonucu almak isterseniz bir dahaki sefere e-posta bırakabilirsiniz."}</Success>
              ) : (
                <form
                  className="card card-pad space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit({ url, text, email, consent, parsed: parsed ? { price: parsed.price, area: parsed.area, village: parsed.village?.slug, ada: parsed.ada, parsel: parsed.parsel } : null });
                  }}
                >
                  <div className="font-bold text-[18px]">Bu ilanı inceleyip sonucu e-postanıza gönderelim</div>
                  <label htmlFor="k-email" className="sr-only">E-posta</label>
                  <input id="k-email" type="email" className="input" placeholder="E-posta adresiniz (isteğe bağlı)" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>Sonucun e-postayla gönderilmesi için adresimin işlenmesine açık rıza veriyorum. <Link href="/kvkk" className="link">Aydınlatma metni</Link></span></label>
                  <ErrorNote message={state.status === "error" ? state.message : undefined} />
                  <button className="btn btn-ink w-full sm:w-auto" disabled={state.status === "sending"}>{state.status === "sending" ? "Gönderiliyor…" : "İncelemeye gönder"}</button>
                  <p className="tiny muted m-0">Her gönderim haritamıza bir veri noktası olarak eklenir. E-posta adresiniz hiçbir yerde görünmez.</p>
                </form>
              )}
            </div>
          )}
        </div>
      )}
      {!checked && (
        <div className="mt-10 grid sm:grid-cols-3 gap-3">
          {[["link", "Linki yapıştırın", "Emlakjet, Sahibinden ya da Hepsiemlak"], ["grid", "Köyle kıyaslayalım", "Medyan, aralık ve satışta kalma süresi"], ["mail", "Yoksa biz bakalım", "Haftalık oturumda inceleyip yazarız"]].map(([ic, t, d], i) => (
            <div key={t} className="panel-soft p-5" data-reveal style={{ ["--d" as string]: `${i * 80}ms` }}>
              <span className="serif-accent text-accent-ink text-[28px]">{i + 1}.</span>
              <div className="font-bold mt-1 flex items-center gap-2"><Icon name={ic as "link"} size={16} /> {t}</div>
              <p className="small muted m-0 mt-1">{d}</p>
            </div>
          ))}
        </div>
      )}
      <p className="tiny muted mt-8">Not: İlan fiyatları pazarlık öncesi istenen fiyattır. Sonuç bilgi amaçlıdır.</p>
    </div>
  );
}
