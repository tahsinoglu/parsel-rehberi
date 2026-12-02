import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Page";
import { MapView } from "@/components/map/MapView";
import { ParcelShape } from "@/components/ParcelShape";
import { PriceGauge } from "@/components/PriceGauge";
import { Timeline } from "@/components/Timeline";
import { RuleResults } from "@/components/RuleResults";
import { BandBadge, DropBadge, HisseliBadge } from "@/components/Badges";
import { FollowButton, ListingFlags, ShareButtons } from "@/components/contrib";
import { SponsorSlot } from "@/components/SponsorSlot";
import { Icon } from "@/components/Icon";
import { InfoTip } from "@/components/InfoTip";
import { getParcel, getVillage, listingForParcel, listingsForParcel, listingViews, meta, villageBoundaries } from "@/lib/data";
import { dateTr, durationTr, m2, num, ppm2, tl } from "@/lib/format";
import { googleSatUrl, mapConfig, siteConfig, tkgmParcelUrl } from "@/lib/config";
import { listingParcelsFC, neighborsFC } from "@/lib/geojson";
import { ringCentroid, bboxOf } from "@/lib/geo";
import { loadRules } from "@/lib/rules";
import { evaluate, nitelikKey } from "@/lib/rules-engine";

export function generateStaticParams() {
  return [...new Set(listingViews.filter((l) => l.parcelKey).map((l) => l.parcelKey!))].map((key) => ({ key }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const l = listingForParcel(key);
  if (!l) return {};
  const v = getVillage(l.village);
  return {
    title: `${v?.name} ${l.ada} ada / ${l.parsel} parsel · ${ppm2(l.ppm2)}`,
    description: `${v?.name} (Kandıra) ${l.ada}/${l.parsel}: ${m2(l.areaM2)}, ${tl(l.priceTry)}. ${durationTr(l.daysOnMarket)} satışta${l.relistCount > 1 ? `, ${l.relistCount} kez ilana çıktı` : ""}. Köy medyanına göre konumu ve ilan geçmişi.`,
    alternates: { canonical: `/parsel/${key}` },
  };
}

function Row({ k, v, tip }: { k: string; v: React.ReactNode; tip?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-line last:border-0">
      <dt className="small muted font-semibold flex items-center gap-2">{k}{tip && <InfoTip>{tip}</InfoTip>}</dt>
      <dd className="m-0 font-bold text-right tabular">{v}</dd>
    </div>
  );
}

export default async function ParselPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  // Parsel geometrisi (TKGM) henüz alınmamış olabilir: o durumda sayfa ilan bilgisiyle çalışır
  const p = getParcel(key);
  const l = listingForParcel(key);
  if (!l) notFound();
  const v = getVillage(l.village)!;
  const mahalleId = Number(key.split("-")[0]);
  const ada = l.ada ?? p?.ada ?? "";
  const parsel = l.parsel ?? p?.parsel ?? "";
  const chain = listingsForParcel(key);
  const cfg = mapConfig();
  const [lon, lat] = p ? ringCentroid(p.coordinates[0]) : [v.lon, v.lat];
  const bb = p ? bboxOf(p.coordinates) : null;
  const pad = 0.004;
  const nitelik = p?.nitelik ?? l.imar;
  const rules = loadRules();
  const evals = evaluate(rules, { nitelik: nitelikKey(nitelik), alan: p?.areaM2 ?? l.areaM2, tapu: l.tapu, yerlesik: null, aileAlan: null });
  const url = `${siteConfig.url}/parsel/${key}`;
  const alanUyumsuz = !!p && (l.flags.includes("alan_uyumsuz") || (l.tapu !== "hisseli" && Math.abs((l.areaM2 - p.areaM2) / p.areaM2) > 0.1));
  const boundary = villageBoundaries[v.slug];

  return (
    <Page>
      <section className="wrap pt-6 pb-4">
        <nav aria-label="Konum" className="tiny font-bold muted flex flex-wrap items-center gap-1.5">
          <Link href="/kocaeli/kandira" className="hover:text-ink no-underline">Kandıra</Link>
          <Icon name="chevronRight" size={13} />
          <Link href={`/kocaeli/kandira/${v.slug}`} transitionTypes={["nav-back"]} className="hover:text-ink no-underline">{v.name}</Link>
          <Icon name="chevronRight" size={13} />
          <span className="text-ink">{ada}/{parsel}</span>
        </nav>
        <div className="mt-5 flex items-center gap-5">
          <div className="rounded-[20px] bg-soft p-2 shrink-0">
            {p ? (
              <ParcelShape coords={p.coordinates} size={88} name={`parsel-${key}`} dashed={l.tapu === "hisseli"} />
            ) : (
              <div className="w-[88px] h-[88px] grid place-items-center text-muted" title="Parsel sınırı henüz alınmadı"><Icon name="pin" size={30} /></div>
            )}
          </div>
          <div className="min-w-0">
            <div className="eyebrow">Parsel karnesi</div>
            <h1 className="t-1 mt-1 anim-up">{v.name} {ada} ada / {parsel} parsel</h1>
            <div className="mt-3 flex flex-wrap gap-1.5 anim-up" style={{ animationDelay: ".08s" }}>
              <BandBadge band={l.band} vs={l.vsMedian} />
              {l.tapu === "hisseli" && <HisseliBadge />}
              {l.priceDropped && <DropBadge pct={l.lastDropPct} />}
              {!l.active && <span className="badge badge-soft">İlandan kalktı</span>}
              {l.ornek && <span className="badge badge-sample">Örnek ilan</span>}
              {p?.ornek && <span className="badge badge-sample">Örnek geometri</span>}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap pb-12 grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        {/* Harita */}
        <div className="lg:sticky lg:top-[calc(var(--header-h)+16px)] space-y-3">
          <div className="relative rounded-[24px] overflow-hidden border border-line h-[340px] sm:h-[460px] bg-[#1d2a22] anim-up">
            {cfg.parcelGeometry && p && bb ? (
              <MapView
                config={cfg}
                parcels={listingParcelsFC([l])}
                neighbors={neighborsFC([key])}
                selectedKey={key}
                bounds={[bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad]}
                className="absolute inset-0"
              />
            ) : (
              <MapView
                config={cfg}
                villages={[{ slug: v.slug, name: v.name, lat: v.lat, lon: v.lon, color: "#e5484d" }]}
                boundaries={boundary ? { type: "FeatureCollection", features: [{ type: "Feature", geometry: boundary as never, properties: { slug: v.slug, name: v.name, color: "#d9822b" } }] } : undefined}
                fitBoundary={!!boundary}
                center={[v.lon, v.lat]}
                zoom={12.5}
                className="absolute inset-0"
              />
            )}
            {!p && (
              <div className="absolute left-3 right-16 top-3 card p-3 small shadow-[var(--sh-float)]">
                <b>Parsel sınırı henüz yok.</b> İlandaki ada/parsel ilk TKGM taramasında haritaya işlenecek. Şimdilik köy sınırı gösteriliyor; parselin yerini TKGM Parsel Sorgu’da görebilirsiniz.
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <a href={l.url} target="_blank" rel="noopener nofollow" className="btn btn-line btn-sm">İlanı aç <Icon name="external" size={15} /></a>
            <a href={googleSatUrl(lat, lon)} target="_blank" rel="noopener" className="btn btn-line btn-sm">{p ? "Uydudan bak" : "Köyü uydudan gör"} <Icon name="external" size={15} /></a>
            <a href={tkgmParcelUrl(mahalleId, ada, parsel)} target="_blank" rel="noopener nofollow" className="btn btn-line btn-sm">Parseli TKGM’de gör <Icon name="external" size={15} /></a>
          </div>
          <p className="tiny muted m-0">İlan fotoğrafı ve açıklaması kopyalanmaz; ayrıntılar için orijinal ilana bakın.</p>
        </div>

        {/* Kart */}
        <div className="space-y-4">
          <div className="card card-pad anim-up" style={{ animationDelay: ".1s" }}>
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <div className="tiny muted font-bold">İstenen fiyat</div>
                <div className="big-num mt-1">{tl(l.priceTry)}</div>
              </div>
              <div className="text-right">
                <div className="tiny muted font-bold">m² fiyatı</div>
                <div className="text-[24px] font-extrabold tracking-tight tabular nowrap">{ppm2(l.ppm2)}</div>
              </div>
            </div>
            {l.villageMedian ? (
              <div className="mt-10">
                <PriceGauge value={l.ppm2} median={l.villageMedian} />
              </div>
            ) : (
              <p className="small muted mt-4">{v.name} için köy medyanı hesaplanacak kadar ilan yok.</p>
            )}
            <div className="mt-6 rounded-[16px] bg-[var(--accent-soft)] p-4">
              <div className="font-extrabold text-[18px] flex items-center gap-2">
                <Icon name="clock" />
                {durationTr(l.daysOnMarket).replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"))} satışta
                {l.relistCount > 1 ? `, ${l.relistCount} kez ilana çıktı` : ""}
              </div>
              <div className="small muted mt-1">İlana ilk giriş: {dateTr(l.onMarketSince)}</div>
            </div>
            <dl className="mt-4 m-0">
              <Row k="İlandaki alan" v={m2(l.areaM2)} />
              <Row
                k="Tapu alanı"
                v={p ? <>{num(p.areaM2, 2)} m²{alanUyumsuz && <span className="badge badge-pahali ml-2">Alan uyumsuz</span>}</> : <span className="muted font-semibold">TKGM’den alınacak</span>}
                tip={p ? <>TKGM Parsel Sorgu verisi ({dateTr(p.fetchedAt)}). Müstakil tapuda ilandaki alanla %10’dan fazla fark varsa işaretlenir.</> : undefined}
              />
              <Row k="Nitelik" v={p?.nitelik ?? "—"} />
              <Row k="Mevkii" v={p?.mevkii ?? "—"} />
              <Row k="Tapu tipi" v={l.tapu === "hisseli" ? "Hisseli" : l.tapu === "mustakil" ? "Müstakil" : "Belirtilmemiş"} tip={l.tapu === "hisseli" ? "Hisseli tapu: tarlanın tamamı değil, bir payı satılıyor." : undefined} />
              <Row k="İmar durumu (ilana göre)" v={l.imar ?? "—"} />
              <Row k="Pafta" v={p?.pafta ?? "—"} />
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <FollowButton id={`parsel:${key}`} label={`${v.name} ${ada}/${parsel}`} />
              <Link href={`/alarm?koy=${v.slug}`} className="btn btn-line btn-sm"><Icon name="bell" /> Fiyatı düşerse haber ver</Link>
            </div>
          </div>

          <div className="card card-pad">
            <h2 className="t-3">Fiyat ve ilan geçmişi</h2>
            <p className="tiny muted mt-1 mb-5">Her haftalık taramada kaydedilir. Aynı parsel farklı ilan numarasıyla çıktığında da yakalanır.</p>
            <Timeline chain={chain} />
          </div>

          <div className="card card-pad">
            <h2 className="t-3">Bu parsel hakkında bilginiz var mı?</h2>
            <p className="small muted mt-1 mb-4">Tek tık yeter; isim istemiyoruz.</p>
            <ListingFlags listingId={l.id} />
          </div>
        </div>
      </section>

      <section className="bg-soft border-y border-line">
        <div className="wrap py-14 grid gap-8 lg:grid-cols-[320px_1fr]">
          <div>
            <div className="eyebrow">Kural özeti</div>
            <h2 className="t-2 mt-2">Bu arazide ne yapabilirim?</h2>
            <p className="small muted mt-3">Nitelik ({nitelik ?? "bilinmiyor"}), alan ve tapu tipine göre genel bir özet. Köy yerleşik alanı ve ailenizin diğer arazileri hesaba katılmadı.</p>
            <Link href={`/ne-yapabilirim?nitelik=${nitelikKey(nitelik) ?? ""}&alan=${Math.round(p?.areaM2 ?? l.areaM2)}&tapu=${l.tapu ?? ""}`} className="btn btn-ink btn-sm mt-3">Kendi durumumla test et</Link>
          </div>
          <RuleResults items={evals} note={rules.genel_not} />
        </div>
      </section>

      <section className="wrap py-12 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="t-3">Paylaşın</h2>
          <p className="small muted mt-1 mb-0">WhatsApp’ta uydu görüntüsü ve fiyatla düzgün önizleme çıkar.</p>
        </div>
        <ShareButtons url={url} text={`${v.name} ${ada}/${parsel}: ${ppm2(l.ppm2)}, ${durationTr(l.daysOnMarket)} satışta.`} />
        <div className="md:col-span-2"><SponsorSlot slot="parsel-alt" fallbackTitle="Bahçeni kur: fidan, damla sulama, çit" /></div>
        <p className="tiny muted md:col-span-2 m-0">Kaynak: Emlakjet ilanı, TKGM parsel verisi. Son tarama {dateTr(meta.lastScan)}. İlan fiyatları pazarlık öncesi istenen fiyattır.</p>
      </section>
    </Page>
  );
}
