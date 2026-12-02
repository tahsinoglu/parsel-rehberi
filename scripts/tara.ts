/**
 * Haftalık tarama — tek komut:  npm run tara -- --ilce=kandira
 *
 * Seçenekler:
 *   --kategori=tarla,bag-bahce   yalnızca bu kategoriler (varsayılan: config/categories.json'daki tümü)
 *   --tkgm-limit=300             TKGM istek bütçesi
 *   --detay-limit=400            en fazla kaç ilan detayı açılsın
 *   --tkgm=hayir                 TKGM adımını atla
 *
 * Çıktılar: data/*.json, data/snapshots/{tarih}.json, reports/tara-{tarih}.md
 */
import { args, jitter, readJson, today, writeJson, writeText } from "./lib/files";
import { requests } from "./lib/http";
import { scanCategory, type RawListing } from "./emlakjet-list";
import { fetchDetail } from "./emlakjet-detail";
import { Budget, BudgetExhausted, ParcelStore, fillNeighbors, getParcel, mahalleFeatures } from "./tkgm";
import { mergeScan, updateVillageStats, writeSnapshot, type Seen } from "./snapshot";
import { slugify, villageKeys, trUpperFirst } from "../src/lib/text";
import type { CategoryKey, DataMeta, Listing, Village } from "../src/lib/types";

const a = args();
const ilce = a.ilce ?? "kandira";
const district = readJson<any[]>("config/districts.json", []).find((d) => d.slug === ilce);
if (!district) throw new Error(`config/districts.json içinde "${ilce}" yok`);
const allCats = readJson<{ key: CategoryKey; emlakjet: string }[]>("config/categories.json", []);
const cats = a.kategori ? allCats.filter((c) => a.kategori.split(",").includes(c.key)) : allCats;
const aliases = readJson<Record<string, string>>("config/village-aliases.json", {});
const scanDate = today();
const log = (s: string) => console.log(s);
const t0 = Date.now();

function titleCaseTr(s: string) {
  return s.toLocaleLowerCase("tr-TR").split(/\s+/).map(trUpperFirst).join(" ");
}

