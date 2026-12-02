const nf = new Intl.NumberFormat("tr-TR");

export function tl(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${nf.format(Math.round(n))} TL`;
}

/** 2.145.000 → "2,15 milyon TL" (kısa gösterim) */
export function tlShort(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} milyon TL`;
  if (n >= 1000) return `${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 0 })} bin TL`;
  return tl(n);
}

export function num(n: number | null | undefined, digits = 0): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("tr-TR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function m2(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${nf.format(Math.round(n))} m²`;
}

export function ppm2(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${nf.format(Math.round(n))} TL/m²`;
}

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function dateTr(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00Z" : ""));
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function dateShort(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00Z" : ""));
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
}

export function monthYear(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00Z" : ""));
  return `${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** 400 → "13 aydır", 20 → "20 gündür" */
export function durationTr(days: number): string {
  if (days <= 0) return "bugünden beri";
  if (days === 1) return "dünden beri";
  if (days < 45) return `${days} gündür`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `${months} aydır`;
  return `${(days / 365.25).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} yıldır`;
}

export function durationPlain(days: number): string {
  if (days < 45) return `${days} gün`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `${months} ay`;
  return `${(days / 365.25).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} yıl`;
}

export function pct(n: number | null | undefined, signed = false): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const s = `%${Math.abs(Math.round(n * 100))}`;
  if (!signed) return s;
  return n > 0 ? `+${s}` : n < 0 ? `−${s}` : s;
}
