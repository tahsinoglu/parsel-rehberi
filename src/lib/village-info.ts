/**
 * Köy künyesi: OSM sınırından hesaplanan alan, kuş uçuşu uzaklıklar ve sınır komşuları.
 * Hepsi derleme anında hesaplanır; dış servis yok.
 */
import { getVillage, villageBoundaries, villages } from "./data";

const R = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: [number, number], b: [number, number]) {
  const [lon1, lat1] = a, [lon2, lat2] = b;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Referans noktaları (kuş uçuşu uzaklık için) */
export const LANDMARKS: { key: string; label: string; lonlat: [number, number] }[] = [
  { key: "kandira", label: "Kandıra merkez", lonlat: [30.1523, 41.0704] },
  { key: "izmit", label: "İzmit merkez", lonlat: [29.9187, 40.7654] },
  { key: "istanbul", label: "İstanbul (FSM Köprüsü)", lonlat: [29.0611, 41.0911] },
  { key: "kefken", label: "Kefken (sahil)", lonlat: [30.2279, 41.1695] },
];

function rings(slug: string): number[][][] {
  const g = villageBoundaries[slug];
  if (!g) return [];
  return g.type === "Polygon" ? [(g.coordinates as number[][][])[0]] : (g.coordinates as number[][][][]).map((p) => p[0]);
}

function ringAreaKm2(ring: number[][]) {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[i + 1];
    a += rad(x2 - x1) * (2 + Math.sin(rad(y1)) + Math.sin(rad(y2)));
  }
  return Math.abs((a * R * R) / 2);
}

export function villageAreaKm2(slug: string): number | null {
  const rs = rings(slug);
  if (!rs.length) return null;
  return rs.reduce((s, r) => s + ringAreaKm2(r), 0);
}

/** Sınır komşuları: iki köyün sınır noktaları 150 m'den yakınsa komşu sayılır. */
let neighborMap: Map<string, string[]> | null = null;
function buildNeighbors() {
  const data = villages
    .map((v) => {
      const pts = rings(v.slug).flat();
      if (!pts.length) return null;
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      return { slug: v.slug, pts, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    })
    .filter(Boolean) as { slug: string; pts: number[][]; bb: number[] }[];
  const tol = 0.0016; // ~150 m
  const m = new Map<string, string[]>();
  for (let i = 0; i < data.length; i++) {
    for (let j = i + 1; j < data.length; j++) {
      const A = data[i], B = data[j];
      if (A.bb[0] - tol > B.bb[2] || B.bb[0] - tol > A.bb[2] || A.bb[1] - tol > B.bb[3] || B.bb[1] - tol > A.bb[3]) continue;
      let touch = false;
      for (const p of A.pts) {
        if (p[0] < B.bb[0] - tol || p[0] > B.bb[2] + tol || p[1] < B.bb[1] - tol || p[1] > B.bb[3] + tol) continue;
        for (const q of B.pts) if (Math.abs(p[0] - q[0]) < tol && Math.abs(p[1] - q[1]) < tol) { touch = true; break; }
        if (touch) break;
      }
      if (touch) {
        m.set(A.slug, [...(m.get(A.slug) ?? []), B.slug]);
        m.set(B.slug, [...(m.get(B.slug) ?? []), A.slug]);
      }
    }
  }
  return m;
}

export function borderNeighbors(slug: string): string[] {
  neighborMap ??= buildNeighbors();
  const n = neighborMap.get(slug);
  if (n?.length) return n;
  // Sınır yoksa en yakın 5 köy
  const v = getVillage(slug);
  if (!v) return [];
  return villages
    .filter((x) => x.slug !== slug)
    .map((x) => ({ s: x.slug, d: haversineKm([v.lon, v.lat], [x.lon, x.lat]) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 5)
    .map((x) => x.s);
}

export function distances(slug: string) {
  const v = getVillage(slug);
  if (!v || v.approx) return [];
  return LANDMARKS.map((l) => ({ ...l, km: haversineKm([v.lon, v.lat], l.lonlat) }));
}
