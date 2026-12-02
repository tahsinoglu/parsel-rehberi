import type { FeatureCollection, Polygon } from "geojson";
import { getParcel, listingViews, parcels, type ListingView } from "./data";
import { num } from "./format";
import { BAND_LABEL } from "./stats";

export type ParcelProps = {
  key: string; id: string; village: string; ppm2: number; band: string; bandLabel: string; hisseli: boolean; label: string;
  ada: string; parsel: string; area: number; price: number; days: number; dropped: boolean;
};
export type NeighborProps = { key: string; ada: string; parsel: string; nitelik: string; area: number; village: string };

const MAX_VERTICES = 80; // "Devlet Ormanı" gibi çok büyük poligonlar haritada gösterilmez

export function listingParcelsFC(items: ListingView[]): FeatureCollection<Polygon, ParcelProps> {
  const features = [];
  for (const l of items) {
    if (!l.parcelKey) continue;
    const p = getParcel(l.parcelKey);
    if (!p || p.vertexCount > MAX_VERTICES) continue;
    features.push({
      type: "Feature" as const,
      id: features.length,
      geometry: { type: "Polygon" as const, coordinates: p.coordinates },
      properties: {
        key: p.key, id: l.id, village: l.village, ppm2: Math.round(l.ppm2), band: l.band ?? "yok", bandLabel: l.band ? BAND_LABEL[l.band] : "Kıyas yok",
        hisseli: l.tapu === "hisseli", label: `${num(l.ppm2)} TL/m²`, ada: p.ada, parsel: p.parsel, area: Math.round(l.areaM2), price: l.priceTry,
        days: l.daysOnMarket, dropped: l.priceDropped,
      },
    });
  }
  return { type: "FeatureCollection", features };
}

export function neighborsFC(keys: string[]): FeatureCollection<Polygon, NeighborProps> {
  const listed = new Set(listingViews.filter((l) => l.active && l.parcelKey).map((l) => l.parcelKey));
  const seen = new Set<string>();
  const features = [];
  for (const k of keys) {
    const p = getParcel(k);
    for (const nk of p?.neighbors ?? []) {
      if (seen.has(nk) || listed.has(nk)) continue;
      seen.add(nk);
      const n = getParcel(nk);
      if (!n || n.vertexCount > MAX_VERTICES) continue;
      features.push({
        type: "Feature" as const,
        id: features.length,
        geometry: { type: "Polygon" as const, coordinates: n.coordinates },
        properties: { key: n.key, ada: n.ada, parsel: n.parsel, nitelik: n.nitelik ?? "—", area: Math.round(n.areaM2), village: n.village },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export function allNeighborKeysCount() {
  return parcels.length;
}
