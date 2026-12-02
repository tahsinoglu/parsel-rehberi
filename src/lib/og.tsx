import { ImageResponse } from "next/og";
import { mPerDegLonFn } from "./geo";

export const OG_SIZE = { width: 1200, height: 630 };

/** Parsel ve komşularını SVG yoluna çevirir (OG görseli için). */
export function parcelPaths(main: number[][][], neighbors: number[][][][], box = { x: 640, y: 40, w: 520, h: 550 }) {
  const all = [main, ...neighbors].flatMap((c) => c[0]);
  const lat0 = main[0][0][1];
  const k = mPerDegLonFn(lat0) / 111320;
  const xs = all.map((p) => p[0] * k), ys = all.map((p) => -p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min(box.w / (maxX - minX || 1), box.h / (maxY - minY || 1)) * 0.9;
  const ox = box.x + (box.w - (maxX - minX) * s) / 2, oy = box.y + (box.h - (maxY - minY) * s) / 2;
  const toD = (c: number[][][]) => c[0].map(([x, y], i) => `${i ? "L" : "M"}${((x * k - minX) * s + ox).toFixed(1)},${((-y - minY) * s + oy).toFixed(1)}`).join("") + "Z";
  return { main: toD(main), neighbors: neighbors.map(toD) };
}

export function ogFrame(children: React.ReactNode) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#16231c", color: "#fff", position: "relative", fontFamily: "sans-serif" }}>
        {children}
        <div style={{ position: "absolute", left: 60, bottom: 44, display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 800 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, border: "3px solid #e5484d", display: "flex" }} />
          Parsel Rehberi
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
