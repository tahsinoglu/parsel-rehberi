/** Veri hattı birim testleri: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseListPage } from "../emlakjet-list";
import { parseDetail } from "../emlakjet-detail";
import { mergeScan, type Seen } from "../snapshot";
import { parseAdminList, trNumber } from "../tkgm";
import { normalizeVillage, villageKeys, slugify } from "../../src/lib/text";
import { cleanPpm2, bandFor } from "../../src/lib/stats";
import { evaluate } from "../../src/lib/rules-engine";
import YAML from "yaml";
import fs from "node:fs";

const LIST_HTML = `
<section>
 <article><h3><a href="/ilan/kocaeli-kandira-nasuhlar-satilik-tarla-18512277">Nasuhlar'da müstakil tarla</a></h3>
  <p>Kandıra, Nasuhlar Mahallesi</p><p>7.616 m² · 282 TL/m² · 03.08.2026</p><div><span>2.145.000 ₺</span></div></article>
 <article><h3><a href="/ilan/kocaeli-kandira-kocakaymas-satilik-tarla-18799102">Kocakaymas tarla</a></h3>
  <p>Kandıra, Kocakaymas Mahallesi</p><p>899 m² · 834 TL/m² · 01.12.2026</p><div><b>750.000 ₺</b></div></article>
 <article><span>Sponsorlu</span><h3><a href="/ilan/reklam-1">Reklam</a></h3><p>Kandıra, X Mahallesi</p></article>
 <article><h3><a href="/ilan/kocaeli-kandira-nasuhlar-satilik-tarla-18512277">tekrar</a></h3><p>Kandıra, Nasuhlar Mahallesi</p><p>7.616 m² · 282 TL/m² · 03.08.2026</p><span>2.145.000 ₺</span></article>
</section>`;

test("liste sayfası ayrıştırma", () => {
  const r = parseListPage(LIST_HTML, "tarla");
  const ids = r.map((x) => x.sourceId);
  assert.ok(ids.includes("18512277") && ids.includes("18799102"));
  assert.ok(!r.some((x) => x.path.includes("reklam")), "sponsorlu atlanır");
  const n = r.find((x) => x.sourceId === "18512277")!;
  assert.equal(n.villageRaw, "Nasuhlar");
  assert.equal(n.areaM2, 7616);
  assert.equal(n.priceTry, 2145000);
  assert.equal(n.listingDate, "2026-08-03");
});

test("liste: güncel kart yapısı (etiket, özellik, kimden, Benzer İlanlar)", () => {
  const html = `<main><article data-listing-id="18333730"><a href="/ilan/x-18333730"><div><span class="property-card-badge-pill">YOLA YAKIN</span></div></a>
  <button data-agent-type="corporate">Danışmanı Ara</button>
  <h3><a href="/ilan/kandira-nasuhlar-da-resmi-yollu-7-6-donum-satilik-tarla-18333730">Nasuhlar tarla</a></h3>
  <p>Kandıra, Nasuhlar Mahallesi</p><p>7616 m²<span> · </span>Parselli, Sanayi Elektriği<span> · </span>282/m²<span> · </span><time>31.10.2025</time></p>
  <div><span>2.145.000 ₺</span></div></article>
  <h2>Benzer İlanlar</h2>
  <article data-listing-id="1"><h3><a href="/ilan/baska-koy-1">x</a></h3><p>Kandıra, Sepetçi Mahallesi</p><p>100 m² · 1/m² · 01.12.2026</p><span>1 ₺</span></article></main>`;
  const r = parseListPage(html, "tarla");
  assert.equal(r.length, 1, "Benzer İlanlar alınmaz");
  assert.deepEqual(r[0].features, ["Parselli", "Sanayi Elektriği"]);
  assert.deepEqual(r[0].labels, ["YOLA YAKIN"]);
  assert.equal(r[0].kimden, "emlakci");
  assert.equal(r[0].areaM2, 7616);
  assert.equal(r[0].listingDate, "2025-10-31");
});

test("detay JSON-LD ayrıştırma", () => {
  const html = `<script type="application/ld+json">{"additionalProperty":[{"name":"Ada","value":"153"},{"name":"Parsel","value":"378"},{"name":"Tapu Durumu","value":"Hisseli Tapu"},{"name":"İmar Durumu","value":"Tarla"}]}</script>`;
  assert.deepEqual(parseDetail(html), { ada: "153", parsel: "378", tapu: "hisseli", imar: "Tarla" });
  assert.equal(parseDetail(`"name":"Tapu Durumu","value":"Müstakil Tapulu"`).tapu, "mustakil");
});

test("köy adı eşleştirme", () => {
  assert.ok(villageKeys("Kocakaymas").includes(normalizeVillage("Kocakaymaz")));
  assert.equal(normalizeVillage("Bağırganlı"), normalizeVillage("Bağirganli"));
  assert.equal(slugify("Kaymaz Erikli"), "kaymaz-erikli");
  assert.equal(slugify("Üğümce"), "ugumce");
});

test("TKGM yanıtları", () => {
  assert.equal(trNumber("7.616,42"), 7616.42);
  assert.deepEqual(parseAdminList({ features: [{ properties: { id: 144624, text: "NASUHLAR" } }] }), [{ id: 144624, name: "NASUHLAR" }]);
  assert.deepEqual(parseAdminList([{ id: 626, text: "KANDIRA" }]), [{ id: 626, name: "KANDIRA" }]);
});

test("aykırı değer ayıklama", () => {
  assert.deepEqual(cleanPpm2([1, 900, 1000, 1100]), [900, 1000, 1100]);
  assert.ok(!cleanPpm2([1200, 1300, 1324, 1400, 49632]).includes(49632));
  assert.equal(bandFor(282, 740), "ucuz");
  assert.equal(bandFor(1000, 900), "ortalama");
  assert.equal(bandFor(2000, 1000), "pahali");
});

const base = (id: string, at: string, price: number): Seen => ({
  id, source: "emlakjet", sourceId: id.slice(3), url: "", title: "", village: "nasuhlar", category: "tarla", areaM2: 7616, priceTry: price,
  listingDate: at, tapu: "mustakil", features: [], labels: [], kimden: "emlakci", imar: "Tarla", ada: "111", parsel: "2", parcelKey: "144624-111-2", flags: [], seenAt: at,
});

test("geçmiş: yeni, fiyat düşüşü, ilandan kalkma, yeniden ilana çıkma", () => {
  let { listings, report } = mergeScan([], [base("ej-1", "2025-10-31", 2145000)], "2025-10-31", ["tarla"]);
  assert.deepEqual(report.yeni, ["ej-1"]);
  ({ listings, report } = mergeScan(listings, [base("ej-1", "2025-11-07", 2000000)], "2025-11-07", ["tarla"]));
  assert.deepEqual(report.fiyatDustu, ["ej-1"]);
  ({ listings, report } = mergeScan(listings, [], "2025-11-14", ["tarla"]));
  assert.equal(listings[0].active, true, "1 tarama kaçırmak kalkma sayılmaz");
  ({ listings, report } = mergeScan(listings, [], "2025-11-21", ["tarla"]));
  assert.deepEqual(report.kalkti, ["ej-1"]);
  ({ listings, report } = mergeScan(listings, [base("ej-2", "2026-08-03", 2145000)], "2026-08-03", ["tarla"]));
  assert.deepEqual(report.yenidenCikti, ["ej-2"]);
});

test("kural motoru: doğrulanmamış eşik 'hayır' demez", () => {
  const rs = YAML.parse(fs.readFileSync("config/rules.yaml", "utf8"));
  const r = evaluate(rs, { nitelik: "tarla", alan: 300, tapu: "mustakil", yerlesik: "hayir" });
  const ifraz = r.find((x) => x.key === "ifraz")!;
  assert.equal(ifraz.sonuc, "belirsiz");
  assert.ok(r.every((x) => x.dogrulandi === false));
  assert.equal(r.find((x) => x.key === "konteyner")!.sonuc, "izne_bagli");
});
