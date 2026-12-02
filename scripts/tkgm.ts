/**
 * TKGM eşleştirme (şartname 3.3).
 *
 * UYARI: TKGM kullanım koşulları servislere izinsiz doğrudan/dolaylı erişimi (md.2) ve ticari kullanımı (md.3) yasaklar.
 * Proje sahibi prototip için kullanmaya karar verdi. Herkese açık yayından önce TKGM'den yazılı izin alınmalı ya da
 * izinli bir sağlayıcıya geçilmeli (NEXT_PUBLIC_PARCEL_GEOMETRY=false iken sitede çizgi gösterilmez).
 *
 * - Önbellek: data/parcels.json. Aynı (mahalleId, ada, parsel) 180 gün yeniden sorgulanmaz.
 * - Bulunamayanlar data/cache/tkgm-yok.json'da 30 gün tutulur.
 * - İstekler arası 250–300 ms; tek çalıştırmada en fazla `budget` istek (varsayılan 300). Kalan bir sonraki çalıştırmaya.
 */
import { jitter, readJson, writeJson } from "./lib/files";
import { getText } from "./lib/http";
import { edgeProbePoints, ringArea } from "./lib/geo";
import type { Parcel } from "../src/lib/types";

const BASE = "https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api/";
const CACHE_DAYS = 180;
const MISS_DAYS = 30;

export class Budget {
  used = 0;
  constructor(public max: number) {}
  get left() { return this.max - this.used; }
  take() { if (this.used >= this.max) return false; this.used++; return true; }
}

type Feature = { type: "Feature"; geometry: { type: string; coordinates: number[][][] | number[][][][] }; properties: Record<string, unknown> };

async function call<T>(path: string, budget: Budget): Promise<T | null> {
  if (!budget.take()) throw new BudgetExhausted();
  await jitter(250, 300);
  const { status, text } = await getText(BASE + path, { accept: "application/json" });
  if (/limit/i.test(text.slice(0, 200)) && !text.trim().startsWith("{")) throw new BudgetExhausted("TKGM günlük sorgu limiti doldu");
  if (status === 404 || status === 204 || !text.trim()) return null;
  if (status >= 400) throw new Error(`HTTP ${status} ${path}`);
  return JSON.parse(text) as T;
}
export class BudgetExhausted extends Error { constructor(m = "TKGM istek bütçesi doldu") { super(m); } }

/** Mahalle listesi: kimlik, ad ve resmî sınır */
export async function mahalleFeatures(ilceId: number, budget: Budget) {
  const json = await call<{ features?: { geometry: unknown; properties: { id: number; text: string } }[] }>(`idariYapi/mahalleListe/${ilceId}`, budget);
  return (json?.features ?? []).map((f) => ({ id: Number(f.properties.id), name: String(f.properties.text), geometry: f.geometry as { type: string; coordinates: number[][][] } }));
}

/** TKGM'nin "7.616,42" gibi sayılarını okur */
export function trNumber(v: unknown): number | null {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return null;
  const s = v.trim();
  const n = s.includes(",") ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(n) ? n : null;
}

/** idariYapi listeleri: farklı yanıt biçimlerine dayanıklı (FeatureCollection ya da dizi) */
export function parseAdminList(json: unknown): { id: number; name: string }[] {
  const arr: unknown[] = Array.isArray(json) ? json : (json as { features?: unknown[] })?.features ?? [];
  return arr
    .map((x) => {
      const o = x as Record<string, unknown>;
      const p = (o.properties as Record<string, unknown>) ?? o;
      const id = Number(p.id ?? p.Id ?? p.ID ?? o.id);
      const name = String(p.text ?? p.ad ?? p.name ?? p.Ad ?? "");
      return { id, name };
    })
    .filter((x) => x.id && x.name);
}

export async function mahalleList(ilceId: number, budget: Budget) {
  return parseAdminList(await call<unknown>(`idariYapi/mahalleListe/${ilceId}`, budget));
}

function toParcel(f: Feature, village: string, mahalleId: number): Parcel | null {
  const g = f.geometry;
  if (!g) return null;
  const coords = (g.type === "MultiPolygon" ? (g.coordinates as number[][][][])[0] : (g.coordinates as number[][][])) as number[][][];
  const p = f.properties;
  const ada = String(p.adaNo ?? p.ada ?? "");
  const parsel = String(p.parselNo ?? p.parsel ?? "");
  if (!ada || !parsel) return null;
  return {
    key: `${mahalleId}-${ada}-${parsel}`,
    mahalleId,
    village,
    ada,
    parsel,
    areaM2: trNumber(p.alan) ?? Math.round(ringArea(coords[0])),
    nitelik: (p.nitelik as string) ?? null,
    mevkii: (p.mevkii as string) ?? null,
    pafta: (p.pafta as string) ?? null,
    coordinates: coords.map((r) => r.map(([x, y]) => [+x.toFixed(7), +y.toFixed(7)])),
    vertexCount: coords[0].length,
    neighbors: [],
    fetchedAt: new Date().toISOString().slice(0, 10),
  };
}

export class ParcelStore {
  byKey: Map<string, Parcel>;
  misses: Record<string, string>;
  constructor() {
    this.byKey = new Map(readJson<Parcel[]>("data/parcels.json", []).filter((p) => !p.ornek).map((p) => [p.key, p]));
    this.misses = readJson<Record<string, string>>("data/cache/tkgm-yok.json", {});
  }
  fresh(key: string) {
    const p = this.byKey.get(key);
    if (p && Date.now() - Date.parse(p.fetchedAt) < CACHE_DAYS * 864e5) return p;
    const m = this.misses[key];
    if (m && Date.now() - Date.parse(m) < MISS_DAYS * 864e5) return "yok" as const;
    return null;
  }
  save() {
    writeJson("data/parcels.json", [...this.byKey.values()], false);
    writeJson("data/cache/tkgm-yok.json", this.misses);
  }
}

/** Parseli getirir (önbellekten ya da TKGM'den). */
export async function getParcel(store: ParcelStore, village: string, mahalleId: number, ada: string, parsel: string, budget: Budget) {
  const key = `${mahalleId}-${ada}-${parsel}`;
  const c = store.fresh(key);
  if (c === "yok") return null;
  if (c) return c;
  const f = await call<Feature>(`parsel/${mahalleId}/${ada}/${parsel}`, budget);
  const p = f ? toParcel(f, village, mahalleId) : null;
  if (!p) { store.misses[key] = new Date().toISOString(); return null; }
  const old = store.byKey.get(key);
  if (old?.neighbors.length) p.neighbors = old.neighbors;
  store.byKey.set(key, p);
  return p;
}

/** Komşular: en uzun 6 kenarın orta noktası, merkezden 10 m dışarı → parsel/{lat}/{lon}/ */
export async function fillNeighbors(store: ParcelStore, p: Parcel, budget: Budget) {
  if (p.neighbors.length) return p.neighbors;
  const found = new Set<string>();
  for (const [lon, lat] of edgeProbePoints(p.coordinates[0], 6, 10)) {
    const f = await call<Feature>(`parsel/${lat.toFixed(7)}/${lon.toFixed(7)}/`, budget);
    if (!f) continue;
    const n = toParcel(f, p.village, p.mahalleId);
    if (!n || n.key === p.key) continue;
    if (!store.byKey.has(n.key)) store.byKey.set(n.key, n); // >80 köşeli "Devlet Ormanı" gibi poligonlar da tutulur; haritada gizlenir
    found.add(n.key);
  }
  p.neighbors = [...found];
  return p.neighbors;
}
