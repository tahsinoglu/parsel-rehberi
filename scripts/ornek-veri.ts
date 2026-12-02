/**
 * ÖRNEK VERİ ÜRETİCİ (yalnızca geliştirme için)
 *
 * seed/village_stats_2026-12-02.json'daki gerçek köy özetlerinden (ilan sayısı, medyan, min, maks)
 * tekrarlanabilir ÖRNEK ilanlar üretir. Böylece ilk gerçek tarama yapılmadan da köy sayfaları ve listeler dolu görünür.
 *
 * - Üretilen her ilan `ornek: true` işaretlidir; sitede "Örnek veri" şeridi görünür.
 * - Örnek ilanlara ada/parsel ve parsel çizimi ÜRETİLMEZ (haritada yanıltıcı olmasın).
 * - Köy konumları data/cache/osm-koyler.json'dan (npm run koy-konum, OpenStreetMap) gelir; yoksa yaklaşık ızgara.
 * - Şartnamedeki bilinen 3 ilanın (Nasuhlar 111/2, Kocakaymaz 153/378, Sepetçi 117/114) rakamları ve ada/parselleri
 *   gerçektir; parsel sınırları ilk TKGM taramasında gelir.
 * - İlk `npm run tara` bu dosyaları gerçek veriyle değiştirir.
 *
 * Çalıştırma: npm run ornek-veri
 */
import { readJson, writeJson } from "./lib/files";
import { mulberry32, hashStr } from "./lib/rng";
import { offset } from "./lib/geo";
import { slugify } from "../src/lib/text";
import type { Listing, Parcel, Village, DataMeta } from "../src/lib/types";

const SCAN_DATE = "2026-12-02";
const seed = readJson<[string, number, number, number, number][]>("seed/village_stats_2026-12-02.json", []);
const district = readJson<any[]>("config/districts.json", [])[0];
const aliases = readJson<Record<string, string>>("config/village-aliases.json", {});
const known: Record<string, number> = district.tkgmKnownVillages;

// Emlakjet'te yanlış yazılan köylerin görünen adı
const DISPLAY: Record<string, string> = { Kocakaymas: "Kocakaymaz" };

const rnd = mulberry32(20261202);

// --- Köyler: yaklaşık konumlar (Kandıra kara alanı içinde, düzenli + sarsılmış ızgara) ---
const [minX, minY, maxX, maxY] = [29.93, 40.995, 30.41, 41.165];
const cells: [number, number][] = [];
const cols = 13, rows = 8;
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const x = minX + ((c + 0.5 + (r % 2) * 0.5) / cols) * (maxX - minX);
    const y = minY + ((r + 0.5) / rows) * (maxY - minY);
    // elips içinde kalsın
    const nx = (x - (minX + maxX) / 2) / ((maxX - minX) / 2);
    const ny = (y - (minY + maxY) / 2) / ((maxY - minY) / 2);
    if (nx * nx + ny * ny <= 1.08) cells.push([x, y]);
  }
}
// sırayı karıştır
for (let i = cells.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [cells[i], cells[j]] = [cells[j], cells[i]];
}

const osm = readJson<Record<string, { lat: number; lon: number } | null>>("data/cache/osm-koyler.json", {});
// Önbellek yoksa mevcut data/villages.json'daki gerçek (approx: false) konumlar kullanılır
for (const v of readJson<Village[]>("data/villages.json", [])) if (!v.approx && !osm[v.slug]) osm[v.slug] = { lat: v.lat, lon: v.lon };
const villages: Village[] = seed.map(([ejName], i) => {
  const name = DISPLAY[ejName] ?? ejName;
  const real = osm[slugify(name)];
  const tkgmName = aliases[ejName] ?? (known[name] ? name : null);
  const cell = cells[i % cells.length];
  return {
    slug: slugify(name),
    name,
    district: "kandira",
    emlakjetNames: [ejName],
    tkgmName,
    tkgmId: known[tkgmName ?? name] ?? null,
    lon: real ? real.lon : +(cell[0] + (rnd() - 0.5) * 0.012).toFixed(5),
    lat: real ? real.lat : +(cell[1] + (rnd() - 0.5) * 0.008).toFixed(5),
    approx: !real,
  };
});

