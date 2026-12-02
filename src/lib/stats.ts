/** İstatistik yardımcıları. Yöntem /veri-kaynaklari sayfasında anlatılır. */

export const MIN_PPM2 = 50; // 50 TL/m² altı hatalı ilan sayılır
export const MIN_SAMPLE = 3; // bir istatistik en az 3 ilanla gösterilir

/** Doğrusal ara değerli yüzdelik (sıralı dizi). */
export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** En yakın sıra yöntemiyle yüzdelik (aykırı değer sınırı için). Küçük örneklemde uçları silmez. */
export function nearestRank(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[idx];
}

export function median(values: number[]): number {
  return quantile([...values].sort((a, b) => a - b), 0.5);
}

/**
 * Aykırı değer ayıklama:
 * 1) 50 TL/m² altı atılır (ör. Mülküşehsuvar'da 1 TL/m² görünen ilan),
 * 2) p1–p99 (en yakın sıra) dışı atılır,
 * 3) Kaba medyanın 10 katından büyük ya da 1/10'undan küçük değerler atılır (küçük örneklemde p1–p99 yetmez; ör. 49.632 TL/m²).
 */
export function cleanPpm2(values: number[]): number[] {
  let v = values.filter((x) => Number.isFinite(x) && x >= MIN_PPM2).sort((a, b) => a - b);
  if (v.length >= 3) {
    const p1 = nearestRank(v, 0.01);
    const p99 = nearestRank(v, 0.99);
    v = v.filter((x) => x >= p1 && x <= p99);
    const m = quantile(v, 0.5);
    v = v.filter((x) => x <= m * 10 && x >= m / 10);
  }
  return v;
}

export type Summary = { n: number; median: number; p25: number; p75: number; min: number; max: number };

export function summarize(values: number[]): Summary | null {
  const v = cleanPpm2(values);
  if (!v.length) return null;
  return {
    n: v.length,
    median: quantile(v, 0.5),
    p25: quantile(v, 0.25),
    p75: quantile(v, 0.75),
    min: v[0],
    max: v[v.length - 1],
  };
}

/** Köy medyanına göre fiyat bandı. yeşil < %85, turuncu %85–125, kırmızı > %125 */
export type Band = "ucuz" | "ortalama" | "pahali";
export function bandFor(ppm2: number, villageMedian: number | null | undefined): Band | null {
  if (!villageMedian || !Number.isFinite(villageMedian)) return null;
  const r = ppm2 / villageMedian;
  if (r < 0.85) return "ucuz";
  if (r > 1.25) return "pahali";
  return "ortalama";
}
export const BAND_LABEL: Record<Band, string> = { ucuz: "Ucuz", ortalama: "Ortalama", pahali: "Pahalı" };
