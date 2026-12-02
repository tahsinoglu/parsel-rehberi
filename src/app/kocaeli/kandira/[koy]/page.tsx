import type { Metadata } from "next";
import { getVillage, meta, villageStats, villages } from "@/lib/data";
import { monthYear, num } from "@/lib/format";
import { KoyView } from "./view";

export function generateStaticParams() {
  return villages.map((v) => ({ koy: v.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ koy: string }> }): Promise<Metadata> {
  const { koy } = await params;
  const v = getVillage(koy);
  if (!v) return {};
  const s = villageStats(koy);
  return {
    title: `${v.name}, Kandıra satılık tarla fiyatları — ${monthYear(meta.lastScan)}`,
    description: s.enough
      ? `${v.name} (Kandıra) köyünde ${s.activeCount} aktif tarla ilanı, medyan ${num(s.summary!.median)} TL/m². İlan geçmişi, parsel haritası ve saha bilgisi.`
      : `${v.name} (Kandıra) köyündeki tarla ilanları, parsel haritası ve saha bilgisi.`,
    alternates: { canonical: `/kocaeli/kandira/${koy}` },
  };
}

export default async function KoyPage({ params }: { params: Promise<{ koy: string }> }) {
  const { koy } = await params;
  return <KoyView koy={koy} cat="tarla" />;
}
