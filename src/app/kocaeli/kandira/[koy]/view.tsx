import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Page } from "@/components/Page";
import { Stat } from "@/components/Stat";
import { TrendChart } from "@/components/TrendChart";
import { ListingCard } from "@/components/ListingCard";
import { Faq, JsonLd } from "@/components/Faq";
import { FieldQuestions, SaleReport, AlarmBox, FollowButton, ShareButtons } from "@/components/contrib";
import { MapView } from "@/components/map/MapView";
import { Icon } from "@/components/Icon";
import { Accent } from "@/components/Underline";
import {
  districtSummary, getParcel, getVillage, villageBoundaries, isSample, listingsForVillage, meta, uiCategories, villages, villageStats, categoryLabel,
} from "@/lib/data";
import { durationPlain, monthYear, num, pct, ppm2, dateTr } from "@/lib/format";
import { FIELD_QUESTIONS } from "@/lib/questions";
import { mapConfig, siteConfig } from "@/lib/config";
import { listingParcelsFC, neighborsFC } from "@/lib/geojson";
import type { CategoryKey } from "@/lib/types";

export function faqFor(name: string, s: ReturnType<typeof villageStats>) {
  return [
    {
      q: `${name}’da tarlanın m² fiyatı ne kadar?`,
      a: s.enough
        ? `${dateTr(meta.lastScan)} itibarıyla ${name}’daki ${s.activeCount} aktif tarla ilanının medyan fiyatı ${num(s.summary!.median)} TL/m². İlanların yarısı ${num(s.summary!.p25)}–${num(s.summary!.p75)} TL/m² aralığında. Bunlar pazarlık öncesi istenen fiyatlardır.`
        : `${name}’da şu an özet çıkaracak kadar ilan yok (en az 3 ilan gerekiyor). Yeni ilan çıktığında haber almak için alarm kurabilirsiniz.`,
    },
    {
      q: "Bu fiyatlar konut imarlı arsa fiyatı mı?",
      a: "Hayır. Bu sayfadaki fiyatlar tarla ilanlarıdır; konut imarlı arsa fiyatlarıyla karıştırmayın. İmarlı arsa genellikle birkaç kat daha pahalıdır.",
    },
    {
      q: `${name}’da tarlaya ev yapılır mı?`,
      a: "Tarım arazisine yapı izni; parselin niteliğine, büyüklüğüne ve köy yerleşik alanı içinde olup olmamasına bağlıdır. “Bu arazide ne yapabilirim?” testi genel bir fikir verir; kesin bilgi için Kandıra İlçe Tarım ve Orman Müdürlüğü’ne ve belediyeye danışın.",
    },
    {
      q: "Hisseli tarla almak riskli mi?",
      a: "Hisseli tapu, tarlanın tamamı değil bir payı satılıyor demektir. Kullanım ve yapılaşma için diğer hissedarların onayı gerekebilir. Bu yüzden köy medyanını hesaplarken hisseli ilanları dışarıda bırakıyoruz.",
    },
    {
      q: "Veriler ne sıklıkla güncelleniyor?",
      a: "İlanlar haftada bir taranır. Her ilanın ilk görüldüğü tarihi, fiyat değişimlerini ve ilandan kalkışını kaydederiz.",
    },
  ];
}

