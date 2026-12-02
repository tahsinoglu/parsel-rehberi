import type { Metadata } from "next";
import { Suspense } from "react";
import { HaritaApp, type LiteListing, type LiteVillage } from "./HaritaApp";
import { Page } from "@/components/Page";
import { mapConfig } from "@/lib/config";
import { activeListings, district, districtSummary, uiCategories, villageBoundaries, villages, villageStats } from "@/lib/data";
import { listingParcelsFC, neighborsFC } from "@/lib/geojson";

export const metadata: Metadata = {
  title: "Kandıra tarla haritası",
  description: "Kandıra’daki satılık tarla, bağ-bahçe ve arsa ilanları parsel sınırlarıyla, köy medyanına göre renklendirilmiş uydu haritası.",
  alternates: { canonical: "/harita" },
};

export default function HaritaPage() {
  const cfg = mapConfig();
  const lite: LiteListing[] = activeListings.map((l) => ({
    id: l.id, key: l.parcelKey, village: l.village, villageName: l.villageName, category: l.category, ppm2: Math.round(l.ppm2), price: l.priceTry,
    area: l.areaM2, band: l.band, vs: l.vsMedian, tapu: l.tapu, dropped: l.priceDropped, dropPct: l.lastDropPct, days: l.daysOnMarket,
    relist: l.relistCount, ada: l.ada, parsel: l.parsel, firstSeen: l.firstSeen, since: l.onMarketSince, median: l.villageMedian, url: l.url, ornek: !!l.ornek,
    features: l.features ?? [], labels: l.labels ?? [], kimden: l.kimden ?? null,
  }));
  const vs: LiteVillage[] = villages.map((v) => ({
    slug: v.slug, name: v.name, lat: v.lat, lon: v.lon, tkgmId: v.tkgmId,
    stats: Object.fromEntries(
      uiCategories.map((c) => {
        const s = villageStats(v.slug, c.key);
        return [c.key, { n: s.activeCount, median: s.summary?.median ?? null, p25: s.summary?.p25 ?? null, p75: s.summary?.p75 ?? null, enough: s.enough, ageDays: s.medianAgeDays, newWeek: s.newThisWeek, drops: s.priceDrops }];
      }),
    ),
  }));
  const keys = activeListings.filter((l) => l.parcelKey).map((l) => l.parcelKey!);
  return (
    <Page>
      <h1 className="sr-only">Kandıra tarla haritası</h1>
      <Suspense fallback={<div className="h-[calc(100dvh-var(--header-h))] skeleton !rounded-none" />}>
        <HaritaApp
          config={cfg}
          villages={vs}
          listings={lite}
          parcels={cfg.parcelGeometry ? listingParcelsFC(activeListings) : { type: "FeatureCollection", features: [] }}
          neighbors={cfg.parcelGeometry ? neighborsFC(keys) : { type: "FeatureCollection", features: [] }}
          districtMedian={districtSummary("tarla")?.median ?? 1000}
          bbox={district.bbox}
          categories={uiCategories.map((c) => ({ key: c.key, label: c.label }))}
          approxVillages={villages.some((v) => v.approx)}
          boundaries={villageBoundaries}
        />
      </Suspense>
    </Page>
  );
}
