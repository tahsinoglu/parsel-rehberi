import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { IlanKontrol, type KListing, type KVillage } from "./IlanKontrol";
import { activeListings, getParcel, villages, villageStats } from "@/lib/data";

export const metadata: Metadata = {
  title: "Bu ilan makul mu?",
  description: "Emlakjet, Sahibinden ya da Hepsiemlak ilan linkini yapıştırın; köy medyanına göre fiyatını, satışta kalma süresini ve benzer ilanları görün.",
  alternates: { canonical: "/ilan-kontrol" },
};

export default function Page_() {
  const ls: KListing[] = activeListings.map((l) => ({
    sourceId: l.sourceId, id: l.id, key: l.parcelKey, village: l.village, villageName: l.villageName, ppm2: Math.round(l.ppm2), price: l.priceTry, area: l.areaM2,
    band: l.band, vs: l.vsMedian, days: l.daysOnMarket, relist: l.relistCount, tapu: l.tapu, ada: l.ada, parsel: l.parsel, median: l.villageMedian,
    coords: l.parcelKey ? getParcel(l.parcelKey)?.coordinates ?? null : null, dropped: l.priceDropped, dropPct: l.lastDropPct, url: l.url,
  }));
  const vs: KVillage[] = villages.map((v) => {
    const s = villageStats(v.slug);
    return { slug: v.slug, name: v.name, aliases: v.emlakjetNames, median: s.enough ? s.summary!.median : null, p25: s.summary?.p25 ?? null, p75: s.summary?.p75 ?? null, n: s.activeCount };
  });
  return (
    <Page>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg pointer-events-none [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
        <div className="wrap-narrow relative pt-14 sm:pt-20 pb-24">
          <div className="eyebrow anim-up">Ücretsiz kontrol</div>
          <h1 className="t-display mt-4 anim-up" style={{ animationDelay: ".06s" }}>Bu ilan <Accent>makul mu?</Accent></h1>
          <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>
            İlanın linkini yapıştırın. Kandıra’daki tarla ilanlarından biriyse sonucu hemen gösteririz: köy medyanına göre nerede durduğu, kaç gündür satışta olduğu ve benzer ilanlar.
          </p>
          <div className="mt-8 anim-up" style={{ animationDelay: ".18s" }}>
            <Suspense>
              <IlanKontrol listings={ls} villages={vs} />
            </Suspense>
          </div>
        </div>
      </section>
    </Page>
  );
}
