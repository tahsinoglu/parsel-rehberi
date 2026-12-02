"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { MapView, type BoundaryProps, type VillagePoint } from "@/components/map/MapView";
import type { MapConfig } from "@/lib/config";
import type { NeighborProps, ParcelProps } from "@/lib/geojson";
import { Icon } from "@/components/Icon";
import { BandBadge, DropBadge, HisseliBadge } from "@/components/Badges";
import { PriceGauge } from "@/components/PriceGauge";
import { ParcelShape } from "@/components/ParcelShape";
import { durationPlain, durationTr, m2, num, ppm2, tl, tlShort, dateTr } from "@/lib/format";
import { normalizeVillage } from "@/lib/text";
import { ExpertsTeaser } from "@/components/Experts";
import { FollowButton } from "@/components/contrib";
import type { Band } from "@/lib/stats";

export type LiteListing = {
  id: string; key: string | null; village: string; villageName: string; category: string; ppm2: number; price: number; area: number;
  band: Band | null; vs: number | null; tapu: "mustakil" | "hisseli" | null; dropped: boolean; dropPct: number | null; days: number;
  relist: number; ada: string | null; parsel: string | null; firstSeen: string; since: string; median: number | null; url: string; ornek: boolean;
  features: string[]; labels: string[]; kimden: "emlakci" | "sahibi" | null;
};
export type LiteVillage = {
  slug: string; name: string; lat: number; lon: number; tkgmId: number | null;
  stats: Record<string, { n: number; median: number | null; p25: number | null; p75: number | null; enough: boolean; ageDays: number | null; newWeek: number; drops: number }>;
};

type Props = {
  config: MapConfig;
  villages: LiteVillage[];
  listings: LiteListing[];
  parcels: FeatureCollection<Polygon, ParcelProps>;
  neighbors: FeatureCollection<Polygon, NeighborProps>;
  districtMedian: number;
  bbox: [number, number, number, number];
  categories: { key: string; label: string }[];
  approxVillages: boolean;
  boundaries: Record<string, { type: "Polygon" | "MultiPolygon"; coordinates: unknown }>;
};

type Sort = "yeni" | "avantaj" | "dusen" | "ucuz" | "uzun" | "buyuk";
const SORTS: [Sort, string][] = [["yeni", "En yeni"], ["avantaj", "Fiyat avantajı"], ["dusen", "Fiyatı düşenler önce"], ["ucuz", "En ucuz m²"], ["uzun", "En uzun satışta"], ["buyuk", "En büyük alan"]];
type Filters = {
  minPrice: string; maxPrice: string; minArea: string; maxArea: string; tapu: "" | "mustakil" | "hisseli"; old90: boolean; dropped: boolean;
  takas: boolean; recent: "" | "7" | "30"; features: string[];
};
const NO_FILTERS: Filters = { minPrice: "", maxPrice: "", minArea: "", maxArea: "", tapu: "", old90: false, dropped: false, takas: false, recent: "", features: [] };
const trTitle = (s: string) => s.toLocaleLowerCase("tr-TR").replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"));

function bandColor(r: number | null) {
  if (r == null) return "#9aa6a0";
  return r < 0.85 ? "#3fbf6b" : r > 1.25 ? "#e5484d" : "#f0a030";
}

