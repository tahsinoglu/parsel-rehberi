import { siteConfig } from "@/lib/config";

/**
 * Sponsorlu alan. Varsayılan KAPALI (SPONSORS_ENABLED=false).
 * Her zaman "Sponsorlu" etiketi taşır; izne tabi ürünlerde uyarı satırı eklenir.
 */
export type Sponsor = { slot: string; title: string; url: string; text?: string; izneTabi?: boolean };
const SPONSORS: Sponsor[] = []; // Yönetim panelinden / Supabase sponsors tablosundan doldurulacak

export function SponsorSlot({ slot, fallbackTitle }: { slot: "parsel-alt" | "rehber-ici" | "bulten"; fallbackTitle?: string }) {
  if (!siteConfig.sponsorsEnabled) return null;
  const s = SPONSORS.find((x) => x.slot === slot);
  if (!s) return null;
  return (
    <aside className="card p-5 border-dashed" aria-label="Sponsorlu içerik">
      <span className="badge badge-soft">Sponsorlu</span>
      <a href={s.url} rel="sponsored noopener" target="_blank" className="block mt-2 font-bold text-[18px]">{s.title || fallbackTitle}</a>
      {s.text && <p className="small muted mt-1 mb-0">{s.text}</p>}
      {s.izneTabi && <p className="tiny font-bold text-[var(--r-ink)] mt-2 mb-0">Tarım arazisine kurulumu izne tabidir.</p>}
    </aside>
  );
}
