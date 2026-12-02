import Link from "next/link";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { SearchBox } from "@/components/SearchBox";
import { VillageMosaic, MosaicLegend } from "@/components/VillageMosaic";
import { ListingCard } from "@/components/ListingCard";
import { Tabs } from "@/components/Tabs";
import { SubscribeForm } from "@/components/forms";
import { Icon } from "@/components/Icon";
import { ParcelShape } from "@/components/ParcelShape";
import { PriceGauge } from "@/components/PriceGauge";
import { CountUp } from "@/components/CountUp";
import {
  activeListings, allVillageStats, districtSummary, getParcel, listingForParcel, meta, parcelSearchIndex, searchIndex, weekly, villages,
} from "@/lib/data";
import { dateTr, durationTr, m2, num, ppm2, tl } from "@/lib/format";
import { siteConfig } from "@/lib/config";
import type { ListingView } from "@/lib/data";

function Cards({ items, note }: { items: ListingView[]; note?: (l: ListingView) => React.ReactNode }) {
  if (!items.length)
    return <p className="muted">Bu hafta bu listede ilan yok. Bülten ile her hafta haber verelim.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((l, i) => (
        <div key={l.id} data-reveal style={{ ["--d" as string]: `${i * 60}ms` }}>
          <ListingCard l={l} coords={l.parcelKey ? getParcel(l.parcelKey)?.coordinates : null} note={note?.(l)} />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const stats = allVillageStats("tarla");
  const dist = districtSummary("tarla")!;
  const w = weekly(6);
  const showcase = listingForParcel("144624-111-2");
  const showcaseParcel = showcase?.parcelKey ? getParcel(showcase.parcelKey) : null;
  const total = activeListings.filter((l) => l.category === "tarla").length;
  const withParcel = activeListings.filter((l) => l.parcelKey).length;
  const popular = [...stats].sort((a, b) => b.activeCount - a.activeCount).slice(0, 5);

  return (
    <Page>
      {/* 1 — Karşılama + arama */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg pointer-events-none [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
        <div className="absolute -left-60 -top-80 w-[820px] h-[820px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgb(22_35_28_/_0.09),transparent)]" />
        <div className="absolute -right-60 -top-24 w-[760px] h-[760px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgb(217_130_43_/_0.16),transparent)]" />
        <div className="wrap relative pt-10 sm:pt-16 pb-16 grid gap-12 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
          <div>
            <span className="pill anim-up"><span className="dot" /> Kandıra · {num(total)} tarla ilanı · {dateTr(meta.lastScan)}</span>
            <h1 className="t-display mt-6 anim-up" style={{ animationDelay: ".06s" }}>
              İstanbul’a yakın toprak arayanlar için <Accent>parsel parsel</Accent> fiyat haritası
            </h1>
            <p className="lead mt-6 max-w-[560px] anim-up" style={{ animationDelay: ".14s" }}>
              Satılık tarla ve bahçeleri <b className="text-ink">gerçek parsel sınırıyla</b> görün. Köyün ortalamasına göre ucuz mu, kaç aydır satılmıyor, daha önce ilana çıkmış mı, hepsi tek bakışta.
            </p>
            <div className="mt-8 max-w-[620px] anim-up" style={{ animationDelay: ".22s" }}>
              <SearchBox villages={searchIndex()} parcels={parcelSearchIndex()} />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="tiny muted font-semibold mr-1">Sık bakılanlar:</span>
                {popular.map((s) => (
                  <Link key={s.slug} href={`/kocaeli/kandira/${s.slug}`} transitionTypes={["nav-forward"]} className="badge badge-soft !py-1.5 !px-3 !text-[13px] no-underline hover:!bg-[var(--line)] transition-colors">
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Vitrin: gerçek bir parsel kartı */}
          {showcase && (
            <div className="relative mx-auto w-full max-w-[420px] my-6 anim-up" style={{ animationDelay: ".3s" }}>
              <Link href={`/parsel/${showcase.parcelKey}`} transitionTypes={["nav-forward"]} className="card block p-6 no-underline shadow-[var(--sh-float)] rotate-[1.2deg] hover:rotate-0 transition-transform duration-700 ease-[var(--spring)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow">Örnek parsel kartı</div>
                    <div className="mt-2 text-[22px] font-extrabold tracking-tight">{showcase.villageName} {showcase.ada}/{showcase.parsel}</div>
                    <div className="small muted font-semibold">{m2(showcase.areaM2)} · {showcaseParcel?.nitelik ?? showcase.imar ?? "Tarla"}</div>
                  </div>
                  <div className="rounded-[16px] bg-soft p-1.5">
                    {showcaseParcel ? (
                      <ParcelShape coords={showcaseParcel.coordinates} size={78} name={`parsel-${showcase.parcelKey}`} />
                    ) : (
                      <div className="w-[78px] h-[78px] grid place-items-center text-[#e5484d]"><Icon name="pin" size={30} /></div>
                    )}
                  </div>
                </div>
                <div className="mt-5 flex items-end justify-between gap-3">
                  <div>
                    <div className="big-num">{ppm2(showcase.ppm2)}</div>
                    <div className="small muted font-semibold mt-1">{tl(showcase.priceTry)}</div>
                  </div>
                </div>
                {showcase.villageMedian && (
                  <div className="mt-8">
                    <PriceGauge value={showcase.ppm2} median={showcase.villageMedian} compact />
                    <div className="mt-3 tiny muted font-semibold">Köy medyanı {ppm2(showcase.villageMedian)}</div>
                  </div>
                )}
              </Link>
              <div className="absolute -left-2 sm:-left-12 -bottom-8 card px-3.5 py-2.5 shadow-[var(--sh-float)] float flex items-center gap-2.5">
                <span className="grid place-items-center w-8 h-8 rounded-[10px] bg-[var(--g)] text-white"><Icon name="trendDown" size={16} strokeWidth={2.2} /></span>
                <span>
                  <span className="block tiny font-extrabold uppercase tracking-[.12em] muted">Köye göre</span>
                  <span className="block text-[14px] font-extrabold text-[var(--g-ink)]">%{Math.round((1 - (showcase.vsMedian ?? 1)) * 100)} ucuz</span>
                </span>
              </div>
              <div className="absolute -right-2 sm:-right-8 -top-9 card px-3.5 py-2.5 shadow-[var(--sh-float)] float flex items-center gap-2.5" style={{ animationDelay: "1.4s" }}>
                <span className="grid place-items-center w-8 h-8 rounded-[10px] bg-ink text-[var(--bg)]"><Icon name="clock" size={16} /></span>
                <span>
                  <span className="block tiny font-extrabold uppercase tracking-[.12em] muted">Satışta</span>
                  <span className="block text-[14px] font-extrabold">{durationTr(showcase.daysOnMarket)}, {showcase.relistCount} kez ilanda</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Canlı şerit */}
        <div className="border-y border-line bg-soft py-4">
          <div className="marquee" aria-hidden="true">
            <div>
              {[...stats, ...stats].filter((s) => s.enough).map((s, i) => (
                <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap text-[15px]">
                  <span className="serif-accent text-muted">{s.name}</span>
                  <b className="tabular">{num(s.summary!.median)} TL/m²</b>
                  <span className="text-line-2 mx-2">/</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2 — Köy fiyat mozaiği */}
      <section className="wrap py-20 sm:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div data-reveal>
            <div className="eyebrow">Kandıra · {villages.length} köy</div>
            <h2 className="t-1 mt-3">Köy köy <Accent draw={false}>tarla</Accent> fiyatı</h2>
            <p className="lead mt-4 max-w-[620px]">
              Her karo bir köy. Rakam, o köydeki aktif tarla ilanlarının medyan m² fiyatı. Konut imarlı arsa değil, <b className="text-ink">tarla</b>.
            </p>
          </div>
          <Link href="/harita" transitionTypes={["nav-forward"]} className="btn btn-line self-start md:self-auto" data-reveal>
            <Icon name="map" /> Haritada aç
          </Link>
        </div>
        <div className="mt-6" data-reveal><MosaicLegend districtMedian={dist.median} /></div>
        <div className="mt-6">
          <VillageMosaic stats={stats} districtMedian={dist.median} limit={30} />
        </div>
        <div className="mt-6 text-center">
          <Link href="/kocaeli/kandira" transitionTypes={["nav-forward"]} className="link-arrow">
            Tüm {villages.length} köyü gör <Icon name="arrow" />
          </Link>
        </div>
      </section>

      {/* 3 — Bu hafta */}
      <section className="bg-soft border-y border-line">
        <div className="wrap py-20 sm:py-24">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div data-reveal>
              <div className="eyebrow">Bu hafta Kandıra’da</div>
              <h2 className="t-1 mt-3">
                <CountUp value={w.yeniCount} /> yeni ilan, <CountUp value={w.dusenCount} /> fiyat düşüşü
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-6 sm:gap-10" data-reveal>
              <div><div className="big-num"><CountUp value={total} /></div><div className="tiny muted font-bold mt-1">aktif ilan</div></div>
              <div><div className="big-num"><CountUp value={Math.round((withParcel / Math.max(1, total)) * 100)} prefix="%" /></div><div className="tiny muted font-bold mt-1">parseli belli</div></div>
              <div><div className="big-num"><CountUp value={dist.median} /></div><div className="tiny muted font-bold mt-1">medyan TL/m²</div></div>
            </div>
          </div>
          <div className="mt-10">
            <Tabs
              tabs={[
                { key: "yeni", label: <>Yeni ilanlar</>, content: <Cards items={w.yeni} /> },
                { key: "dusen", label: <>Fiyatı düşenler</>, content: <Cards items={w.dusen} /> },
                { key: "uzun", label: <>En uzun satışta</>, content: <Cards items={w.uzun} /> },
                { key: "ucuz", label: <>Köyüne göre en ucuz</>, content: <Cards items={w.ucuz} /> },
              ]}
            />
          </div>
        </div>
      </section>

      {/* 4 — Soru / katkı */}
      <section className="wrap py-20 sm:py-24">
        <div className="grid gap-4 md:grid-cols-2">
          <div data-reveal className="card card-hover group p-7 sm:p-9 flex flex-col">
            <span className="grid place-items-center w-12 h-12 rounded-[14px] bg-ink text-[var(--bg)] transition-transform duration-500 ease-[var(--spring)] group-hover:-rotate-6 group-hover:scale-105"><Icon name="question" size={22} /></span>
            <h2 className="t-2 mt-6">Bir sorum var</h2>
            <p className="muted mt-3 mb-6">Gözünüze bir ilan mı takıldı? Linkini yapıştırın, köy ortalamasına göre nerede durduğunu söyleyelim. Köyle ilgili sorularınızı da o köyü bilen gönüllülere <b className="text-ink">ücretsiz</b> sorabilirsiniz.</p>
            <span className="mt-auto flex flex-wrap gap-2">
              <Link href="/ilan-kontrol" transitionTypes={["nav-forward"]} className="btn btn-ink btn-sm">Bu ilan makul mu?</Link>
              <Link href="/ne-yapabilirim" transitionTypes={["nav-forward"]} className="btn btn-line btn-sm">Bu arazide ne yapabilirim?</Link>
            </span>
          </div>
          <Link href="/katki" transitionTypes={["nav-forward"]} data-reveal style={{ ["--d" as string]: "90ms" }} className="card card-hover group p-7 sm:p-9 no-underline flex flex-col bg-[var(--accent-soft)] !border-transparent">
            <span className="grid place-items-center w-12 h-12 rounded-[14px] bg-accent text-[#1d1206] transition-transform duration-500 ease-[var(--spring)] group-hover:rotate-6 group-hover:scale-105"><Icon name="pen" size={22} /></span>
            <h2 className="t-2 mt-6">Bildiğim bir şey var</h2>
            <p className="muted mt-3 mb-6">Köy yolu kışın açık mı, elektrik nerede, geçen yıl kaça satıldı? Tek tıkla paylaşın ya da köyünüzün <b className="text-ink">gönüllü bilirkişisi</b> olun; toprak arayanlar size birkaç soru sorabilsin.</p>
            <span className="mt-auto"><span className="btn btn-accent btn-sm">Köyümü biliyorum</span></span>
          </Link>
        </div>
      </section>

      {/* 5 — Bülten */}
      <section className="wrap pb-24">
        <div data-reveal="scale" className="relative overflow-hidden rounded-[28px] bg-[#16231c] text-white p-8 sm:p-12 grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center">
          <div className="absolute -right-40 -top-40 w-[520px] h-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(217_130_43_/_0.35),transparent)] pointer-events-none" />
          <div className="relative">
            <div className="eyebrow !text-[#f2ae6d]">Her pazartesi · ücretsiz</div>
            <h2 className="t-1 mt-3 !text-white">Haftanın tarlaları, <span className="serif-accent text-[#f2ae6d]">e-postanızda</span></h2>
            <p className="mt-4 text-white/75">Yeni ilanlar, fiyatı düşenler, köy medyanının en altındakiler ve bir köy tanıtımı. Beş dakikada okunur.</p>
            {siteConfig.whatsappChannel && (
              <a href={siteConfig.whatsappChannel} className="mt-5 inline-flex items-center gap-2 font-bold text-white/90 hover:text-white">
                <Icon name="whatsapp" /> WhatsApp kanalına katılın <Icon name="external" size={15} />
              </a>
            )}
          </div>
          <div className="relative">
            <SubscribeForm source="ana-sayfa" dark />
          </div>
        </div>
      </section>
    </Page>
  );
}
