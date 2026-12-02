/**
 * Sitenin okuduğu tüm veri buradan geçer. Kaynak: data/*.json (veri hattının çıktısı).
 * Sayfalar derleme anında statik üretilir; yeni veri = yeni derleme (git push).
 */
import villagesJson from "../../data/villages.json";
import listingsJson from "../../data/listings.json";
import parcelsJson from "../../data/parcels.json";
import statsJson from "../../data/village-stats.json";
import metaJson from "../../data/meta.json";
import boundariesJson from "../../data/village-boundaries.json";
import manualJson from "../../data/manual-listings.json";
import categoriesJson from "../../config/categories.json";
import districtsJson from "../../config/districts.json";
import type { CategoryKey, DataMeta, Listing, Parcel, Village, VillageStatRow } from "./types";
import { summarize, bandFor, MIN_SAMPLE, type Band, type Summary } from "./stats";
import { daysBetween } from "./format";

export const meta = metaJson as DataMeta;
export const villages = (villagesJson as unknown as Village[]).slice().sort((a, b) => a.name.localeCompare(b.name, "tr"));
type ManualRow = {
  id: string; village_slug: string; category: CategoryKey; title: string; url: string | null; price_try: number; area_m2: number; ada: string | null; parsel: string | null;
  tapu: "mustakil" | "hisseli" | null; imar: string | null; listing_date: string; kimden: "emlakci" | "sahibi" | null; takas: boolean; features: string[]; created_at: string;
};
const tkgmIdOf = new Map((villagesJson as unknown as Village[]).map((v) => [v.slug, v.tkgmId]));
/** Yönetim panelinden elle eklenen ilanlar (scripts/pull-db.ts) */
const manualListings: Listing[] = (manualJson as unknown as ManualRow[]).map((m) => {
  const seen = m.created_at.slice(0, 10);
  const tk = tkgmIdOf.get(m.village_slug);
  return {
    id: `el-${m.id.slice(0, 8)}`, source: "kullanici", sourceId: m.id, url: m.url ?? "", title: m.title, village: m.village_slug, category: m.category,
    areaM2: m.area_m2, priceTry: m.price_try, listingDate: m.listing_date, tapu: m.tapu, imar: m.imar, ada: m.ada, parsel: m.parsel,
    parcelKey: tk && m.ada && m.parsel ? `${tk}-${m.ada}-${m.parsel}` : null, firstSeen: seen, lastSeen: (metaJson as DataMeta).lastScan > seen ? (metaJson as DataMeta).lastScan : seen,
    active: true, flags: ["elle"], features: m.features ?? [], labels: m.takas ? ["TAKASLI"] : [], kimden: m.kimden,
    history: [{ at: seen, price: m.price_try }], events: [{ type: "yeni", at: seen }],
  };
});
const scraped = listingsJson as unknown as Listing[];
// Aynı ilan hem taramada hem elle varsa taramadaki kullanılır
export const listings = [...scraped, ...manualListings.filter((m) => !m.url || !scraped.some((s) => s.url === m.url))];
export const parcels = parcelsJson as unknown as Parcel[];
export const statHistory = statsJson as unknown as VillageStatRow[];
/** Köy sınırları (OpenStreetMap, ODbL): slug → GeoJSON Polygon/MultiPolygon */
export const villageBoundaries = boundariesJson as unknown as Record<string, { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] }>;
export const categories = categoriesJson as { key: CategoryKey; label: string; emlakjet: string; main?: boolean; hiddenInUi?: boolean }[];
export const uiCategories = categories.filter((c) => !c.hiddenInUi);
export const district = districtsJson[0] as unknown as {
  il: string; ilSlug: string; ilce: string; slug: string; center: [number, number]; bbox: [number, number, number, number];
};

export const TODAY = meta.lastScan;
export const isSample = meta.mode === "ornek";

const villageBySlug = new Map(villages.map((v) => [v.slug, v]));
const parcelByKey = new Map(parcels.map((p) => [p.key, p]));

export function getVillage(slug: string) {
  return villageBySlug.get(slug) ?? null;
}
export function getParcel(key: string) {
  return parcelByKey.get(key) ?? null;
}
export function categoryLabel(k: CategoryKey) {
  return categories.find((c) => c.key === k)?.label ?? k;
}

// ---------------------------------------------------------------------------
// İlan türevleri

export type ListingView = Listing & {
  ppm2: number;
  /** Aynı parselin ilk görüldüğü tarih (yeniden ilana çıkmalar dahil) */
  onMarketSince: string;
  daysOnMarket: number;
  relistCount: number; // kaç kez ilana çıktı (1 = bir kez)
  priceDropped: boolean;
  lastDropPct: number | null;
  band: Band | null;
  villageMedian: number | null;
  vsMedian: number | null; // 0.82 = medyanın %18 altı
  villageName: string;
  hasGeometry: boolean;
};