// --- Parsel geometrisi yardımcıları ---
const parcels = new Map<string, Parcel>();
const NITELIK = ["Tarla", "Tarla", "Tarla", "Bahçe", "Fındık Bahçesi", "Ham Toprak", "Tarla", "Zeytinlik"];
const MEVKII = ["Köy içi", "Dere boyu", "Çamlık", "Yukarı tarla", "Kayalık", "Harman yeri", "Pınarbaşı", "Kirazlık"];

function rectRing(lon: number, lat: number, w: number, h: number, rot: number): number[][] {
  const pts: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const ring = pts.map(([x, y]) => {
    const rx = x * Math.cos(rot) - y * Math.sin(rot);
    const ry = x * Math.sin(rot) + y * Math.cos(rot);
    const [a, b] = offset(lon, lat, rx, ry);
    return [+a.toFixed(6), +b.toFixed(6)];
  });
  ring.push(ring[0]);
  return ring;
}

let mahalleSeq = 990000;
const mahalleIdOf = new Map<string, number>();
function mahalleId(v: Village) {
  if (v.tkgmId) return v.tkgmId;
  if (!mahalleIdOf.has(v.slug)) mahalleIdOf.set(v.slug, ++mahalleSeq);
  return mahalleIdOf.get(v.slug)!;
}

/** Ana parsel + komşuları üretir, ana parselin anahtarını döner. */
function makeParcelCluster(v: Village, ada: string, parsel: string, area: number, cx: number, cy: number, neighborCount: number, r: () => number, nitelik = "Tarla"): string {
  const aspect = 1.2 + r() * 1.8;
  const w = Math.sqrt(area / aspect);
  const h = area / w;
  const rot = (r() - 0.5) * 0.9;
  const mid = mahalleId(v);
  const key = `${mid}-${ada}-${parsel}`;
  const neighborKeys: string[] = [];
  // Komşular: dört kenara bitişik dikdörtgenler
  const sides = [
    [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h], [w, -h], [-w, h],
  ];
  for (let i = 0; i < neighborCount && i < sides.length; i++) {
    const [sx, sy] = sides[i];
    const nw = sx ? w * (0.7 + r() * 0.8) : w;
    const nh = sy ? h * (0.7 + r() * 0.8) : h;
    const dx = sx ? Math.sign(sx) * (w / 2 + nw / 2) : 0;
    const dy = sy ? Math.sign(sy) * (h / 2 + nh / 2) : 0;
    const rx = dx * Math.cos(rot) - dy * Math.sin(rot);
    const ry = dx * Math.sin(rot) + dy * Math.cos(rot);
    const [nlon, nlat] = offset(cx, cy, rx, ry);
    const np = String(Number(parsel) + i + 1 + Math.floor(r() * 3));
    const nkey = `${mid}-${ada}-${np}`;
    if (parcels.has(nkey)) continue;
    const ring = rectRing(nlon, nlat, nw, nh, rot);
    parcels.set(nkey, {
      key: nkey, mahalleId: mid, village: v.slug, ada, parsel: np,
      areaM2: Math.round(nw * nh * 100) / 100,
      nitelik: NITELIK[Math.floor(r() * NITELIK.length)],
      mevkii: MEVKII[Math.floor(r() * MEVKII.length)],
      pafta: `F${20 + Math.floor(r() * 10)}-c-${10 + Math.floor(r() * 9)}`,
      coordinates: [ring], vertexCount: 4, neighbors: [], fetchedAt: SCAN_DATE, ornek: true,
    });
    neighborKeys.push(nkey);
  }
  parcels.set(key, {
    key, mahalleId: mid, village: v.slug, ada, parsel,
    areaM2: Math.round(area * 100) / 100 + (r() < 0.6 ? Math.round(r() * 90) / 100 : 0),
    nitelik, mevkii: MEVKII[Math.floor(r() * MEVKII.length)],
    pafta: `F${20 + Math.floor(r() * 10)}-c-${10 + Math.floor(r() * 9)}`,
    coordinates: [rectRing(cx, cy, w, h, rot)], vertexCount: 4, neighbors: neighborKeys, fetchedAt: SCAN_DATE, ornek: true,
  });
  return key;
}

function addDays(iso: string, d: number) {
  return new Date(Date.parse(iso + "T12:00:00Z") + d * 86400000).toISOString().slice(0, 10);
}

