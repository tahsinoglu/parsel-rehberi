import type { MetadataRoute } from "next";
import { listingViews, villages, meta } from "@/lib/data";
import { posts } from "@/lib/content";
import { siteConfig } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string) => `${siteConfig.url}${p}`;
  const lastModified = meta.lastScan;
  return [
    ...["/", "/harita", "/kocaeli/kandira", "/ilan-kontrol", "/ne-yapabilirim", "/rehber", "/bulten", "/alarm", "/veri-kaynaklari", "/hakkinda"].map((p) => ({ url: u(p), lastModified })),
    ...villages.map((v) => ({ url: u(`/kocaeli/kandira/${v.slug}`), lastModified })),
    ...[...new Set(listingViews.filter((l) => l.parcelKey && l.active).map((l) => l.parcelKey))].map((k) => ({ url: u(`/parsel/${k}`), lastModified })),
    ...posts().map((p) => ({ url: u(`/rehber/${p.slug}`) })),
  ];
}