async function main() {
  log(`\n▶ Parsel Rehberi taraması · ${district.ilce} · ${scanDate}`);
  const meta = readJson<DataMeta>("data/meta.json", { mode: "canli", lastScan: "", scans: [], district: ilce });
  const firstReal = meta.mode === "ornek";
  if (firstReal) log("  Örnek veri bulundu: ilk gerçek taramada ilanlar ve parseller sıfırdan oluşturulacak.");
  let villages = readJson<Village[]>("data/villages.json", []);
  let listings = firstReal ? [] : readJson<Listing[]>("data/listings.json", []);
  const budget = new Budget(Number(a["tkgm-limit"] ?? 300));
  const useTkgm = a.tkgm !== "hayir";
  const errors: string[] = [];
  let tkgmBoundaries: { id: number; name: string; geometry: { type: string; coordinates: number[][][] } }[] = [];

  // 1) Mahalle listesi (TKGM) → köy kayıtları
  if (useTkgm) {
    try {
      const mah = await mahalleFeatures(district.tkgmIlceId, budget);
      log(`  TKGM: ${mah.length} mahalle`);
      tkgmBoundaries = mah;
      const byTkgm = new Map(villages.filter((v) => v.tkgmId).map((v) => [v.tkgmId!, v]));
      const byKey = new Map<string, Village>();
      for (const v of villages) for (const k of [...villageKeys(v.name), ...v.emlakjetNames.flatMap(villageKeys)]) byKey.set(k, v);
      for (const m of mah) {
        const existing = byTkgm.get(m.id) ?? villageKeys(m.name).map((k) => byKey.get(k)).find(Boolean);
        if (existing) { existing.tkgmId = m.id; existing.tkgmName = m.name; continue; }
        const viaAlias = Object.entries(aliases).find(([, tk]) => villageKeys(tk).includes(villageKeys(m.name)[0]));
        const aliased = viaAlias ? villageKeys(viaAlias[0]).map((k) => byKey.get(k)).find(Boolean) : undefined;
        if (aliased) { aliased.tkgmId = m.id; aliased.tkgmName = m.name; continue; }
        const name = titleCaseTr(m.name);
        villages.push({ slug: slugify(name), name, district: ilce, emlakjetNames: [], tkgmName: m.name, tkgmId: m.id, lat: district.center[1], lon: district.center[0], approx: true });
      }
    } catch (e) {
      errors.push(`TKGM mahalle listesi alınamadı: ${(e as Error).message}`);
    }
  }

  // Köy eşleştirme tablosu
  const lookup = new Map<string, Village>();
  for (const v of villages) for (const n of [v.name, v.tkgmName ?? "", ...v.emlakjetNames]) for (const k of villageKeys(n)) if (k) lookup.set(k, v);
  for (const [ej, tk] of Object.entries(aliases)) {
    if (ej.startsWith("_")) continue;
    const v = villageKeys(tk).map((k) => lookup.get(k)).find(Boolean);
    if (v) for (const k of villageKeys(ej)) lookup.set(k, v);
  }
  const unmatched = new Map<string, number>();
  function matchVillage(raw: string): Village {
    const v = villageKeys(raw).map((k) => lookup.get(k)).find(Boolean);
    if (v) {
      if (!v.emlakjetNames.includes(raw)) v.emlakjetNames.push(raw);
      return v;
    }
    unmatched.set(raw, (unmatched.get(raw) ?? 0) + 1);
    const nv: Village = { slug: slugify(raw), name: raw, district: ilce, emlakjetNames: [raw], tkgmName: null, tkgmId: null, lat: district.center[1], lon: district.center[0], approx: true };
    villages.push(nv);
    for (const k of villageKeys(raw)) lookup.set(k, nv);
    return nv;
  }

  // 2) Liste taraması
  const raws: RawListing[] = [];
  for (const c of cats) {
    try {
      const r = await scanCategory({ emlakjetSlug: c.emlakjet, districtSlug: district.emlakjetSlug, categoryKey: c.key, ilceName: district.ilce, log });
      log(`  ${c.key}: ${r.length} ilan`);
      raws.push(...r);
    } catch (e) {
      errors.push(`Liste taraması (${c.key}) hata: ${(e as Error).message}`);
    }
  }
  // Emlakjet'in "arsa" listesi tarla ve bağ-bahçeyi de içerir: aynı ilan için ilk (daha özel) kategori kalır
  const firstById = new Map<string, RawListing>();
  for (const r of raws) if (!firstById.has(r.sourceId)) firstById.set(r.sourceId, r);
  raws.splice(0, raws.length, ...firstById.values());
  const bad = raws.filter((r) => !r.villageRaw || !r.areaM2 || !r.priceTry);
  const good = raws.filter((r) => r.villageRaw && r.areaM2 && r.priceTry);

  // 3) Detay (yalnızca yeni ve 30 günden eski detaylar)
  const prevById = new Map(listings.map((l) => [l.id, l]));
  const detailLimit = Number(a["detay-limit"] ?? 400);
  let detailCount = 0;
  const seen: Seen[] = [];
  for (const r of good) {
    const id = `ej-${r.sourceId}`;
    const v = matchVillage(r.villageRaw!);
    const prev = prevById.get(id);
    let det = prev ? { ada: prev.ada, parsel: prev.parsel, tapu: prev.tapu, imar: prev.imar } : null;
    const stale = !prev?.detailFetchedAt || Date.now() - Date.parse(prev.detailFetchedAt) > 30 * 864e5;
    let detailFetchedAt = prev?.detailFetchedAt ?? null;
    if (stale && detailCount < detailLimit) {
      try {
        await jitter(400, 800);
        det = (await fetchDetail(r.path)) ?? det;
        detailFetchedAt = scanDate;
        detailCount++;
      } catch (e) {
        errors.push(`Detay alınamadı ${r.path}: ${(e as Error).message}`);
      }
    }
    seen.push({
      id, source: "emlakjet", sourceId: r.sourceId, url: `https://www.emlakjet.com${r.path}`, title: r.title, village: v.slug, category: r.category as CategoryKey,
      areaM2: r.areaM2!, priceTry: r.priceTry!, listingDate: r.listingDate ?? scanDate, tapu: det?.tapu ?? null, imar: det?.imar ?? null,
      ada: det?.ada ?? null, parsel: det?.parsel ?? null, parcelKey: prev?.parcelKey ?? null, flags: prev?.flags.filter((f) => f !== "alan_uyumsuz") ?? [],
      features: r.features, labels: r.labels, kimden: r.kimden,
      detailFetchedAt, seenAt: scanDate,
    });
    if (detailCount && detailCount % 25 === 0) log(`  detay: ${detailCount}`);
  }
  log(`  Detay açılan ilan: ${detailCount}`);

  // 4) TKGM parsel eşleştirme
  const store = new ParcelStore();
  let matched = 0, withAP = 0, cacheHits = 0;
  const parcelFails: string[] = [];
  if (useTkgm) {
    try {
      for (const s of seen) {
        if (!s.ada || !s.parsel) continue;
        withAP++;
        const v = villages.find((x) => x.slug === s.village)!;
        if (!v.tkgmId) { parcelFails.push(`${v.name} ${s.ada}/${s.parsel} (köyün TKGM kimliği yok)`); continue; }
        const hit = store.fresh(`${v.tkgmId}-${s.ada}-${s.parsel}`);
        if (hit && hit !== "yok") cacheHits++;
        const p = await getParcel(store, v.slug, v.tkgmId, s.ada, s.parsel, budget);
        if (!p) { parcelFails.push(`${v.name} ${s.ada}/${s.parsel}`); continue; }
        s.parcelKey = p.key;
        matched++;
        // Alan doğrulama: müstakil tapuda fark > %10
        if (s.tapu !== "hisseli" && Math.abs(s.areaM2 - p.areaM2) / p.areaM2 > 0.1) s.flags = [...new Set([...s.flags, "alan_uyumsuz"])];
      }
      for (const s of seen) {
        if (!s.parcelKey) continue;
        const p = store.byKey.get(s.parcelKey);
        if (p && !p.neighbors.length) await fillNeighbors(store, p, budget);
      }
    } catch (e) {
      if (e instanceof BudgetExhausted) { log(`  ${e.message}; kalanlar bir sonraki çalıştırmada.`); errors.push(e.message); }
      else errors.push(`TKGM: ${(e as Error).message}`);
    }
    store.save();
  }

  // Parsel sınırı henüz alınamasa da ada/parseli bilinen ilanlara kalıcı anahtar ver (parsel sayfası + yeniden ilana çıkma tespiti)
  for (const s of seen) {
    if (s.parcelKey || !s.ada || !s.parsel) continue;
    const v = villages.find((x) => x.slug === s.village);
    if (v?.tkgmId) s.parcelKey = `${v.tkgmId}-${s.ada}-${s.parsel}`;
  }

  // 5) Geçmiş, olaylar, istatistik
  const { listings: merged, report } = mergeScan(listings, seen, scanDate, cats.map((c) => c.key));
  listings = merged;

  // Köy konumları: parsel merkezlerinin ortalaması (yaklaşık konumları düzeltir)
  for (const v of villages) {
    const ps = [...store.byKey.values()].filter((p) => p.village === v.slug);
    if (!ps.length || !v.approx) continue;
    const pts = ps.map((p) => p.coordinates[0][0]);
    v.lon = +(pts.reduce((s, p) => s + p[0], 0) / pts.length).toFixed(5);
    v.lat = +(pts.reduce((s, p) => s + p[1], 0) / pts.length).toFixed(5);
    v.approx = false;
  }
  villages = villages.filter((v, i, arr) => arr.findIndex((x) => x.slug === v.slug) === i);

  // Resmî köy sınırları (TKGM) ve sınırı olan yaklaşık konumlu köylerin merkezi
  if (tkgmBoundaries.length) {
    const prev = readJson<Record<string, unknown>>("data/village-boundaries.json", {});
    for (const m of tkgmBoundaries) {
      const v = villages.find((x) => x.tkgmId === m.id);
      if (!v || !m.geometry) continue;
      prev[v.slug] = m.geometry;
      if (v.approx) {
        const ring = (m.geometry.type === "Polygon" ? m.geometry.coordinates[0] : (m.geometry.coordinates as unknown as number[][][][])[0][0]) as number[][];
        v.lon = +(ring.reduce((a, p) => a + p[0], 0) / ring.length).toFixed(5);
        v.lat = +(ring.reduce((a, p) => a + p[1], 0) / ring.length).toFixed(5);
        v.approx = false;
      }
    }
    writeJson("data/village-boundaries.json", prev, false);
  }
  writeJson("data/villages.json", villages);
  writeJson("data/listings.json", listings, false);
  writeSnapshot(listings, scanDate);
  updateVillageStats(listings, scanDate);
  writeJson("data/unmatched-villages.json", [...unmatched.keys()]);
  writeJson("data/meta.json", { mode: "canli", lastScan: scanDate, scans: [...new Set([...(firstReal ? [] : meta.scans), scanDate])], district: ilce } satisfies DataMeta);

  // 6) Kontrol raporu
  const active = listings.filter((l) => l.active);
  const pct = withAP ? Math.round((matched / withAP) * 100) : 0;
  const md = `# Tarama raporu · ${district.ilce} · ${scanDate}

| | |
|---|---|
| Taranan kategori | ${cats.map((c) => c.key).join(", ")} |
| Listeden okunan ilan | ${raws.length} (eksik alanlı: ${bad.length}) |
| Aktif ilan | ${active.length} |
| Yeni | ${report.yeni.length} |
| Yeniden ilana çıkan | ${report.yenidenCikti.length} |
| Fiyatı düşen / artan | ${report.fiyatDustu.length} / ${report.fiyatArtti.length} |
| İlandan kalkan | ${report.kalkti.length} |
| Ada/parseli olan | ${withAP} |
| TKGM ile eşleşen | ${matched} (%${pct}) |
| TKGM önbellekten | ${cacheHits} |
| TKGM isteği (bu çalıştırma) | ${budget.used} / ${budget.max} |
| Toplam HTTP isteği | ${requests()} |
| Süre | ${Math.round((Date.now() - t0) / 1000)} sn |

## Eşleşmeyen köy adları (${unmatched.size})
${unmatched.size ? [...unmatched].map(([n, c]) => `- ${n} (${c} ilan) → \`config/village-aliases.json\``).join("\n") : "Yok."}

