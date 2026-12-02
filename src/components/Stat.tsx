import { InfoTip } from "./InfoTip";

export function Stat({ label, value, unit, sub, tip, accent }: { label: string; value: React.ReactNode; unit?: string; sub?: React.ReactNode; tip?: React.ReactNode; accent?: boolean }) {
  return (
    <div className={`rounded-[18px] p-4 sm:p-5 ${accent ? "bg-ink text-[var(--bg)]" : "panel-soft"}`}>
      <div className={`flex items-center justify-between gap-2 tiny font-bold ${accent ? "opacity-75" : "muted"}`}>
        <span>{label}</span>
        {tip && <InfoTip>{tip}</InfoTip>}
      </div>
      <div className="mt-2 text-[clamp(20px,5.6vw,30px)] font-extrabold tracking-[-0.03em] tabular leading-none">
        <span className="nowrap">{value}</span>
        {unit && <span className={`inline-block text-[13px] font-bold ml-1 ${accent ? "opacity-70" : "text-muted"}`}>{unit}</span>}
      </div>
      {sub && <div className={`mt-2 tiny font-semibold ${accent ? "opacity-75" : "muted"}`}>{sub}</div>}
    </div>
  );
}