/** min → medyan → maks parça doğrusal dağılımın q yüzdeliği */
function pw(q: number, lo: number, med: number, hi: number) {
  return q < 0.5 ? lo + (med - lo) * (q / 0.5) : med + (hi - med) * ((q - 0.5) / 0.5);
}

const listings: Listing[] = [];
let ejSeq = 18_700_000;

seed.forEach(([ejName, count, med, mn, mx], vi) => {
  const v = villages[vi];
  const r = mulberry32(hashStr(v.slug));
  const lo = Math.max(mn, 50, med / 4);
  const hi = Math.min(mx, med * 4);
  for (let i = 0; i < count; i++) {
    const q = count === 1 ? 0.5 : (i + 0.15 + r() * 0.7) / count;
    const p2 = Math.max(60, Math.round(pw(q, lo, med, hi)));
    const hisseli = r() < 0.2;
    const area = Math.round(Math.exp(Math.log(600) + r() * (Math.log(hisseli ? 20000 : 12000) - Math.log(600))));
    const price = Math.round((p2 * area) / 5000) * 5000 || p2 * area;
    const ageDays = Math.floor(Math.pow(r(), 1.6) * 430);
    const firstSeen = addDays(SCAN_DATE, -ageDays);
    const hasParcel = (r(), false); // örnek ilanlara ada/parsel üretilmez
    const ada = hasParcel ? String(100 + Math.floor(r() * 120)) : null;
    const parsel = hasParcel ? String(1 + Math.floor(r() * 400)) : null;
    const ang = r() * Math.PI * 2;
    const dist = 180 + r() * 900;
    const [cx, cy] = offset(v.lon, v.lat, Math.cos(ang) * dist, Math.sin(ang) * dist);
    const parcelArea = hisseli ? area * (1.6 + r() * 3) : area;
    void parcelArea; void cx; void cy;
    const parcelKey: string | null = null;
    const id = ++ejSeq;
    const history: Listing["history"] = [{ at: firstSeen, price }];
    const events: Listing["events"] = [{ type: "yeni", at: firstSeen }];
    let current = price;
    if (ageDays > 40 && r() < 0.18) {
      const dropAt = addDays(firstSeen, Math.floor(ageDays * (0.4 + r() * 0.55)));
      const old = Math.round((price * (1.08 + r() * 0.17)) / 5000) * 5000;
      history[0] = { at: firstSeen, price: old };
      history.push({ at: dropAt, price });
      events.push({ type: "fiyat_dustu", at: dropAt, oldPrice: old, newPrice: price });
      current = price;
    }
    const flags: string[] = [];
    if (hisseli) flags.push("hisseli");
    listings.push({
      id: `ej-${id}`,
      source: "emlakjet",
      sourceId: String(id),
      url: `https://www.emlakjet.com/satilik-tarla/kocaeli-kandira`,
      title: `${v.name} köyünde ${area.toLocaleString("tr-TR")} m² ${hisseli ? "hisseli " : ""}tarla`,
      village: v.slug,
      category: "tarla",
      areaM2: area,
      priceTry: current,
      listingDate: history[history.length - 1].at,
      tapu: hisseli ? "hisseli" : r() < 0.9 ? "mustakil" : null,
      imar: "Tarla",
      ada, parsel, parcelKey,
      firstSeen, lastSeen: SCAN_DATE, active: true, flags, history, events,
      detailFetchedAt: SCAN_DATE,
      features: ["Yolu Açılmış", "Elektrik Hattı", "Su Hattı", "Parselli", "Sondaj Kuyusu", "İfrazlı"].filter(() => r() < 0.22),
      labels: [r() < 0.28 ? "TAKASLI" : "", r() < 0.12 ? "YOLA YAKIN" : ""].filter(Boolean),
      kimden: r() < 0.86 ? "emlakci" : "sahibi",
      ornek: true,
    });
  }
});

// --- Şartnamedeki bilinen ilanlar (rakamlar gerçek, geometri örnek) ---
function replaceFirstInVillage(slug: string, l: Partial<Listing> & { areaM2: number; priceTry: number }) {
  const idx = listings.findIndex((x) => x.village === slug && !x.flags.includes("sabit"));
  const base = listings[idx];
  // eski parsel kümesini kaldırmaya gerek yok; yeni anahtar atanır
  listings[idx] = { ...base, ...l, flags: [...(l.flags ?? []), "sabit"] } as Listing;
  return listings[idx];
}
const V = (slug: string) => villages.find((v) => v.slug === slug)!;

