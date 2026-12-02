import type { Metadata } from "next";
import { getVillage, meta, uiCategories, villages } from "@/lib/data";
import { monthYear } from "@/lib/format";
import type { CategoryKey } from "@/lib/types";
import { KoyView } from "../view";

export function generateStaticParams() {
  return villages.flatMap((v) => uiCategories.filter((c) => c.key !== "tarla").map((c) => ({ koy: v.slug, kategori: c.key })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ koy: string; kategori: string }> }): Promise<Metadata> {
  const { koy, kategori } = await params;
  const v = getVillage(koy);
  const c = uiCategories.find((x) => x.key === kategori);
  if (!v || !c) return {};
  return {
    title: `${v.name}, Kandıra satılık ${c.label.toLocaleLowerCase("tr-TR")} fiyatları — ${monthYear(meta.lastScan)}`,
    alternates: { canonical: `/kocaeli/kandira/${koy}/${kategori}` },
  };
}

export default async function Page({ params }: { params: Promise<{ koy: string; kategori: string }> }) {
  const { koy, kategori } = await params;
  return <KoyView koy={koy} cat={kategori as CategoryKey} />;
}
