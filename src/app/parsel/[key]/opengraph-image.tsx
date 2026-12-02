import { getParcel, getVillage, listingForParcel, listingViews } from "@/lib/data";
import { durationTr, num } from "@/lib/format";
import { OG_SIZE, ogFrame, parcelPaths } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Parsel kartı";

export function generateStaticParams() {
  return [...new Set(listingViews.filter((l) => l.parcelKey).map((l) => l.parcelKey!))].map((key) => ({ key }));
}

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const p = getParcel(key);
  const l = listingForParcel(key)!;
  const v = getVillage(l.village)!;
  const nb = p ? (p.neighbors.map((k) => getParcel(k)?.coordinates).filter(Boolean) as number[][][][]) : [];
  const paths = p ? parcelPaths(p.coordinates, nb) : null;
  const band = l.band === "ucuz" ? ["#3fbf6b", "Köy medyanına göre ucuz"] : l.band === "pahali" ? ["#e5484d", "Köy medyanına göre pahalı"] : l.band ? ["#f0a030", "Köy medyanı civarında"] : ["#9aa6a0", ""];
  return ogFrame(
    <>
      <svg width="1200" height="630" style={{ position: "absolute", inset: 0 }}>
        {paths?.neighbors.map((d, i) => <path key={i} d={d} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />)}
        {paths && <path d={paths.main} fill={band[0]} fillOpacity="0.45" stroke="#e5484d" strokeWidth="7" strokeLinejoin="round" />}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", padding: "60px 60px", width: 620 }}>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 800, letterSpacing: 4, color: "#f2ae6d" }}>{`KANDIRA · ${v.name.toLocaleUpperCase("tr-TR")}`}</div>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 800, marginTop: 14, lineHeight: 1.05 }}>{`${l.ada} ada / ${l.parsel} parsel`}</div>
        <div style={{ display: "flex", fontSize: 84, fontWeight: 800, marginTop: 34 }}>{`${num(l.ppm2)} TL/m²`}</div>
        <div style={{ display: "flex", fontSize: 30, opacity: 0.8, marginTop: 6 }}>{`${num(l.priceTry)} TL · ${num(l.areaM2)} m²`}</div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 26, fontWeight: 700 }}>
          {band[1] && <div style={{ background: band[0], color: "#10180f", padding: "6px 14px", borderRadius: 10 }}>{band[1]}</div>}
        </div>
        <div style={{ display: "flex", fontSize: 26, marginTop: 18, opacity: 0.85 }}>{`${durationTr(l.daysOnMarket)} satışta${l.relistCount > 1 ? `, ${l.relistCount} kez ilana çıktı` : ""}`}</div>
      </div>
    </>,
  );
}
