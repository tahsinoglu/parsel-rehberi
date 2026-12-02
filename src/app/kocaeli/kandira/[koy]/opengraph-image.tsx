import { getVillage, villages, villageStats, meta } from "@/lib/data";
import { monthYear, num } from "@/lib/format";
import { OG_SIZE, ogFrame } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Köy tarla fiyatları";

export function generateStaticParams() {
  return villages.map((v) => ({ koy: v.slug }));
}

export default async function Image({ params }: { params: Promise<{ koy: string }> }) {
  const { koy } = await params;
  const v = getVillage(koy)!;
  const s = villageStats(koy);
  return ogFrame(
    <div style={{ display: "flex", flexDirection: "column", padding: 60, width: "100%" }}>
      <div style={{ display: "flex", fontSize: 26, fontWeight: 800, letterSpacing: 4, color: "#f2ae6d" }}>{`KANDIRA · SATILIK TARLA · ${monthYear(meta.lastScan).toLocaleUpperCase("tr-TR")}`}</div>
      <div style={{ display: "flex", fontSize: 96, fontWeight: 800, marginTop: 18 }}>{v.name}</div>
      {s.enough ? (
        <div style={{ display: "flex", gap: 60, marginTop: 40 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><div style={{ display: "flex", fontSize: 26, opacity: 0.7 }}>Medyan</div><div style={{ display: "flex", fontSize: 76, fontWeight: 800 }}>{`${num(s.summary!.median)} TL/m²`}</div></div>
          <div style={{ display: "flex", flexDirection: "column" }}><div style={{ display: "flex", fontSize: 26, opacity: 0.7 }}>Aktif ilan</div><div style={{ display: "flex", fontSize: 76, fontWeight: 800 }}>{s.activeCount}</div></div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 44, marginTop: 40, opacity: 0.85 }}>{`${s.activeCount} ilan · köy haritası ve saha bilgisi`}</div>
      )}
    </div>,
  );
}
