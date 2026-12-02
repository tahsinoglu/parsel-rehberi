/**
 * Emlakjet liste taraması (şartname 3.1).
 * - Yalnızca liste sayfalarındaki özet alanlar alınır: köy, m², fiyat, tarih, ilan yolu.
 * - Fotoğraf ve açıklama metni ALINMAZ.
 * - İstekler arasında 400–800 ms rastgele bekleme, tanımlayıcı User-Agent.
 */
import * as cheerio from "cheerio";
import { jitter } from "./lib/files";
import { getText } from "./lib/http";

export type RawListing = {
  path: string; // /ilan/...-18512277
  sourceId: string;
  title: string;
  villageRaw: string | null;
  areaM2: number | null;
  priceTry: number | null;
  listingDate: string | null; // yyyy-mm-dd
  category: string;
  features: string[];
  labels: string[];
  kimden: "emlakci" | "sahibi" | null;
};

const num = (s: string) => {
  const d = s.replace(/[^\d]/g, "");
  return d ? Number(d) : null;
};
const trDate = (s: string) => {
  const m = s.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};

/** Tek bir liste sayfasının HTML'ini ayrıştırır (test edilebilir saf fonksiyon). */
export function parseListPage(html: string, category: string, ilceName = "Kandıra"): RawListing[] {
  // "Benzer İlanlar" bölümü başka köy/kategorilerden ilan getirir: oradan sonrasını alma
  const cut = html.search(/>\s*Benzer İlanlar\s*</);
  const $ = cheerio.load(cut > 0 ? html.slice(0, cut) : html);
  const out: RawListing[] = [];
  $("article").each((_, el) => {
    const a = $(el);
    // Sponsorlu / reklam kartlarını ayıkla
    const text = a.text();
    if (/sponsorlu|reklam/i.test(text) || a.closest("[class*=sponsor], [data-sponsored], aside").length) return;
    const link = a.find('h3 a[href^="/ilan/"]').first();
    const href = link.attr("href");
    if (!href) return;
    const path = href.split("?")[0];
    const id = a.attr("data-listing-id") ?? path.match(/-(\d+)\/?$/)?.[1] ?? path.match(/(\d{5,})/)?.[1];
    if (!id) return;
    let villageRaw: string | null = null, areaM2: number | null = null, listingDate: string | null = null;
    let features: string[] = [];
    a.find("p").each((_, p) => {
      const t = $(p).text().replace(/\s+/g, " ").trim();
      // "7616 m² · Parselli, Sanayi Elektriği · 282/m² · 31.10.2025" → özellikler
      if (/m²\s*·/.test(t)) {
        const seg = t.split("·").map((x) => x.trim()).filter((x) => x && !/m²$|\/m²$|^\d{2}\.\d{2}\.\d{4}$|^\+\d+$/.test(x));
        if (seg.length && !features.length) features = seg.join(",").split(",").map((x) => x.trim()).filter((x) => x && x.length < 40);
      }
      const vm = t.match(new RegExp(`${ilceName},\\s*(.+?)\\s+Mahallesi`, "i"));
      if (vm && !villageRaw) villageRaw = vm[1].trim();
      const am = t.match(/([\d.]+)\s*m²\s*·/);
      if (am && areaM2 == null) areaM2 = num(am[1]);
      if (!listingDate) listingDate = trDate(t);
    });
    // Fiyat: "₺" içeren yaprak öğe
    let priceTry: number | null = null;
    a.find("*").each((_, n) => {
      if (priceTry != null) return;
      const node = $(n);
      if (node.children().length === 0 && /₺/.test(node.text())) priceTry = num(node.text());
    });
    const labels = a.find("[class*=badge-pill]").map((_, b) => $(b).text().trim()).get().filter((x) => x && x.length < 30);
    const agent = a.find("[data-agent-type]").first().attr("data-agent-type");
    const kimden = agent ? (/corporate|office|agency/i.test(agent) ? "emlakci" : /individual|owner|personal/i.test(agent) ? "sahibi" : null) : /sahibinden/i.test(text) ? "sahibi" : null;
    out.push({ path, sourceId: id, title: link.text().trim(), villageRaw, areaM2, priceTry, listingDate, category, features, labels, kimden });
  });
  return out;
}

export async function scanCategory(opts: { emlakjetSlug: string; districtSlug: string; categoryKey: string; ilceName: string; maxPages?: number; log?: (s: string) => void }) {
  const seen = new Map<string, RawListing>();
  const max = opts.maxPages ?? 60;
  for (let page = 1; page <= max; page++) {
    const url = `https://www.emlakjet.com/${opts.emlakjetSlug}/${opts.districtSlug}${page > 1 ? `?sayfa=${page}` : ""}`;
    const { status, text } = await getText(url);
    if (status === 404) break;
    if (status >= 400) throw new Error(`Emlakjet ${status}: ${url}`);
    const rows = parseListPage(text, opts.categoryKey, opts.ilceName);
    const fresh = rows.filter((r) => !seen.has(r.sourceId));
    for (const r of fresh) seen.set(r.sourceId, r);
    opts.log?.(`  ${opts.emlakjetSlug} sayfa ${page}: ${rows.length} kart, ${fresh.length} yeni`);
    if (!rows.length || !fresh.length) break;
    await jitter(400, 800);
  }
  return [...seen.values()];
}