/** Hisseli ilanlar köy medyanına varsayılan olarak dahil edilmez. */
export const INCLUDE_HISSELI_IN_MEDIAN = process.env.INCLUDE_HISSELI_IN_MEDIAN === "true";

const byParcel = new Map<string, Listing[]>();
for (const l of listings) {
  if (!l.parcelKey) continue;
  const arr = byParcel.get(l.parcelKey) ?? [];
  arr.push(l);
  byParcel.set(l.parcelKey, arr);
}

function ppm2Of(l: Listing) {
  return l.priceTry / l.areaM2;
}

const summaryCache = new Map<string, Summary | null>();
export function villageSummary(slug: string, category: CategoryKey = "tarla"): Summary | null {
  const key = `${slug}|${category}`;
  if (summaryCache.has(key)) return summaryCache.get(key)!;
  const vals = listings
    .filter((l) => l.active && l.village === slug && l.category === category && (INCLUDE_HISSELI_IN_MEDIAN || l.tapu !== "hisseli"))
    .map(ppm2Of);
  const s = summarize(vals);
  summaryCache.set(key, s);
  return s;
}

function toView(l: Listing): ListingView {
  const ppm2 = ppm2Of(l);
  const chain = l.parcelKey ? byParcel.get(l.parcelKey)! : [l];
  const onMarketSince = chain.reduce((m, x) => (x.firstSeen < m ? x.firstSeen : m), l.firstSeen);
  const end = l.active ? TODAY : l.lastSeen;
  const s = villageSummary(l.village, l.category);
  const med = s && s.n >= MIN_SAMPLE ? s.median : null;
  const drop = [...l.events].reverse().find((e) => e.type === "fiyat_dustu");
  return {
    ...l,
    ppm2,
    onMarketSince,
    daysOnMarket: daysBetween(onMarketSince, end),
    relistCount: chain.length,
    priceDropped: !!drop,
    lastDropPct: drop && drop.oldPrice && drop.newPrice ? (drop.oldPrice - drop.newPrice) / drop.oldPrice : null,
    band: bandFor(ppm2, med),
    villageMedian: med,
    vsMedian: med ? ppm2 / med : null,
    villageName: villageBySlug.get(l.village)?.name ?? l.village,
    hasGeometry: !!(l.parcelKey && parcelByKey.has(l.parcelKey)),
  };
}

export const listingViews: ListingView[] = listings.map(toView);
export const activeListings = listingViews.filter((l) => l.active);

export function listingsForVillage(slug: string, category?: CategoryKey) {
  return activeListings.filter((l) => l.village === slug && (!category || l.category === category));
}

export function listingForParcel(key: string): ListingView | null {
  const arr = listingViews.filter((l) => l.parcelKey === key);
  return arr.find((l) => l.active) ?? arr.sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1))[0] ?? null;
}

export function listingsForParcel(key: string) {
  return listingViews.filter((l) => l.parcelKey === key).sort((a, b) => (a.firstSeen < b.firstSeen ? -1 : 1));
}

export function findListingBySourceId(sourceId: string) {
  return listingViews.find((l) => l.sourceId === sourceId) ?? null;
}

// ---------------------------------------------------------------------------
// Köy istatistikleri

export type VillageStats = {
  slug: string;
  name: string;
  category: CategoryKey;
  activeCount: number;
  summary: Summary | null;
  enough: boolean; // en az 3 ilan
  medianAgeDays: number | null; // aktif ilanların medyan yaşı
  avgDaysOnMarket: number | null; // ilandan kalkanlar için
  stockChangePct: number | null;
  newThisWeek: number;
  priceDrops: number;
  hisseliCount: number;
  history: VillageStatRow[];
};