{
  const v = V("nasuhlar");
  const r = mulberry32(111002);
  const [cx, cy] = offset(v.lon, v.lat, 420, -260);
  void r; void cx; void cy;
  const key = `${v.tkgmId}-111-2`;
  const cur = replaceFirstInVillage("nasuhlar", {
    id: "ej-18512277", sourceId: "18512277", title: "Nasuhlar'da 7.616 m² müstakil tapulu tarla",
    areaM2: 7616, priceTry: 2_145_000, listingDate: "2026-08-03", tapu: "mustakil", imar: "Tarla",
    ada: "111", parsel: "2", parcelKey: key, firstSeen: "2026-08-03", lastSeen: SCAN_DATE, active: true,
    history: [{ at: "2026-08-03", price: 2_145_000 }],
    events: [{ type: "yeniden_ilana_cikti", at: "2026-08-03" }],
    ornek: false,
  });
  listings.push({
    ...cur, id: "ej-17633410", sourceId: "17633410", listingDate: "2025-10-31", firstSeen: "2025-10-31", lastSeen: "2026-07-20",
    active: false, history: [{ at: "2025-10-31", price: 2_145_000 }],
    events: [{ type: "yeni", at: "2025-10-31" }, { type: "ilandan_kalkti", at: "2026-07-20" }], flags: ["sabit"],
  });
}
{
  const v = V("kocakaymaz");
  const r = mulberry32(153378);
  const [cx, cy] = offset(v.lon, v.lat, -300, 340);
  void r; void cx; void cy;
  const key = `${v.tkgmId}-153-378`;
  replaceFirstInVillage("kocakaymaz", {
    id: "ej-18799102", sourceId: "18799102", title: "Kocakaymaz'da 899 m² tarla",
    areaM2: 899, priceTry: 750_000, listingDate: "2026-12-01", tapu: "mustakil", imar: "Tarla",
    ada: "153", parsel: "378", parcelKey: key, firstSeen: "2026-12-01", lastSeen: SCAN_DATE, active: true,
    history: [{ at: "2026-12-01", price: 750_000 }], events: [{ type: "yeni", at: "2026-12-01" }], ornek: false,
  });
}
{
  const v = V("sepetci");
  const r = mulberry32(117114);
  const [cx, cy] = offset(v.lon, v.lat, 260, 300);
  void r; void cx; void cy;
  const key = `${v.tkgmId}-117-114`;
  replaceFirstInVillage("sepetci", {
    id: "ej-18799233", sourceId: "18799233", title: "Sepetçi'de 2.528 m² tarla",
    areaM2: 2528, priceTry: 2_150_000, listingDate: "2026-12-01", tapu: "mustakil", imar: "Tarla",
    ada: "117", parsel: "114", parcelKey: key, firstSeen: "2026-12-01", lastSeen: SCAN_DATE, active: true,
    history: [{ at: "2026-12-01", price: 2_150_000 }], events: [{ type: "yeni", at: "2026-12-01" }], ornek: false,
  });
}

// Kullanılmayan parsel kümelerini temizle (ilanlara ya da komşulara bağlı olmayanlar)
const used = new Set<string>();
for (const l of listings) if (l.parcelKey) {
  used.add(l.parcelKey);
  for (const n of parcels.get(l.parcelKey)?.neighbors ?? []) used.add(n);
}
for (const k of [...parcels.keys()]) if (!used.has(k)) parcels.delete(k);

const meta: DataMeta = {
  mode: "ornek",
  lastScan: SCAN_DATE,
  scans: [SCAN_DATE],
  district: "kandira",
  note: "Örnek veri: köy özetleri 2 Aralık 2026 taramasından, ilanlar bu özetlerden üretildi. Parsel çizimi yok.",
};

writeJson("data/villages.json", villages);
writeJson("data/listings.json", listings, false);
writeJson("data/parcels.json", [], false);
writeJson("data/village-stats.json", []);
writeJson("data/meta.json", meta);
console.log(`Örnek veri: ${villages.length} köy (${villages.filter((v) => !v.approx).length} gerçek konum), ${listings.length} ilan.`);
