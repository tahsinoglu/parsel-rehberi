import type { Metadata } from "next";
import { ek } from "@/lib/text";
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
import { SectionNav } from "@/components/SectionNav";
import { Experts } from "@/components/Experts";
import { VillageForum } from "@/components/Forum";
import { borderNeighbors, distances, villageAreaKm2 } from "@/lib/village-info";
import { Icon } from "@/components/Icon";
import { Accent } from "@/components/Underline";
import {
  districtSummary, getParcel, getVillage, villageBoundaries, removedListings, relistedInVillage, isSample, listingsForVillage, meta, uiCategories, villages, villageStats, categoryLabel,
} from "@/lib/data";
import { daysBetween, durationPlain, m2, monthYear, num, pct, ppm2, dateTr, tlShort } from "@/lib/format";
import { FIELD_QUESTIONS } from "@/lib/questions";
import { mapConfig, siteConfig } from "@/lib/config";
import { listingParcelsFC, neighborsFC } from "@/lib/geojson";
import type { CategoryKey } from "@/lib/types";

export function faqFor(name: string, s: ReturnType<typeof villageStats>) {
  return [
    {
      q: `${ek(name, "da")} tarlanın m² fiyatı ne kadar?`,
      a: s.enough
        ? `${dateTr(meta.lastScan)} itibarıyla ${ek(name, "daki")} ${s.activeCount} aktif tarla ilanının medyan fiyatı ${num(s.summary!.median)} TL/m². İlanların yarısı ${num(s.summary!.p25)}–${num(s.summary!.p75)} TL/m² aralığında. Bunlar pazarlık öncesi istenen fiyatlardır.`
        : `${ek(name, "da")} şu an özet çıkaracak kadar ilan yok (en az 3 ilan gerekiyor). Yeni ilan çıktığında haber almak için alarm kurabilirsiniz.`,
    },
    {
      q: "Bu fiyatlar konut imarlı arsa fiyatı mı?",
      a: "Hayır. Bu sayfadaki fiyatlar tarla ilanlarıdır; konut imarlı arsa fiyatlarıyla karıştırmayın. İmarlı arsa genellikle birkaç kat daha pahalıdır.",
    },
    {
      q: `${ek(name, "da")} tarlaya ev yapılır mı?`,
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
  const nbs = borderNeighbors(koy);
  const area = villageAreaKm2(koy);
  const dists = distances(koy);
  const removed = removedListings(koy, cat);
  const relisted = relistedInVillage(koy, cat);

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

      <SectionNav
        items={[
          { id: "ozet", label: "Özet" },
          { id: "ilanlar", label: `İlanlar (${list.length})` },
          { id: "kunye", label: "Köy künyesi" },
          { id: "bilirkisi", label: "Köyü bilene sor" },
          { id: "sohbet", label: "Sohbet" },
          { id: "satis", label: "Satış geçmişi" },
          { id: "saha", label: "Saha bilgisi" },
          { id: "sss", label: "SSS" },
        ]}
      />

      {/* Özet + harita */}
      <section id="ozet" className="wrap py-10 grid gap-6 lg:grid-cols-[1.05fr_1fr] scroll-mt-[calc(var(--header-h)+64px)]">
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
              <AlarmBox village={koy} villageName={v.name} title={`${ek(v.name, "da")} yeterli ilan yok, haber vermemizi ister misiniz?`} />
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

      {/* İlanlar */}
      <section id="ilanlar" className="wrap py-12 scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="flex items-end justify-between gap-4" data-reveal>
          <div>
            <div className="eyebrow">Aktif ilanlar</div>
            <h2 className="t-2 mt-2">{list.length ? `${list.length} ${categoryLabel(cat).toLocaleLowerCase("tr-TR")} ilanı` : "Bu köyde henüz ilan yok"}</h2>
            {list.length > 0 && (
              <p className="small muted mt-2 mb-0">
                {list.filter((l) => l.kimden === "sahibi").length} sahibinden · {list.filter((l) => l.kimden === "emlakci").length} emlakçıdan
                {list.some((l) => l.labels?.includes("TAKASLI")) ? ` · ${list.filter((l) => l.labels?.includes("TAKASLI")).length} takaslı` : ""}
              </p>
            )}
          </div>
          {list.length > 0 && <Link href={`/harita?koy=${koy}`} transitionTypes={["nav-forward"]} className="link-arrow small">Haritada filtrele <Icon name="arrow" /></Link>}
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

      {/* Köy künyesi */}
      <section id="kunye" className="border-t border-line scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="wrap py-16 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div data-reveal>
            <div className="eyebrow">Köy künyesi</div>
            <h2 className="t-2 mt-2">{ek(v.name, "ı")} <Accent draw={false}>tanıyın</Accent></h2>
            <dl className="mt-6 m-0 divide-y divide-[var(--line)] border-y border-line">
              {area != null && (
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="muted font-semibold flex items-center gap-2"><Icon name="ruler" size={17} /> Köy sınırı içindeki alan</dt>
                  <dd className="m-0 font-extrabold tabular nowrap">{num(area, 1)} km² <span className="tiny muted font-semibold">({num(area * 1000)} dönüm)</span></dd>
                </div>
              )}
              {dists.map((d) => (
                <div key={d.key} className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="muted font-semibold flex items-center gap-2"><Icon name="pin" size={17} /> {d.label}</dt>
                  <dd className="m-0 font-extrabold tabular nowrap">{num(d.km)} km</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="muted font-semibold flex items-center gap-2"><Icon name="grid" size={17} /> Sınır komşuları</dt>
                <dd className="m-0 font-bold text-right">{nbs.length} köy</dd>
              </div>
            </dl>
            <p className="tiny muted mt-3">Uzaklıklar kuş uçuşudur; yol mesafesi genelde %30–60 daha fazladır. Köy sınırı: OpenStreetMap katkıcıları (ODbL).</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ShareButtons url={url} text={`${v.name} (Kandıra) tarla fiyatları ve köy bilgisi:`} />
            </div>
          </div>
          <div data-reveal style={{ ["--d" as string]: "80ms" }}>
            <h3 className="t-3">Komşu köylerle fiyat kıyası</h3>
            <p className="small muted mt-1 mb-4">Sınırı {v.name} ile birleşen köylerin medyan tarla fiyatı.</p>
            <ul className="list-none m-0 p-0 space-y-2">
              {[{ slug: koy, self: true }, ...nbs.map((x) => ({ slug: x, self: false }))].map(({ slug, self }) => {
                const xs = villageStats(slug, cat);
                const xv = getVillage(slug)!;
                const med = xs.enough ? xs.summary!.median : null;
                const maxMed = Math.max(...[koy, ...nbs].map((x) => villageStats(x, cat).summary?.median ?? 0), 1);
                const diff = med && s.enough && !self ? med / s.summary!.median - 1 : null;
                const inner = (
                  <>
                    <span className={`w-[118px] shrink-0 truncate ${self ? "font-extrabold" : "font-bold"}`}>{xv.name}</span>
                    <span className="flex-1 h-2.5 rounded-full bg-soft overflow-hidden">
                      <span className="block h-full rounded-full transition-[width] duration-1000 ease-[var(--spring)]" style={{ width: med ? `${(med / maxMed) * 100}%` : "0%", background: self ? "var(--accent)" : "var(--line-2)" }} />
                    </span>
                    <span className="w-[86px] text-right small font-extrabold tabular nowrap">{med ? num(med) : <span className="tiny muted font-semibold">{xs.activeCount} ilan</span>}</span>
                    <span className={`w-[52px] text-right tiny font-bold tabular ${diff == null ? "muted" : diff < 0 ? "text-[var(--g-ink)]" : "text-[var(--r-ink)]"}`}>{diff == null ? (self ? "bu köy" : "") : `${diff > 0 ? "+" : "−"}%${Math.abs(Math.round(diff * 100))}`}</span>
                  </>
                );
                return (
                  <li key={slug}>
                    {self ? (
                      <div className="flex items-center gap-3 px-3 py-2.5 rounded-[12px] bg-[var(--accent-soft)]">{inner}</div>
                    ) : (
                      <Link href={`/kocaeli/kandira/${slug}`} transitionTypes={["nav-forward"]} className="flex items-center gap-3 px-3 py-2.5 rounded-[12px] no-underline hover:bg-soft transition-colors">{inner}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="tiny muted mt-3">TL/m², aktif ilanların medyanı. Yüzde: {ek(v.name, "a")} göre fark.</p>
          </div>
        </div>
      </section>

      {/* Bilirkişiler */}
      <section id="bilirkisi" className="bg-[color-mix(in_srgb,var(--accent-soft)_70%,var(--bg))] border-y border-line scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="wrap py-16">
          <div className="max-w-2xl" data-reveal>
            <div className="eyebrow">Ücretsiz danışma</div>
            <h2 className="t-2 mt-2">Köyü bilene <Accent draw={false}>sorun</Accent></h2>
            <p className="muted mt-3">Köyde yaşayan ya da köyü iyi tanıyan gönüllüler; yol kışın kapanır mı, su nereden gelir, hangi mevki sel alır gibi sorularınızı ücretsiz cevaplar. Emlakçı değiller, satış yapmazlar.</p>
          </div>
          <div className="mt-8"><Experts village={koy} villageName={v.name} /></div>
        </div>
      </section>

      {/* Köy sohbeti */}
      <section id="sohbet" className="wrap py-16 scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8" data-reveal>
          <div className="max-w-2xl">
            <div className="eyebrow">Köy sohbeti</div>
            <h2 className="t-2 mt-2">{v.name} hakkında <Accent draw={false}>konuşalım</Accent></h2>
            <p className="muted mt-3 mb-0">Sorun, bildiğinizi paylaşın. Köyü takip edenlere ve bilirkişilere bildirim gider.</p>
          </div>
          <FollowButton id={`koy:${koy}`} label={v.name} />
        </div>
        <VillageForum village={koy} villageName={v.name} />
      </section>

      {/* Satış geçmişi */}
      <section id="satis" className="wrap py-16 scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="max-w-2xl" data-reveal>
          <div className="eyebrow">Ne zaman, kaça?</div>
          <h2 className="t-2 mt-2">Fiyat ve satış geçmişi</h2>
          <p className="muted mt-3">İlan fiyatı istenen fiyattır. Gerçeğe yaklaşmak için üç şeye bakıyoruz: zaman içinde medyan, ilandan kalkan ilanların son fiyatı ve köyde arazi alanların isimsiz bildirdiği fiyat aralığı.</p>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="card card-pad">
            <h3 className="t-3">Medyan m² fiyatı, son 12 ay</h3>
            <p className="tiny muted mt-1 mb-4">Yalnızca gerçekleşen ilan fiyatları; tahmin yok.</p>
            <TrendChart points={trendPoints} />
          </div>
          <div className="card card-pad">
            <h3 className="t-3">İlandan kalkanlar</h3>
            <p className="tiny muted mt-1 mb-4">İki taramada üst üste görünmeyen ilanlar. Satılmış olabilir, sahibi vazgeçmiş de olabilir.</p>
            {removed.length ? (
              <ul className="list-none m-0 p-0 divide-y divide-[var(--line)]">
                {removed.slice(0, 6).map((l) => (
                  <li key={l.id} className="py-3 flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-bold tabular">{m2(l.areaM2)} · {tlShort(l.priceTry)}</span>
                      <span className="block tiny muted">{durationPlain(daysBetween(l.firstSeen, l.lastSeen))} ilanda kaldı · {dateTr(l.lastSeen)}</span>
                    </span>
                    <span className="font-extrabold tabular nowrap">{ppm2(l.ppm2)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted m-0">Henüz ilandan kalkan ilan kaydı yok. Haftalık taramalar biriktikçe burada görünecek.</p>
            )}
            {relisted.length > 0 && (
              <p className="small mt-4 mb-0 rounded-[12px] bg-soft p-3"><b>{relisted.length} ilan</b> daha önce de ilana çıkmış; satılmadan geri gelmiş. Kartlarında “2. kez ilanda” yazar.</p>
            )}
          </div>
        </div>
        <div className="mt-10">
          <h3 className="t-3 mb-5" data-reveal>Bu köyde arazi aldınız mı? <span className="serif-accent text-accent-ink font-semibold">Veren alır.</span></h3>
          <SaleReport village={koy} villageName={v.name} />
        </div>
      </section>

      {/* Saha bilgisi */}
      <section id="saha" className="bg-soft border-y border-line scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="wrap py-16">
          <div className="max-w-2xl" data-reveal>
            <div className="eyebrow">Saha bilgisi · köyü bilenlerden</div>
            <h2 className="t-2 mt-2">{v.name} hakkında <Accent draw={false}>ne biliyorsunuz?</Accent></h2>
            <p className="muted mt-3">Tek tıkla cevaplayın; sonuçları hemen görün. İsim ya da e-posta istemiyoruz.</p>
          </div>
          <div className="mt-8"><FieldQuestions village={koy} villageName={v.name} questions={FIELD_QUESTIONS} /></div>
        </div>
      </section>

      {/* SSS */}
      <section id="sss" className="wrap py-16 pb-20 scroll-mt-[calc(var(--header-h)+64px)]">
        <div className="max-w-3xl">
          <h2 className="t-2 mb-4">Sık sorulanlar</h2>
          <Faq items={faq} />
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/ne-yapabilirim" className="btn btn-line btn-sm">Bu arazide ne yapabilirim?</Link>
            <Link href="/rehber/hobi-bahcesi-kontrol-listesi" className="btn btn-line btn-sm">Tarla alırken kontrol listesi</Link>
          </div>
          {isSample && <p className="tiny muted mt-6">Bu sayfadaki ilanlar örnek veridir; köy özeti 2 Aralık 2026 taramasından, köy sınırı OpenStreetMap’ten gelir.</p>}
        </div>
      </section>
    </Page>
  );
}