const statsCache = new Map<string, VillageStats>();
export function villageStats(slug: string, category: CategoryKey = "tarla"): VillageStats {
  const key = `${slug}|${category}`;
  const hit = statsCache.get(key);
  if (hit) return hit;
  const act = listingViews.filter((l) => l.village === slug && l.category === category && l.active);
  const gone = listingViews.filter((l) => l.village === slug && l.category === category && !l.active && l.events.some((e) => e.type === "ilandan_kalkti"));
  const summary = villageSummary(slug, category);
  const ages = act.map((l) => l.daysOnMarket).sort((a, b) => a - b);
  const history = statHistory.filter((r) => r.village === slug && r.category === category).sort((a, b) => (a.period < b.period ? -1 : 1));
  const last = history[history.length - 1];
  const res: VillageStats = {
    slug,
    name: villageBySlug.get(slug)?.name ?? slug,
    category,
    activeCount: act.length,
    summary,
    enough: !!summary && summary.n >= MIN_SAMPLE,
    medianAgeDays: ages.length >= MIN_SAMPLE ? ages[Math.floor(ages.length / 2)] : null,
    avgDaysOnMarket: gone.length >= MIN_SAMPLE ? Math.round(gone.reduce((s, l) => s + daysBetween(l.firstSeen, l.lastSeen), 0) / gone.length) : last?.avgDaysOnMarket ?? null,
    stockChangePct: last?.stockChangePct ?? null,
    newThisWeek: act.filter((l) => daysBetween(l.firstSeen, TODAY) <= 7).length,
    priceDrops: act.filter((l) => l.priceDropped).length,
    hisseliCount: act.filter((l) => l.tapu === "hisseli").length,
    history,
  };
  statsCache.set(key, res);
  return res;
}

export function allVillageStats(category: CategoryKey = "tarla") {
  return villages.map((v) => villageStats(v.slug, category));
}

/** İlçe geneli (tüm köylerin aktif ilanları) */
export function districtSummary(category: CategoryKey = "tarla") {
  const vals = activeListings.filter((l) => l.category === category && l.tapu !== "hisseli").map((l) => l.ppm2);
  return summarize(vals);
}

// ---------------------------------------------------------------------------
// "Bu hafta" listeleri

export function weekly(limit = 6) {
  const act = activeListings.filter((l) => l.category === "tarla");
  const yeni = act.filter((l) => daysBetween(l.firstSeen, TODAY) <= 7).sort((a, b) => (a.firstSeen < b.firstSeen ? 1 : -1));
  const lastDrop = (l: ListingView) => [...l.events].reverse().find((e) => e.type === "fiyat_dustu")?.at ?? "";
  // Son 30 gündeki fiyat düşüşleri (en yeni önce); sayaç yalnızca bu haftayı sayar
  const dusen = act.filter((l) => l.priceDropped && daysBetween(lastDrop(l), TODAY) <= 30).sort((a, b) => (lastDrop(a) < lastDrop(b) ? 1 : -1));
  const dusenWeek = dusen.filter((l) => daysBetween(lastDrop(l), TODAY) <= 7);
  const uzun = act.slice().sort((a, b) => b.daysOnMarket - a.daysOnMarket);
  const ucuz = act.filter((l) => l.vsMedian != null && l.tapu !== "hisseli").sort((a, b) => a.vsMedian! - b.vsMedian!);
  return {
    yeniCount: yeni.length,
    dusenCount: dusenWeek.length,
    yeni: yeni.slice(0, limit),
    dusen: dusen.slice(0, limit),
    uzun: uzun.slice(0, limit),
    ucuz: ucuz.slice(0, limit),
  };
}

// ---------------------------------------------------------------------------
// Arama dizini (istemciye gönderilecek hafif veri)

export function searchIndex() {
  return villages.map((v) => ({ slug: v.slug, name: v.name, n: villageStats(v.slug).activeCount, tkgmId: v.tkgmId }));
}

export function parcelSearchIndex() {
  return listingViews
    .filter((l) => l.parcelKey && l.active)
    .map((l) => ({ key: l.parcelKey!, village: l.village, villageName: l.villageName, ada: l.ada!, parsel: l.parsel! }));
}

// ---------------------------------------------------------------------------
// Satış geçmişi: ilandan kalkan ilanlar (satılmış olabilir) ve son fiyat değişimleri

export function removedListings(slug: string, category: CategoryKey = "tarla") {
  return listingViews
    .filter((l) => l.village === slug && l.category === category && !l.active)
    // aynı parsel yeniden ilana çıktıysa "kalktı" sayma
    .filter((l) => !(l.parcelKey && listingViews.some((x) => x.parcelKey === l.parcelKey && x.active)))
    .sort((a, b) => (a.lastSeen < b.lastSeen ? 1 : -1));
}

export function relistedInVillage(slug: string, category: CategoryKey = "tarla") {
  return activeListings.filter((l) => l.village === slug && l.category === category && l.relistCount > 1);
}

export function recentPriceChanges(slug: string, category: CategoryKey = "tarla") {
  return activeListings
    .filter((l) => l.village === slug && l.category === category)
    .flatMap((l) => l.events.filter((e) => e.type === "fiyat_dustu" || e.type === "fiyat_artti").map((e) => ({ l, e })))
    .sort((a, b) => (a.e.at < b.e.at ? 1 : -1));
}
