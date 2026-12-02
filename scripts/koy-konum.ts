/**
 * Köy konumları ve sınırları (OpenStreetMap / Nominatim):  npm run koy-konum
 *
 * - data/villages.json'daki her köy için "{Ad} Mahallesi, Kandıra, Kocaeli" aranır.
 * - Bulunursa lat/lon gerçek merkezle değişir (`approx: false`), sınır poligonu data/village-boundaries.json'a yazılır.
 * - Nominatim kullanım kuralı: saniyede en fazla 1 istek, tanımlayıcı User-Agent. Sonuçlar önbelleğe alınır.
 * - Veri © OpenStreetMap katkıcıları (ODbL).
 *
 * Seçenek: --yeniden  önbelleği yok sayıp hepsini tekrar sorgular.
 */
import { args, readJson, sleep, writeJson } from "./lib/files";
import { USER_AGENT } from "./lib/http";
import { normalizeVillage } from "../src/lib/text";
import type { Village } from "../src/lib/types";

type Hit = { lat: string; lon: string; name: string; display_name: string; addresstype?: string; geojson?: { type: string; coordinates: unknown } };
type Cache = Record<string, { lat: number; lon: number; osmName: string; geometry: { type: string; coordinates: unknown } | null } | null>;

const a = args();
const district = readJson<any[]>("config/districts.json", [])[0];
const villages = readJson<Village[]>("data/villages.json", []);
const cache = a.yeniden ? {} : readJson<Cache>("data/cache/osm-koyler.json", {});

async function search(q: string): Promise<Hit[]> {
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
    q, format: "jsonv2", countrycodes: "tr", limit: "5", polygon_geojson: "1", polygon_threshold: "0.0004",
  })}`;
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "user-agent": USER_AGENT, "accept-language": "tr" } });
    if (res.ok) return (await res.json()) as Hit[];
    if (i >= 4 || (res.status !== 503 && res.status !== 429)) throw new Error(`Nominatim ${res.status}`);
    await sleep(5000 * (i + 1)); // yoğunlukta geri çekil
  }
}

function pick(hits: Hit[], v: Village): Hit | null {
  const inDistrict = hits.filter((h) => h.display_name.includes(district.ilce) && h.display_name.includes(district.il));
  const names = [v.name, v.tkgmName ?? "", ...v.emlakjetNames].filter(Boolean).map(normalizeVillage);
  return (
    inDistrict.find((h) => names.includes(normalizeVillage(h.name.replace(/\s*Mahallesi$/i, "")))) ??
    inDistrict.find((h) => h.addresstype === "village" || h.addresstype === "neighbourhood") ??
    inDistrict[0] ??
    null
  );
}

async function main() {
  let found = 0;
  const missing: string[] = [];
  for (const v of villages) {
    if (!(v.slug in cache)) {
      let hit: Hit | null = null;
      for (const q of [`${v.name} Mahallesi, ${district.ilce}, ${district.il}`, `${v.name}, ${district.ilce}, ${district.il}`]) {
        hit = pick(await search(q), v);
        await sleep(1600);
        if (hit) break;
      }
      cache[v.slug] = hit
        ? { lat: +(+hit.lat).toFixed(5), lon: +(+hit.lon).toFixed(5), osmName: hit.name, geometry: hit.geojson && /Polygon/.test(hit.geojson.type) ? hit.geojson : null }
        : null;
      process.stdout.write(hit ? "." : "x");
      writeJson("data/cache/osm-koyler.json", cache, false); // yarıda kalırsa kaldığı yerden devam
    }
    const c = cache[v.slug];
    if (c) {
      v.lat = c.lat;
      v.lon = c.lon;
      v.approx = false;
      found++;
    } else missing.push(v.name);
  }
  console.log();
  writeJson("data/cache/osm-koyler.json", cache, false);
  writeJson("data/villages.json", villages);
  // Sınırlar: köy slug → GeoJSON geometri
  const boundaries = Object.fromEntries(Object.entries(cache).filter(([, c]) => c?.geometry).map(([slug, c]) => [slug, c!.geometry]));
  writeJson("data/village-boundaries.json", boundaries, false);
  console.log(`✓ ${found}/${villages.length} köyün gerçek konumu, ${Object.keys(boundaries).length} köy sınırı.`);
  if (missing.length) console.log(`! Bulunamayan: ${missing.join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
