/**
 * Geçmiş ve istatistik (şartname 3.4).
 * - Her taramada her ilan için bir anlık görüntü (data/snapshots/{tarih}.json).
 * - Olaylar: yeni, fiyat_dustu, fiyat_artti, ilandan_kalkti (art arda 2 taramada yok), yeniden_ilana_cikti (aynı parsel, farklı ilan no).
 * - Köy istatistikleri aylık satır olarak data/village-stats.json'a yazılır.
 */
import { readJson, writeJson } from "./lib/files";
import { summarize, MIN_SAMPLE } from "../src/lib/stats";
import type { CategoryKey, Listing, VillageStatRow } from "../src/lib/types";

export type Seen = Omit<Listing, "firstSeen" | "lastSeen" | "active" | "history" | "events" | "missCount"> & { seenAt: string };

export type MergeReport = { yeni: string[]; fiyatDustu: string[]; fiyatArtti: string[]; kalkti: string[]; yenidenCikti: string[] };

export function mergeScan(existing: Listing[], seen: Seen[], scanDate: string, scannedCategories: CategoryKey[]): { listings: Listing[]; report: MergeReport } {
  const byId = new Map(existing.map((l) => [l.id, l]));
  const report: MergeReport = { yeni: [], fiyatDustu: [], fiyatArtti: [], kalkti: [], yenidenCikti: [] };
  const seenIds = new Set<string>();

  for (const s of seen) {
    seenIds.add(s.id);
    const old = byId.get(s.id);
    if (!old) {
      const { seenAt, ...rest } = s;
      // İlk kez görülen ilanda başlangıç = ilanın yayın tarihi (daha eskiyse); "kaç gündür satışta" doğru olsun
      const start = /^\d{4}-\d{2}-\d{2}$/.test(s.listingDate) && s.listingDate < seenAt ? s.listingDate : seenAt;
      const l: Listing = { ...rest, firstSeen: start, lastSeen: seenAt, active: true, missCount: 0, history: [{ at: start, price: s.priceTry }], events: [{ type: "yeni", at: start }] };
      // Aynı parsel daha önce başka ilan numarasıyla görüldüyse
      if (l.parcelKey && existing.some((x) => x.parcelKey === l.parcelKey && x.id !== l.id)) {
        l.events = [{ type: "yeniden_ilana_cikti", at: seenAt }];
        report.yenidenCikti.push(l.id);
      } else report.yeni.push(l.id);
      byId.set(l.id, l);
      continue;
    }
    const l = { ...old, ...s, firstSeen: old.firstSeen, history: [...old.history], events: [...old.events] } as Listing & { seenAt?: string };
    delete l.seenAt;
    if (!old.active) l.events.push({ type: "yeni", at: scanDate });
    if (s.priceTry !== old.priceTry) {
      const type = s.priceTry < old.priceTry ? "fiyat_dustu" : "fiyat_artti";
      l.events.push({ type, at: scanDate, oldPrice: old.priceTry, newPrice: s.priceTry });
      l.history.push({ at: scanDate, price: s.priceTry });
      (type === "fiyat_dustu" ? report.fiyatDustu : report.fiyatArtti).push(l.id);
    }
    l.lastSeen = scanDate;
    l.active = true;
    l.missCount = 0;
    // detay bilgisi önceden alınmışsa koru
    for (const k of ["ada", "parsel", "tapu", "imar", "parcelKey", "detailFetchedAt"] as const) if (s[k] == null && old[k] != null) (l as Record<string, unknown>)[k] = old[k];
    byId.set(l.id, l);
  }

  // Görünmeyenler: 2 ardışık taramada yoksa ilandan kalktı
  for (const l of byId.values()) {
    if (seenIds.has(l.id) || !l.active || !scannedCategories.includes(l.category)) continue;
    l.missCount = (l.missCount ?? 0) + 1;
    if (l.missCount >= 2) {
      l.active = false;
      l.events.push({ type: "ilandan_kalkti", at: scanDate });
      report.kalkti.push(l.id);
    }
  }
  return { listings: [...byId.values()], report };
}

export function writeSnapshot(listings: Listing[], scanDate: string) {
  writeJson(`data/snapshots/${scanDate}.json`, listings.map((l) => [l.id, l.priceTry, l.active ? 1 : 0]), false);
}

/** Bu ayın köy istatistik satırlarını günceller (her kategori ayrı; hisseliler hariç). */
export function updateVillageStats(listings: Listing[], scanDate: string) {
  const period = scanDate.slice(0, 7);
  const prevPeriod = (() => { const d = new Date(scanDate + "T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); })();
  const rows = readJson<VillageStatRow[]>("data/village-stats.json", []).filter((r) => r.period !== period);
  const groups = new Map<string, Listing[]>();
  for (const l of listings) {
    const k = `${l.village}|${l.category}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(l);
  }
  for (const [k, ls] of groups) {
    const [village, category] = k.split("|") as [string, CategoryKey];
    const act = ls.filter((l) => l.active);
    const s = summarize(act.filter((l) => l.tapu !== "hisseli").map((l) => l.priceTry / l.areaM2));
    const gone = ls.filter((l) => !l.active);
    const prev = rows.find((r) => r.village === village && r.category === category && r.period === prevPeriod);
    rows.push({
      village, category, period,
      activeCount: act.length,
      median: s && s.n >= MIN_SAMPLE ? Math.round(s.median) : null,
      p25: s && s.n >= MIN_SAMPLE ? Math.round(s.p25) : null,
      p75: s && s.n >= MIN_SAMPLE ? Math.round(s.p75) : null,
      avgDaysOnMarket: gone.length >= MIN_SAMPLE ? Math.round(gone.reduce((a, l) => a + (Date.parse(l.lastSeen) - Date.parse(l.firstSeen)) / 864e5, 0) / gone.length) : null,
      stockChangePct: prev && prev.activeCount ? (act.length - prev.activeCount) / prev.activeCount : null,
    });
  }
  writeJson("data/village-stats.json", rows.sort((a, b) => (a.period + a.village < b.period + b.village ? -1 : 1)));
}
