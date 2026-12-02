import { num } from "@/lib/format";

const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

/** 12 aylık medyan TL/m² trendi (yalnızca gerçekleşen; tahmin yok). */
export function TrendChart({ points }: { points: { period: string; median: number | null; n: number }[] }) {
  const pts = points.filter((p) => p.median != null && p.n >= 3).slice(-12);
  if (pts.length < 2)
    return (
      <div className="panel-soft p-6 h-full flex flex-col justify-center">
        <div className="font-bold">Trend grafiği veri biriktikçe dolacak</div>
        <p className="small muted mt-1 mb-0">
          Her ay sonunda o ayın medyanını kaydediyoruz. İkinci aydan itibaren çizgi burada görünecek{pts.length === 1 ? ` (ilk nokta: ${num(pts[0].median)} TL/m²)` : ""}.
        </p>
      </div>
    );
  const W = 640, H = 220, P = { l: 52, r: 16, t: 16, b: 30 };
  const vals = pts.map((p) => p.median!);
  const min = Math.min(...vals) * 0.9, max = Math.max(...vals) * 1.08;
  const x = (i: number) => P.l + (i / (pts.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.median!)}`).join("");
  const area = `${d}L${x(pts.length - 1)},${H - P.b}L${x(0)},${H - P.b}Z`;
  const ticks = [min, (min + max) / 2, max];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Medyan m² fiyatı ${pts[0].period} ile ${pts[pts.length - 1].period} arasında ${num(vals[0])} TL’den ${num(vals[vals.length - 1])} TL’ye`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
          <text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" fontWeight="600">{num(t)}</text>
        </g>
      ))}
      <path d={area} fill="var(--accent)" opacity="0.1" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" style={{ animation: "draw 1.4s .2s ease-out forwards" }} />
      {pts.map((p, i) => (
        <g key={p.period}>
          <circle cx={x(i)} cy={y(p.median!)} r="3.5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)" fontWeight="600">{AY[+p.period.slice(5, 7) - 1]}</text>
        </g>
      ))}
    </svg>
  );
}
