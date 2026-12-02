import { ppm2 } from "@/lib/format";

/**
 * Köy medyanına göre konum çubuğu. Yeşil (< %85) · turuncu (%85–125) · kırmızı (> %125).
 * Ölçek: medyanın %0'ı ile %200'ü arası.
 */
export function PriceGauge({ value, median, p25, p75, compact = false }: { value: number; median: number; p25?: number; p75?: number; compact?: boolean }) {
  const pos = (v: number) => Math.max(0, Math.min(100, (v / (median * 2)) * 100));
  const vs = value / median;
  const label = vs < 0.85 ? "ucuz" : vs > 1.25 ? "pahalı" : "ortalama";
  return (
    <div className="w-full" role="img" aria-label={`Bu ilan ${ppm2(value)}, köy medyanı ${ppm2(median)}; ${label} tarafta.`}>
      <div className="relative h-3 rounded-full overflow-hidden flex">
        <div style={{ width: "42.5%", background: "var(--g)" }} />
        <div style={{ width: "20%", background: "var(--o)" }} />
        <div style={{ width: "37.5%", background: "var(--r)" }} />
        {p25 != null && p75 != null && (
          <div className="absolute inset-y-0 border-x-2 border-white/80 bg-white/25" style={{ left: `${pos(p25)}%`, width: `${pos(p75) - pos(p25)}%` }} />
        )}
      </div>
      <div className="relative h-0">
        <div className="absolute -top-[22px] -translate-x-1/2 transition-[left] duration-700 ease-[var(--spring)]" style={{ left: `${pos(value)}%` }}>
          <div className="w-[18px] h-[18px] rounded-full bg-ink border-[3px] border-[var(--bg)] shadow-md" />
        </div>
        <div className="absolute top-1 -translate-x-1/2 w-[2px] h-2 bg-ink/50" style={{ left: "50%" }} />
      </div>
      {!compact && (
        <div className="mt-3 flex justify-between tiny muted font-semibold">
          <span>Ucuz</span>
          <span>Köy medyanı · {ppm2(median)}</span>
          <span>Pahalı</span>
        </div>
      )}
    </div>
  );
}