## TKGM'de bulunamayan parseller (${parcelFails.length})
${parcelFails.slice(0, 80).map((x) => `- ${x}`).join("\n") || "Yok."}

## Alanı uyumsuz ilanlar
${active.filter((l) => l.flags.includes("alan_uyumsuz")).map((l) => `- ${l.id} ${l.village} ${l.ada}/${l.parsel}: ilanda ${l.areaM2} m²`).join("\n") || "Yok."}

## Eksik alanlı kartlar (${bad.length})
${bad.slice(0, 30).map((b) => `- ${b.path} köy:${b.villageRaw ?? "?"} m²:${b.areaM2 ?? "?"} fiyat:${b.priceTry ?? "?"}`).join("\n") || "Yok."}

## Hatalar (${errors.length})
${errors.map((e) => `- ${e}`).join("\n") || "Yok."}
`;
  writeText(`reports/tara-${scanDate}.md`, md);
  log(`\n✓ Bitti. Rapor: reports/tara-${scanDate}.md`);
  log(`  Aktif ${active.length} · yeni ${report.yeni.length} · TKGM eşleşme %${pct} · eşleşmeyen köy ${unmatched.size} · hata ${errors.length}`);
}

main().catch((e) => {
  console.error("✗ Tarama durdu:", e);
  process.exit(1);
});
