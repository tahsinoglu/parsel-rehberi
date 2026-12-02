import { BAND_LABEL, type Band } from "@/lib/stats";
import { Icon } from "./Icon";

export function BandBadge({ band, vs }: { band: Band | null; vs?: number | null }) {
  if (!band) return <span className="badge badge-soft">Kıyas yok</span>;
  const diff = vs != null ? Math.round((vs - 1) * 100) : null;
  return (
    <span className={`badge badge-${band}`}>
      <span className="swatch" style={{ background: band === "ucuz" ? "var(--g)" : band === "ortalama" ? "var(--o)" : "var(--r)" }} />
      {BAND_LABEL[band]}
      {diff != null && diff !== 0 && <span className="font-semibold opacity-80">· {diff > 0 ? "+" : "−"}%{Math.abs(diff)}</span>}
    </span>
  );
}

export function HisseliBadge() {
  return (
    <span className="badge badge-line" title="Tarlanın tamamı değil, bir payı satılıyor">
      Hisseli
    </span>
  );
}

export function DropBadge({ pct }: { pct: number | null }) {
  return (
    <span className="badge badge-ucuz">
      <Icon name="trendDown" size={13} strokeWidth={2.2} /> Fiyat düştü{pct ? ` %${Math.round(pct * 100)}` : ""}
    </span>
  );
}
