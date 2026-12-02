import { ViewTransition } from "react";
import { mPerDegLonFn } from "@/lib/geo";

/** Parsel poligonunun SVG silueti. Kart → parsel sayfası geçişinde aynı ad ile "morph" olur. */
export function ParcelShape({
  coords, size = 64, name, dashed = false, className,
}: { coords: number[][][]; size?: number; name?: string; dashed?: boolean; className?: string }) {
  const ring = coords[0];
  const lat0 = ring[0][1];
  const k = mPerDegLonFn(lat0) / 111320;
  const pts = ring.map(([x, y]) => [x * k, -y]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const pad = 0.14;
  const sc = (1 - pad * 2) / span;
  const ox = (1 - (maxX - minX) * sc) / 2;
  const oy = (1 - (maxY - minY) * sc) / 2;
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${((x - minX) * sc + ox) * 100},${((y - minY) * sc + oy) * 100}`).join("") + "Z";
  const svg = (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <path d={d} fill="var(--accent)" fillOpacity="0.14" stroke="#e5484d" strokeWidth={size > 120 ? 2 : 3.2} strokeLinejoin="round" strokeDasharray={dashed ? "6 4" : undefined} vectorEffect="non-scaling-stroke" />
    </svg>
  );
  if (!name) return svg;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {svg}
    </ViewTransition>
  );
}