export function KoyView({ koy, cat }: { koy: string; cat: CategoryKey }) {
  const v = getVillage(koy);
  if (!v) notFound();
  const s = villageStats(koy, cat);
  const list = listingsForVillage(koy, cat).sort((a, b) => (a.firstSeen < b.firstSeen ? 1 : -1));
  const dist = districtSummary(cat);
  const cfg = mapConfig();
  const keys = list.filter((l) => l.parcelKey).map((l) => l.parcelKey!);
  const vsDistrict = s.enough && dist ? s.summary!.median / dist.median : null;
  const url = `${siteConfig.url}/kocaeli/kandira/${koy}`;
  const faq = faqFor(v.name, s);
  const trendPoints = [
    ...s.history.map((h) => ({ period: h.period, median: h.median, n: h.activeCount })),
    ...(s.history.some((h) => h.period === meta.lastScan.slice(0, 7)) ? [] : [{ period: meta.lastScan.slice(0, 7), median: s.summary?.median ?? null, n: s.activeCount }]),
  ];
  const neighborsOf = villages.filter((x) => x.slug !== koy).map((x) => ({ x, d: Math.hypot(x.lat - v.lat, x.lon - v.lon) })).sort((a, b) => a.d - b.d).slice(0, 6);

  return (
    <Page>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "Place", name: `${v.name}, Kandıra, Kocaeli`, geo: { "@type": "GeoCoordinates", latitude: v.lat, longitude: v.lon }, containedInPlace: { "@type": "Place", name: "Kandıra, Kocaeli" } },
          { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
        ]}
      />
      {/* Başlık */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 grid-bg pointer-events-none [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
        <div className="wrap relative pt-8 pb-10">
          <nav aria-label="Konum" className="tiny font-bold muted flex flex-wrap items-center gap-1.5">
            <Link href="/kocaeli/kandira" transitionTypes={["nav-back"]} className="hover:text-ink no-underline">Kandıra</Link>
            <Icon name="chevronRight" size={13} />
            <span className="text-ink">{v.name}</span>
          </nav>
          <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="t-1 anim-up">
                <ViewTransition name={`koy-${koy}`} share="morph" default="none">
                  <span className="inline-block">{v.name}</span>
                </ViewTransition>
                , Kandıra satılık {categoryLabel(cat).toLocaleLowerCase("tr-TR")} fiyatları{" "}
                <span className="serif-accent text-accent-ink font-semibold">— {monthYear(meta.lastScan)}</span>
              </h1>
              <p className="lead mt-3 max-w-[680px] anim-up" style={{ animationDelay: ".08s" }}>
                Bu sayfadaki fiyatlar <b className="text-ink">tarla ilanlarıdır</b>; konut imarlı arsa fiyatlarıyla karıştırmayın.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 anim-up" style={{ animationDelay: ".14s" }}>
              <FollowButton id={`koy:${koy}`} label={v.name} />
              <Link href={`/harita?koy=${koy}`} transitionTypes={["nav-forward"]} className="btn btn-ink btn-sm"><Icon name="map" /> Haritada aç</Link>
            </div>
          </div>
          <div className="mt-6 seg" role="tablist" aria-label="Kategori">
            {uiCategories.map((c) => (
              <Link key={c.key} href={c.key === "tarla" ? `/kocaeli/kandira/${koy}` : `/kocaeli/kandira/${koy}/${c.key}`} aria-current={c.key === cat ? "page" : undefined} scroll={false}>
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Özet + harita */}
      <section className="wrap py-10 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="grid grid-cols-2 gap-3 content-start">
          <Stat
            accent
            label="Medyan fiyat"
            value={s.enough ? num(s.summary!.median) : "—"}
            unit={s.enough ? "TL/m²" : undefined}
            sub={vsDistrict ? `İlçe medyanının ${vsDistrict < 1 ? `%${Math.round((1 - vsDistrict) * 100)} altında` : `%${Math.round((vsDistrict - 1) * 100)} üstünde`}` : "Yeterli veri yok"}
            tip={<>Aktif {categoryLabel(cat).toLocaleLowerCase("tr-TR")} ilanlarının m² fiyat medyanı. {s.summary?.n ?? 0} ilan, hisseliler hariç, 50 TL/m² altı ve aşırı uç değerler ayıklandı. Kaynak: Emlakjet, {dateTr(meta.lastScan)}.</>}
          />
          <Stat label="Aktif ilan" value={s.activeCount} sub={s.newThisWeek ? `Bu hafta ${s.newThisWeek} yeni` : "Bu hafta yeni ilan yok"} tip={<>Son taramada ({dateTr(meta.lastScan)}) yayında olan ilanlar.</>} />
          <Stat label="Fiyat aralığı (p25–p75)" value={s.enough ? `${num(s.summary!.p25)}–${num(s.summary!.p75)}` : "—"} unit={s.enough ? "TL/m²" : undefined} sub="İlanların ortadaki yarısı" tip="İlanların %25’i alt sınırın altında, %25’i üst sınırın üstünde." />
          <Stat
            label={s.avgDaysOnMarket != null ? "Ort. satışta kalma" : "Medyan ilan yaşı"}
            value={s.avgDaysOnMarket != null ? durationPlain(s.avgDaysOnMarket) : s.medianAgeDays != null ? durationPlain(s.medianAgeDays) : "—"}
            sub={s.stockChangePct != null ? `Stok değişimi ${pct(s.stockChangePct, true)} (geçen aya göre)` : "Stok değişimi ikinci aydan itibaren"}
            tip="İlandan kalkan ilanlar için ilk görülme → son görülme süresi. Yeterli kalkan ilan yoksa aktif ilanların medyan yaşı gösterilir."
          />
          {!s.enough && (
            <div className="col-span-2">
              <AlarmBox village={koy} villageName={v.name} title={`${v.name}’da yeterli ilan yok, haber vermemizi ister misiniz?`} />
            </div>
          )}
        </div>
        <div className="relative rounded-[22px] overflow-hidden border border-line min-h-[320px] bg-[#1d2a22]">
          <MapView
            config={cfg}
            villages={[{ slug: v.slug, name: v.name, lat: v.lat, lon: v.lon, color: "#d9822b" }]}
            parcels={cfg.parcelGeometry ? listingParcelsFC(list) : undefined}
            neighbors={cfg.parcelGeometry ? neighborsFC(keys) : undefined}
            selectedVillage={koy}
            boundaries={villageBoundaries[koy] ? { type: "FeatureCollection", features: [{ type: "Feature", geometry: villageBoundaries[koy] as never, properties: { slug: koy, name: v.name, color: "#d9822b" } }] } : undefined}
            fitBoundary={!!villageBoundaries[koy]}
            center={[v.lon, v.lat]}
            zoom={13}
            className="absolute inset-0"
          />
          {v.approx && <span className="absolute left-3 bottom-3 badge badge-sample">Köy konumu yaklaşık</span>}
        </div>
      </section>

      {/* Trend */}
      <section className="wrap pb-6">
        <div className="card card-pad grid gap-6 md:grid-cols-[280px_1fr] md:items-center">
          <div>
            <div className="eyebrow">Son 12 ay</div>
            <h2 className="t-3 mt-2">Medyan m² fiyatı</h2>
            <p className="small muted mt-2 mb-0">Yalnızca gerçekleşen ilan fiyatları; tahmin yapmıyoruz.</p>
          </div>
          <TrendChart points={trendPoints} />
        </div>
      </section>

      {/* İlanlar */}
      <section className="wrap py-12">
        <div className="flex items-end justify-between gap-4" data-reveal>
          <div>
            <div className="eyebrow">Aktif ilanlar</div>
            <h2 className="t-2 mt-2">{list.length ? `${list.length} ${categoryLabel(cat).toLocaleLowerCase("tr-TR")} ilanı` : "Bu köyde henüz ilan yok"}</h2>
          </div>
          {list.length > 0 && <Link href={`/harita?koy=${koy}`} transitionTypes={["nav-forward"]} className="link-arrow small">Haritada gör <Icon name="arrow" /></Link>}
        </div>
        {list.length ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((l, i) => (
              <div key={l.id} data-reveal style={{ ["--d" as string]: `${Math.min(i, 9) * 50}ms` }}>
                <ListingCard l={l} showVillage={false} coords={cfg.parcelGeometry && l.parcelKey ? getParcel(l.parcelKey)?.coordinates : null} />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 max-w-2xl"><AlarmBox village={koy} villageName={v.name} title={`Bu köyde henüz ilan yok, haber verelim mi?`} /></div>
        )}
      </section>

      {/* Saha bilgisi */}
      <section id="saha" className="bg-soft border-y border-line">
        <div className="wrap py-16">
          <div className="max-w-2xl" data-reveal>
            <div className="eyebrow">Saha bilgisi · köyü bilenlerden</div>
            <h2 className="t-2 mt-2">{v.name} hakkında <Accent draw={false}>ne biliyorsunuz?</Accent></h2>
            <p className="muted mt-3">Tek tıkla cevaplayın; sonuçları hemen görün. İsim ya da e-posta istemiyoruz.</p>
          </div>
          <div className="mt-8"><FieldQuestions village={koy} villageName={v.name} questions={FIELD_QUESTIONS} /></div>
        </div>
      </section>

      <section id="satis" className="wrap py-16">
        <div className="eyebrow" data-reveal>Veren alır</div>
        <h2 className="t-2 mt-2 mb-8" data-reveal>Bu köyde arazi aldınız mı?</h2>
        <SaleReport village={koy} villageName={v.name} />
      </section>

      {/* SSS + yakın köyler */}
      <section className="wrap pb-20 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="t-2 mb-4">Sık sorulanlar</h2>
          <Faq items={faq} />
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/ne-yapabilirim" className="btn btn-line btn-sm">Bu arazide ne yapabilirim?</Link>
            <Link href="/rehber/hobi-bahcesi-kontrol-listesi" className="btn btn-line btn-sm">Tarla alırken kontrol listesi</Link>
          </div>
        </div>
        <aside>
          <h2 className="t-3 mb-4">Yakındaki köyler{v.approx ? " (yaklaşık)" : ""}</h2>
          <ul className="list-none m-0 p-0 space-y-2">
            {neighborsOf.map(({ x }) => {
              const xs = villageStats(x.slug, cat);
              return (
                <li key={x.slug}>
                  <Link href={`/kocaeli/kandira/${x.slug}`} transitionTypes={["nav-forward"]} className="card card-hover flex items-center justify-between px-4 py-3 no-underline">
                    <span className="font-bold">{x.name}</span>
                    <span className="small muted tabular">{xs.enough ? ppm2(xs.summary!.median) : `${xs.activeCount} ilan`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-8">
            <div className="tiny font-bold muted mb-2">Bu sayfayı paylaşın</div>
            <ShareButtons url={url} text={`${v.name} (Kandıra) tarla fiyatları:`} />
          </div>
          {isSample && <p className="tiny muted mt-6">Bu sayfadaki ilanlar örnek veridir; köy özeti 2 Aralık 2026 taramasından gelir.</p>}
        </aside>
      </section>
    </Page>
  );
}
