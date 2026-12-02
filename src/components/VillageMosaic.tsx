import Link from "next/link";
import { ViewTransition } from "react";
import type { VillageStats } from "@/lib/data";
import { num } from "@/lib/format";

/**
 * Köy fiyat mozaiği: her köy bir karo, renk ilçe medyanına göre.
 * Coğrafi koroplet yerine kullanılır (köy sınırları TKGM'den gelene kadar konum yaklaşık).
 */
export function VillageMosaic({ stats, districtMedian, limit }: { stats: VillageStats[]; districtMedian: number; limit?: number }) {
  const withData = stats.filter((s) => s.enough).sort((a, b) => a.summary!.median - b.summary!.median);
  const few = stats.filter((s) => !s.enough).sort((a, b) => b.activeCount - a.activeCount);
  const list = [...withData, ...few].slice(0, limit ?? Infinity);
  return (
    <ul className="list-none m-0 p-0 grid grid-cols-2 min-[460px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
      {list.map((s, i) => {
        const r = s.enough ? s.summary!.median / districtMedian : null;
        const band = r == null ? null : r < 0.85 ? "ucuz" : r > 1.25 ? "pahali" : "ortalama";
        const bg = band === "ucuz" ? "var(--g-soft)" : band === "ortalama" ? "var(--o-soft)" : band === "pahali" ? "var(--r-soft)" : "var(--soft)";
        const bar = band === "ucuz" ? "var(--g)" : band === "ortalama" ? "var(--o)" : band === "pahali" ? "var(--r)" : "var(--line-2)";
        return (
          <li key={s.slug} data-reveal style={{ ["--d" as string]: `${Math.min(i, 24) * 22}ms` }}>
            <Link
              href={`/kocaeli/kandira/${s.slug}`}
              transitionTypes={["nav-forward"]}
              className="group relative block h-full overflow-hidden rounded-[14px] border border-line p-3 pb-3.5 no-underline transition-[transform,box-shadow] duration-500 ease-[var(--spring)] hover:-translate-y-1 hover:shadow-[var(--sh-float)]"
              style={{ background: bg }}
            >
              <span className="absolute left-0 top-0 bottom-0 w-[4px] transition-[width] duration-500 ease-[var(--spring)] group-hover:w-[7px]" style={{ background: bar }} />
              <ViewTransition name={`koy-${s.slug}`} share="morph" default="none">
                <span className="block font-bold text-[14.5px] leading-tight truncate pl-1">{s.name}</span>
              </ViewTransition>
              {s.enough ? (
                <>
                  <span className="block mt-1.5 pl-1 text-[19px] font-extrabold tracking-[-0.03em] tabular nowrap">
                    {num(s.summary!.median)} <span className="text-[12px] font-bold text-muted">TL/m²</span>
                  </span>
                  <span className="block pl-1 tiny muted font-semibold">
                    {s.activeCount} ilan · {band === "ucuz" ? "ucuz" : band === "pahali" ? "pahalı" : "ortalama"}
                  </span>
                </>
              ) : (
                <>
                  <span className="block mt-1.5 pl-1 text-[15px] font-bold text-muted">Yeterli veri yok</span>
                  <span className="block pl-1 tiny muted font-semibold">{s.activeCount} ilan</span>
                </>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MosaicLegend({ districtMedian }: { districtMedian: number }) {
  const items = [
    ["var(--g)", "Ucuz", "ilçe medyanının %85’inden az"],
    ["var(--o)", "Ortalama", "%85–125"],
    ["var(--r)", "Pahalı", "%125’ten fazla"],
    ["var(--line-2)", "Yeterli veri yok", "3’ten az ilan"],
  ];
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 small">
      {items.map(([c, t, d]) => (
        <span key={t} className="inline-flex items-center gap-2">
          <span className="swatch !w-3 !h-3" style={{ background: c }} />
          <b>{t}</b> <span className="muted">{d}</span>
        </span>
      ))}
      <span className="muted">İlçe medyanı: <b className="text-ink tabular">{num(districtMedian)} TL/m²</b></span>
    </div>
  );
}