export function HaritaApp(p: Props) {
  const sp = useSearchParams();
  const [koy, setKoy] = useState<string | null>(sp.get("koy"));
  const [cat, setCat] = useState(sp.get("k") ?? "tarla");
  const [sel, setSel] = useState<{ kind: "parcel" | "neighbor" | "listing"; key: string } | null>(null);
  const [base, setBase] = useState<"uydu" | "sade">("uydu");
  const [showNb, setShowNb] = useState(true);
  const [sort, setSort] = useState<Sort>("yeni");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheet, setSheet] = useState<"half" | "full">("half");
  const [q, setQ] = useState("");
  const [isDesktop, setIsDesktop] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setIsDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // URL → seçim (ilk açılış): ?koy=nasuhlar&p=111-2 | ?ilan=ej-123 | ?ara=111/2
  useEffect(() => {
    const pp = sp.get("p");
    const ilan = sp.get("ilan");
    const ara = sp.get("ara");
    if (koy && pp) {
      const [ada, parsel] = pp.split("-");
      const l = p.listings.find((x) => x.village === koy && x.ada === ada && x.parsel === parsel && x.key);
      if (l) setSel({ kind: "parcel", key: l.key! });
      else {
        const n = p.neighbors.features.find((f) => f.properties.village === koy && f.properties.ada === ada && f.properties.parsel === parsel);
        if (n) setSel({ kind: "neighbor", key: n.properties.key });
      }
    } else if (ilan) {
      const l = p.listings.find((x) => x.id === ilan);
      if (l) { setKoy(l.village); setSel(l.key ? { kind: "parcel", key: l.key } : { kind: "listing", key: l.id }); }
    } else if (ara) {
      const m = ara.match(/(\d+)\D+(\d+)/);
      if (m) {
        const l = p.listings.find((x) => x.ada === m[1] && x.parsel === m[2] && x.key);
        if (l) { setKoy(l.village); setSel({ kind: "parcel", key: l.key! }); }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const byKey = useMemo(() => new Map(p.listings.filter((l) => l.key).map((l) => [l.key!, l])), [p.listings]);
  const selListing = sel?.kind === "parcel" ? byKey.get(sel.key) ?? null : sel?.kind === "listing" ? p.listings.find((l) => l.id === sel.key) ?? null : null;
  const selNeighbor = sel?.kind === "neighbor" ? p.neighbors.features.find((f) => f.properties.key === sel.key)?.properties ?? null : null;
  const village = p.villages.find((v) => v.slug === (koy ?? selListing?.village ?? selNeighbor?.village));

  // Seçim → URL (paylaşılabilir)
  useEffect(() => {
    const u = new URLSearchParams();
    const v = koy ?? selListing?.village ?? selNeighbor?.village;
    if (v) u.set("koy", v);
    if (cat !== "tarla") u.set("k", cat);
    if (selListing?.ada && selListing.key) u.set("p", `${selListing.ada}-${selListing.parsel}`);
    else if (selNeighbor) u.set("p", `${selNeighbor.ada}-${selNeighbor.parsel}`);
    else if (selListing) u.set("ilan", selListing.id);
    const qs = u.toString();
    window.history.replaceState(null, "", qs ? `/harita?${qs}` : "/harita");
  }, [koy, cat, selListing, selNeighbor]);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [koy, sel]);

  const passes = useCallback(
    (l: LiteListing) => {
      const f = filters;
      if (l.category !== cat) return false;
      if (f.minPrice && l.price < +f.minPrice * 1000) return false;
      if (f.maxPrice && l.price > +f.maxPrice * 1000) return false;
      if (f.minArea && l.area < +f.minArea) return false;
      if (f.maxArea && l.area > +f.maxArea) return false;
      if (f.tapu && l.tapu !== f.tapu) return false;
      if (f.old90 && l.days < 90) return false;
      if (f.dropped && !l.dropped) return false;
      if (f.takas && !l.labels.includes("TAKASLI")) return false;
      if (f.recent && l.days > Number(f.recent)) return false;
      if (f.features.length && !f.features.every((x) => l.features.includes(x))) return false;
      return true;
    },
    [filters, cat],
  );
  const filtered = useMemo(() => p.listings.filter(passes), [p.listings, passes]);
  const filteredKeys = useMemo(() => new Set(filtered.map((l) => l.key)), [filtered]);
  const mapParcels = useMemo(
    () => ({ ...p.parcels, features: p.parcels.features.filter((f) => filteredKeys.has(f.properties.key)) }),
    [p.parcels, filteredKeys],
  );
  const activeFilterCount = Object.entries(filters).filter(([, v]) => v !== "" && v !== false && !(Array.isArray(v) && !v.length)).length;
  const allFeatures = useMemo(() => [...new Set(p.listings.flatMap((l) => l.features))].sort((a, b) => a.localeCompare(b, "tr")), [p.listings]);
  const [kimden, setKimden] = useState<"" | "sahibi" | "emlakci">("");

  const villagePoints: VillagePoint[] = useMemo(
    () =>
      p.villages.map((v) => {
        const s = v.stats[cat];
        const r = s?.enough && s.median ? s.median / p.districtMedian : null;
        return { slug: v.slug, name: v.name, lat: v.lat, lon: v.lon, color: bandColor(r), title: s?.enough && s.median ? `${num(s.median)} TL/m²` : undefined };
      }),
    [p.villages, cat, p.districtMedian],
  );

  const boundaryFC = useMemo<FeatureCollection<Polygon | MultiPolygon, BoundaryProps>>(
    () => ({
      type: "FeatureCollection",
      features: villagePoints
        .filter((v) => p.boundaries[v.slug])
        .map((v) => ({ type: "Feature", geometry: p.boundaries[v.slug] as Polygon, properties: { slug: v.slug, name: v.name, color: v.color } })),
    }),
    [villagePoints, p.boundaries],
  );

  const geomKeys = useMemo(() => new Set([...p.parcels.features, ...p.neighbors.features].map((f) => f.properties.key)), [p.parcels, p.neighbors]);
  const hasGeom = (k: string) => geomKeys.has(k);

  const villageListings = useMemo(() => {
    const arr = filtered.filter((l) => l.village === village?.slug && (!kimden || l.kimden === kimden));
    if (sort === "yeni") arr.sort((a, b) => (a.firstSeen < b.firstSeen ? 1 : -1));
    if (sort === "avantaj") arr.sort((a, b) => (a.vs ?? 9) - (b.vs ?? 9));
    if (sort === "dusen") arr.sort((a, b) => Number(b.dropped) - Number(a.dropped) || (b.dropPct ?? 0) - (a.dropPct ?? 0));
    if (sort === "ucuz") arr.sort((a, b) => a.ppm2 - b.ppm2);
    if (sort === "uzun") arr.sort((a, b) => b.days - a.days);
    if (sort === "buyuk") arr.sort((a, b) => b.area - a.area);
    return arr;
  }, [filtered, village, sort, kimden]);

  function chooseVillage(slug: string | null) {
    setKoy(slug);
    setSel(null);
    setQ("");
    if (!isDesktop) setSheet("half");
  }
  function chooseParcel(key: string) {
    const l = byKey.get(key);
    if (l) setKoy(l.village);
    setSel({ kind: "parcel", key });
  }

  const vs = village?.stats[cat];
  const matches = q ? p.villages.filter((v) => normalizeVillage(v.name).includes(normalizeVillage(q))).slice(0, 8) : [];
  const mapPadding = isDesktop ? { top: 70, bottom: 50, left: 50, right: 70 } : { top: 40, bottom: 30, left: 30, right: 30 };

  const panelKey = sel ? `sel-${sel.key}` : village ? `koy-${village.slug}` : "ilce";

  return (
    <div className="relative flex flex-col lg:flex-row h-[calc(100dvh-var(--header-h))] overflow-hidden">
      {/* PANEL */}
      <aside
        className={`order-2 lg:order-1 lg:w-[380px] lg:shrink-0 lg:h-full lg:border-r border-line bg-[var(--bg)] flex flex-col z-10
          max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:rounded-t-[24px] max-lg:shadow-[0_-12px_40px_-12px_rgb(0_0_0_/_0.35)]
          max-lg:transition-[height] max-lg:duration-500 max-lg:ease-[var(--spring)] ${sheet === "full" ? "max-lg:h-[88%]" : "max-lg:h-[42%]"}`}
        aria-label="Harita paneli"
      >
        <button
          type="button"
          className="lg:hidden flex flex-col items-center justify-center pt-2.5 pb-1 w-full"
          onClick={() => setSheet((s) => (s === "half" ? "full" : "half"))}
          aria-label={sheet === "half" ? "Paneli büyüt" : "Paneli küçült"}
          aria-expanded={sheet === "full"}
        >
          <span className="w-11 h-1.5 rounded-full bg-[var(--line-2)]" />
        </button>

        {/* Üst: köy arama + kategori */}
        <div className="px-4 pt-2 lg:pt-4 pb-3 border-b border-line space-y-3">
          <div className="relative">
            <Icon name="search" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={village ? `${village.name} · başka köy ara` : "Köy ara (ör. Nasuhlar)"}
              className="input !pl-10 !min-h-[46px]"
              aria-label="Köy ara"
            />
            {matches.length > 0 && (
              <ul className="absolute z-30 left-0 right-0 mt-1.5 card p-1 list-none m-0 shadow-[var(--sh-float)] anim-pop origin-top">
                {matches.map((v) => (
                  <li key={v.slug}>
                    <button type="button" onClick={() => chooseVillage(v.slug)} className="w-full text-left px-3 py-2.5 rounded-[10px] hover:bg-soft font-semibold flex justify-between min-h-[44px] items-center">
                      {v.name} <span className="tiny muted">{v.stats[cat]?.n ?? 0} ilan</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="seg flex-1" role="group" aria-label="Kategori">
              {p.categories.map((c) => (
                <button key={c.key} type="button" aria-pressed={cat === c.key} onClick={() => { setCat(c.key); setSel(null); }} className="flex-1 justify-center">
                  {c.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className={`btn btn-sm ${activeFilterCount ? "btn-ink" : "btn-line"} !px-3 relative`}>
              <Icon name="filter" /> <span className="sr-only">Filtreler</span>
              {activeFilterCount > 0 && <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-accent text-[#1d1206] text-[11px] font-extrabold grid place-items-center">{activeFilterCount}</span>}
            </button>
          </div>
          <div className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--spring)] ${filtersOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden" inert={!filtersOpen}>
              <FilterForm value={filters} onChange={setFilters} features={allFeatures} />
            </div>
          </div>
        </div>

        {/* Gövde */}
        <div ref={panelRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div key={panelKey} className="anim-panel p-4 pb-10">
            {selListing ? (
              <ParcelPanel l={selListing} coords={selListing.key ? p.parcels.features.find((f) => f.properties.key === selListing.key)?.geometry.coordinates : undefined} village={village} parcelGeometry={p.config.parcelGeometry} onBack={() => setSel(null)} />
            ) : selNeighbor ? (
              <NeighborPanel n={selNeighbor} villageName={village?.name ?? ""} onBack={() => setSel(null)} />
            ) : village ? (
              <>
                <button type="button" onClick={() => chooseVillage(null)} className="link-arrow tiny muted mb-3 min-h-[36px]">
                  <Icon name="arrowLeft" size={15} /> Tüm köyler
                </button>
                <div className="flex items-start justify-between gap-3">
                  <h1 className="text-[28px] font-extrabold tracking-tight">{village.name}</h1>
                  <div className="flex gap-1.5 shrink-0">
                    <FollowButton id={`koy:${village.slug}`} label={village.name} />
                    <Link href={`/kocaeli/kandira/${village.slug}`} transitionTypes={["nav-forward"]} className="btn btn-line btn-sm">Köy sayfası</Link>
                  </div>
                </div>
                <p className="tiny muted font-semibold mt-1">Kandıra · {p.categories.find((c) => c.key === cat)?.label} ilanları</p>
                {vs?.enough ? (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <Tile label="Aktif ilan" value={String(vs.n)} />
                    <Tile label="Medyan" value={`${num(vs.median)}`} unit="TL/m²" />
                    <Tile label="Aralık (p25–p75)" value={`${num(vs.p25)}–${num(vs.p75)}`} small />
                    <Tile label="Medyan ilan yaşı" value={vs.ageDays != null ? durationPlain(vs.ageDays) : "—"} small />
                  </div>
                ) : (
                  <div className="mt-4 panel-soft p-4">
                    <div className="font-bold">Yeterli veri yok</div>
                    <p className="small muted m-0 mt-1">Bu köyde {vs?.n ?? 0} aktif ilan var; özet için en az 3 ilan gerekiyor.</p>
                    <Link href={`/alarm?koy=${village.slug}`} className="btn btn-ink btn-sm mt-3">Yeni ilan çıkınca haber ver</Link>
                  </div>
                )}
                <ExpertsTeaser village={village.slug} villageName={village.name} />
                <div className="mt-6 seg w-full" role="group" aria-label="Kimden">
                  {([["", "Tümü"], ["sahibi", "Sahibinden"], ["emlakci", "Emlakçıdan"]] as const).map(([k, t]) => {
                    const n = filtered.filter((l) => l.village === village.slug && (!k || l.kimden === k)).length;
                    return (
                      <button key={k} type="button" aria-pressed={kimden === k} onClick={() => setKimden(k)} className="flex-1 justify-center">
                        {t} <span className="tiny opacity-70 tabular">{n}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="font-bold">{villageListings.length} ilan{activeFilterCount ? " (filtreli)" : ""}</div>
                  <label className="sr-only" htmlFor="sirala">Sırala</label>
                  <select id="sirala" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="select !w-auto !min-h-[40px] !text-[14px] !font-bold">
                    {SORTS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                  </select>
                </div>
                <ul className="list-none m-0 p-0 mt-3 space-y-2">
                  {villageListings.map((l, i) => (
                    <li key={l.id} className="anim-up" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
                      <ListingRow l={l} onClick={() => setSel(l.key ? { kind: "parcel", key: l.key } : { kind: "listing", key: l.id })} />
                    </li>
                  ))}
                </ul>
                {!villageListings.length && (
                  <div className="panel-soft p-5 mt-3 text-center">
                    <p className="m-0 font-bold">{activeFilterCount ? "Bu filtrelere uyan ilan yok." : "Bu köyde henüz ilan yok."}</p>
                    <Link href={`/alarm?koy=${village.slug}`} className="btn btn-ink btn-sm mt-3">Haber verelim mi?</Link>
                  </div>
                )}
              </>
            ) : (
              <DistrictPanel villages={p.villages} cat={cat} districtMedian={p.districtMedian} onPick={chooseVillage} total={filtered.length} approx={p.approxVillages} />
            )}
          </div>
        </div>
      </aside>

      {/* HARİTA */}
      <div className="order-1 lg:order-2 relative flex-1 max-lg:h-[58%] min-h-0">
        <MapView
          config={p.config}
          base={base}
          villages={villagePoints}
          boundaries={boundaryFC}
          parcels={p.config.parcelGeometry ? mapParcels : undefined}
          neighbors={p.config.parcelGeometry ? p.neighbors : undefined}
          showNeighbors={showNb}
          selectedKey={p.config.parcelGeometry && sel && sel.kind !== "listing" && hasGeom(sel.key) ? sel.key : null}
          selectedVillage={village?.slug ?? null}
          bounds={p.bbox}
          onSelectParcel={chooseParcel}
          onSelectNeighbor={(key) => setSel({ kind: "neighbor", key })}
          onSelectVillage={chooseVillage}
          padding={mapPadding}
        />
        {/* Katman düğmeleri */}
        <div className="absolute left-3 top-3 flex flex-col gap-2 items-start">
          <div className="seg !bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-md shadow-[var(--sh-soft)]" role="group" aria-label="Altlık">
            <button type="button" aria-pressed={base === "uydu"} onClick={() => setBase("uydu")}>Uydu</button>
            <button type="button" aria-pressed={base === "sade"} onClick={() => setBase("sade")}>Sade</button>
          </div>
          {p.config.parcelGeometry && p.neighbors.features.length > 0 && (
            <button type="button" aria-pressed={showNb} onClick={() => setShowNb((s) => !s)} className="btn btn-sm !min-h-[40px] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-md border border-line shadow-[var(--sh-soft)] text-ink">
              <span className={`w-4 h-4 rounded-[5px] border-2 grid place-items-center transition-colors ${showNb ? "bg-ink border-ink text-[var(--bg)]" : "border-[var(--line-2)]"}`}>{showNb && <Icon name="check" size={11} strokeWidth={3} />}</span>
              Komşu parseller
            </button>
          )}
        </div>
        {/* Lejant */}
        <div className="absolute left-3 bottom-8 max-lg:hidden card px-3 py-2 flex gap-3 tiny font-bold shadow-[var(--sh-soft)]">
          <span className="inline-flex items-center gap-1.5"><span className="swatch" style={{ background: "#3fbf6b" }} />Ucuz</span>
          <span className="inline-flex items-center gap-1.5"><span className="swatch" style={{ background: "#f0a030" }} />Ortalama</span>
          <span className="inline-flex items-center gap-1.5"><span className="swatch" style={{ background: "#e5484d" }} />Pahalı</span>
          <span className="inline-flex items-center gap-1.5 muted">köy medyanına göre</span>
        </div>
        {!p.config.parcelGeometry && (
          <div className="absolute right-3 bottom-8 left-3 lg:left-auto lg:max-w-[340px] card p-3 tiny shadow-[var(--sh-soft)]">
            Parsel çizgileri şimdilik gösterilmiyor; köy noktaları ve “Parseli TKGM’de gör” bağlantısı kullanılıyor.
          </div>
        )}
      </div>
    </div>
  );

  function Tile({ label, value, unit, small }: { label: string; value: string; unit?: string; small?: boolean }) {
    return (
      <div className="panel-soft !rounded-[14px] p-3">
        <div className="tiny muted font-bold">{label}</div>
        <div className={`${small ? "text-[17px]" : "text-[24px]"} font-extrabold tracking-tight tabular nowrap mt-0.5`}>
          {value} {unit && <span className="text-[12px] text-muted font-bold">{unit}</span>}
        </div>
      </div>
    );
  }

}

function ListingRow({ l, onClick }: { l: LiteListing; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left card !rounded-[16px] p-3.5 flex items-center gap-3 transition-[transform,box-shadow,border-color] duration-300 ease-[var(--spring)] hover:-translate-y-0.5 hover:shadow-[var(--sh-soft)] hover:border-[var(--line-2)]">
      <span className="w-1.5 self-stretch rounded-full shrink-0" style={{ background: l.band === "ucuz" ? "var(--g)" : l.band === "pahali" ? "var(--r)" : l.band ? "var(--o)" : "var(--line-2)" }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[18px] font-extrabold tracking-tight tabular nowrap">{ppm2(l.ppm2)}</span>
          <span className="small font-bold tabular nowrap">{tlShort(l.price)}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5 mt-1.5">
          <span className="tiny muted font-semibold tabular">{m2(l.area)}</span>
          <span className="tiny muted">·</span>
          <span className="tiny muted font-semibold">{durationPlain(l.days)}</span>
          {l.band && <span className={`badge badge-${l.band} !text-[11px]`}>{l.band === "ucuz" ? "Ucuz" : l.band === "pahali" ? "Pahalı" : "Ortalama"}</span>}
          {l.tapu === "hisseli" && <span className="badge badge-line !text-[11px]">Hisseli</span>}
          {l.dropped && <span className="badge badge-ucuz !text-[11px]">Fiyat düştü</span>}
          {l.days <= 7 && <span className="badge badge-ink !text-[11px]">Yeni</span>}
          {l.kimden === "sahibi" && <span className="badge badge-soft !text-[11px]">Sahibinden</span>}
          {l.labels.includes("TAKASLI") && <span className="badge badge-soft !text-[11px]">Takaslı</span>}
          {!l.key && <span className="badge badge-soft !text-[11px]">{l.ornek ? "Örnek ilan" : "Konumu belirsiz"}</span>}
        </span>
      </span>
    </button>
  );
}

function ParcelPanel({ l, coords, village, parcelGeometry, onBack }: { l: LiteListing; coords?: number[][][]; village?: LiteVillage; parcelGeometry: boolean; onBack: () => void }) {
  const tkgm = village?.tkgmId && l.ada ? `https://parselsorgu.tkgm.gov.tr/#ara/idari/${village.tkgmId}/${l.ada}/${l.parsel}/1` : "https://parselsorgu.tkgm.gov.tr/";
  return (
    <div>
      <button type="button" onClick={onBack} className="link-arrow tiny muted mb-3 min-h-[36px]">
        <Icon name="arrowLeft" size={15} /> {l.villageName} ilanları
      </button>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">{l.villageName}</div>
          <h2 className="text-[24px] font-extrabold tracking-tight mt-1">{l.ada ? `${l.ada} ada / ${l.parsel} parsel` : l.ornek ? "Örnek ilan" : "Konumu belirsiz ilan"}</h2>
        </div>
        {coords && <div className="rounded-[14px] bg-soft p-1 shrink-0 anim-pop"><ParcelShape coords={coords} size={60} dashed={l.tapu === "hisseli"} /></div>}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="big-num">{ppm2(l.ppm2)}</div>
          <div className="small font-semibold muted mt-1 tabular">{tl(l.price)} · {m2(l.area)}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <BandBadge band={l.band} vs={l.vs} />
        {l.tapu === "hisseli" && <HisseliBadge />}
        {l.dropped && <DropBadge pct={l.dropPct} />}
        {l.ornek && <span className="badge badge-sample">Örnek</span>}
      </div>
      {l.median && (
        <div className="mt-8">
          <PriceGauge value={l.ppm2} median={l.median} />
        </div>
      )}
      <div className="mt-6 rounded-[16px] bg-[var(--accent-soft)] p-4 anim-pop" style={{ animationDelay: ".1s" }}>
        <div className="flex items-center gap-2 font-extrabold text-[17px]">
          <Icon name="clock" /> {durationTr(l.days).replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"))} satışta{l.relist > 1 ? `, ${l.relist} kez ilana çıktı` : ""}
        </div>
        <div className="small muted mt-1">İlk görülme: {dateTr(l.since)}</div>
      </div>
      {l.tapu === "hisseli" && <p className="small muted mt-4"><b className="text-ink">Hisseli tapu:</b> tarlanın tamamı değil, bir payı satılıyor. m² fiyatı ilandaki m² üzerinden hesaplandı.</p>}
      <div className="mt-6 grid gap-2">
        {l.key && <Link href={`/parsel/${l.key}`} transitionTypes={["nav-forward"]} className="btn btn-ink">Parsel sayfasını aç <Icon name="arrow" /></Link>}
        <div className="grid grid-cols-2 gap-2">
          <a href={l.url} target="_blank" rel="noopener nofollow" className="btn btn-line btn-sm">İlanı aç <Icon name="external" size={15} /></a>
          <a href={tkgm} target="_blank" rel="noopener nofollow" className="btn btn-line btn-sm">TKGM’de gör <Icon name="external" size={15} /></a>
        </div>
        {!parcelGeometry && <p className="tiny muted m-0">Parsel çizgisi şu an gösterilmiyor; sınırı TKGM Parsel Sorgu’da görebilirsiniz.</p>}
      </div>
    </div>
  );
}

function NeighborPanel({ n, villageName, onBack }: { n: NeighborProps; villageName: string; onBack: () => void }) {
  return (
    <div>
      <button type="button" onClick={onBack} className="link-arrow tiny muted mb-3 min-h-[36px]"><Icon name="arrowLeft" size={15} /> Geri</button>
      <div className="eyebrow">{villageName} · komşu parsel</div>
      <h2 className="text-[24px] font-extrabold tracking-tight mt-1">{n.ada} ada / {n.parsel} parsel</h2>
      <div className="grid grid-cols-2 gap-2 mt-4">
        <div className="panel-soft !rounded-[14px] p-3"><div className="tiny muted font-bold">Nitelik</div><div className="font-extrabold mt-0.5">{n.nitelik}</div></div>
        <div className="panel-soft !rounded-[14px] p-3"><div className="tiny muted font-bold">Tapu alanı</div><div className="font-extrabold mt-0.5 tabular">{m2(n.area)}</div></div>
      </div>
      <div className="mt-4 panel-soft p-4">
        <div className="font-bold">İlan geçmişi: kayıt yok</div>
        <p className="small muted m-0 mt-1">Bu parsel taramalarımızda hiç satılık görünmedi.</p>
      </div>
      <Link href={`/katki?koy=${n.village}&p=${n.ada}-${n.parsel}`} className="btn btn-accent w-full mt-4"><Icon name="pen" /> Bu parsel hakkında bilgin var mı?</Link>
    </div>
  );
}

function DistrictPanel({ villages, cat, districtMedian, onPick, total, approx }: { villages: LiteVillage[]; cat: string; districtMedian: number; onPick: (s: string) => void; total: number; approx: boolean }) {
  const list = [...villages].sort((a, b) => (b.stats[cat]?.n ?? 0) - (a.stats[cat]?.n ?? 0));
  return (
    <div>
      <div className="eyebrow">Kocaeli · Kandıra</div>
      <h1 className="text-[28px] font-extrabold tracking-tight mt-1">Bir köy seçin</h1>
      <p className="small muted mt-1">
        {total} ilan · ilçe medyanı <b className="text-ink tabular">{num(districtMedian)} TL/m²</b>. Haritadaki noktaya ya da listeden bir köye dokunun.
      </p>
      {approx && <p className="tiny mt-2 badge badge-sample !whitespace-normal !leading-snug">Köy konumları şimdilik yaklaşık; ilk taramada TKGM’den güncellenecek.</p>}
      <ul className="list-none m-0 p-0 mt-4 divide-y divide-[var(--line)]">
        {list.map((v) => {
          const s = v.stats[cat];
          const r = s?.enough && s.median ? s.median / districtMedian : null;
          return (
            <li key={v.slug}>
              <button type="button" onClick={() => onPick(v.slug)} className="w-full flex items-center gap-3 py-3 min-h-[52px] text-left group">
                <span className="w-3 h-3 rounded-full shrink-0 transition-transform duration-300 group-hover:scale-125" style={{ background: bandColor(r) }} />
                <span className="font-bold flex-1 group-hover:text-accent-ink transition-colors">{v.name}</span>
                <span className="small muted tabular">{s?.n ?? 0} ilan</span>
                <span className="small font-extrabold tabular w-[92px] text-right nowrap">{s?.enough ? `${num(s.median)} TL` : "—"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FilterForm({ value, onChange, features }: { value: Filters; onChange: (f: Filters) => void; features: string[] }) {
  const set = (k: keyof Filters, v: string | boolean | string[]) => onChange({ ...value, [k]: v });
  return (
    <div className="pt-1 pb-1 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="field"><span className="tiny font-bold muted">En az bütçe (bin TL)</span><input inputMode="numeric" className="input !min-h-[42px]" value={value.minPrice} onChange={(e) => set("minPrice", e.target.value.replace(/\D/g, ""))} placeholder="ör. 500" /></label>
        <label className="field"><span className="tiny font-bold muted">En çok bütçe (bin TL)</span><input inputMode="numeric" className="input !min-h-[42px]" value={value.maxPrice} onChange={(e) => set("maxPrice", e.target.value.replace(/\D/g, ""))} placeholder="ör. 2000" /></label>
        <label className="field"><span className="tiny font-bold muted">En az m²</span><input inputMode="numeric" className="input !min-h-[42px]" value={value.minArea} onChange={(e) => set("minArea", e.target.value.replace(/\D/g, ""))} placeholder="ör. 500" /></label>
        <label className="field"><span className="tiny font-bold muted">En çok m²</span><input inputMode="numeric" className="input !min-h-[42px]" value={value.maxArea} onChange={(e) => set("maxArea", e.target.value.replace(/\D/g, ""))} placeholder="ör. 5000" /></label>
      </div>
      <div className="seg w-full" role="group" aria-label="Tapu tipi">
        {([["", "Tüm tapular"], ["mustakil", "Müstakil"], ["hisseli", "Hisseli"]] as const).map(([k, t]) => (
          <button key={k} type="button" aria-pressed={value.tapu === k} onClick={() => set("tapu", k)} className="flex-1 justify-center">{t}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="check !text-ink font-semibold"><input type="checkbox" checked={value.old90} onChange={(e) => set("old90", e.target.checked)} /> 90+ gündür satışta</label>
        <label className="check !text-ink font-semibold"><input type="checkbox" checked={value.dropped} onChange={(e) => set("dropped", e.target.checked)} /> Fiyatı düşenler</label>
        <label className="check !text-ink font-semibold"><input type="checkbox" checked={value.takas} onChange={(e) => set("takas", e.target.checked)} /> Takaslı</label>
      </div>
      <div>
        <div className="tiny font-bold muted mb-1.5">İlana çıkış</div>
        <div className="seg w-full" role="group" aria-label="İlan tarihi">
          {([["", "Hepsi"], ["7", "Son 7 gün"], ["30", "Son 30 gün"]] as const).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={value.recent === k} onClick={() => set("recent", k)} className="flex-1 justify-center">{t}</button>
          ))}
        </div>
      </div>
      {features.length > 0 && (
        <div>
          <div className="tiny font-bold muted mb-1.5">Altyapı (ilana göre)</div>
          <div className="flex flex-wrap gap-1.5">
            {features.map((x) => {
              const on = value.features.includes(x);
              return (
                <button key={x} type="button" aria-pressed={on} onClick={() => set("features", on ? value.features.filter((y) => y !== x) : [...value.features, x])} className={`badge !text-[13px] !py-1.5 !px-2.5 transition-colors ${on ? "!bg-ink !text-[var(--bg)]" : "badge-soft"}`}>
                  {on && <Icon name="check" size={12} strokeWidth={3} />} {trTitle(x)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <button type="button" onClick={() => onChange(NO_FILTERS)} className="tiny font-bold link">Filtreleri temizle</button>
    </div>
  );
}
