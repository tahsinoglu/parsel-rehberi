/**
 * Haftalık bülten üretimi (şartname 3.5):  npm run bulten   [--gonder]
 *
 * Çıktılar:
 *   content/bulten/{yyyy-ww}.md         sitedeki bülten sayfası
 *   content/bulten/{yyyy-ww}-whatsapp.txt  WhatsApp kanalına kopyala-yapıştır
 *   public/og/bulten-{yyyy-ww}.png      1080×1350 Instagram görseli
 * --gonder: onaylı abonelere bülteni, eşleşen alarmlara yeni ilanları e-postayla gönderir (Supabase + Resend gerekir).
 */
import { ek } from "../src/lib/text";
import fs from "node:fs";
import { args, writeText, ROOT } from "./lib/files";
import { activeListings, allVillageStats, districtSummary, meta, weekly, type ListingView } from "../src/lib/data";
import { dateTr, durationTr, m2, num, ppm2, tl } from "../src/lib/format";
import { daysBetween } from "../src/lib/format";

const a = args();
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://parsel-rehberi.vercel.app";

function isoWeek(iso: string) {
  const d = new Date(iso + "T12:00:00Z");
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const w = 1 + Math.round(((d.getTime() - jan4.getTime()) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-${String(w).padStart(2, "0")}`;
}

const week = isoWeek(meta.lastScan);
const w = weekly(5);
const stats = allVillageStats("tarla").filter((s) => s.enough);
const dist = districtSummary("tarla");
const longest = w.uzun.slice(0, 3);
const cheapest = w.ucuz.slice(0, 3);
// Öne çıkan köy: bu hafta en çok yeni ilanı olan, yoksa en çok ilanı olan
const featured = [...stats].sort((x, y) => y.newThisWeek - x.newThisWeek || y.activeCount - x.activeCount)[0];

const link = (l: ListingView) => (l.parcelKey ? `${SITE}/parsel/${l.parcelKey}` : `${SITE}/harita?ilan=${l.id}`);
const line = (l: ListingView, extra: string) =>
  `- **${l.villageName}${l.ada ? ` ${l.ada}/${l.parsel}` : ""}** · ${m2(l.areaM2)} · ${tl(l.priceTry)} (${ppm2(l.ppm2)}) — ${extra} [Gör](${link(l)})`;

const md = `---
title: "Kandıra’da bu hafta: ${w.yeniCount} yeni tarla ilanı"
date: "${meta.lastScan}"
summary: "${w.yeniCount} yeni ilan, ${w.dusenCount} fiyat düşüşü. Öne çıkan köy: ${featured?.name ?? "—"}."
---

${dateTr(meta.lastScan)} taramasına göre Kandıra’da **${activeListings.filter((l) => l.category === "tarla").length} aktif tarla ilanı** var. İlçe medyanı **${num(dist?.median)} TL/m²**.

## Bu hafta ${w.yeniCount} yeni ilan
${w.yeni.map((l) => line(l, l.vsMedian ? `köy medyanının %${Math.abs(Math.round((l.vsMedian - 1) * 100))} ${l.vsMedian < 1 ? "altında" : "üstünde"}` : "köy kıyası yok")).join("\n") || "Bu hafta yeni ilan yok."}

## Fiyatı düşenler
${w.dusen.map((l) => line(l, `%${Math.round((l.lastDropPct ?? 0) * 100)} indirim`)).join("\n") || "Bu hafta fiyat düşüşü yok."}

## En uzun süredir satışta olan 3 ilan
${longest.map((l) => line(l, `${durationTr(l.daysOnMarket)} satışta${l.relistCount > 1 ? `, ${l.relistCount} kez ilana çıktı` : ""}`)).join("\n")}

## Köy medyanının en altındaki 3 ilan
${cheapest.map((l) => line(l, `köy medyanının %${Math.round((1 - (l.vsMedian ?? 1)) * 100)} altında`)).join("\n")}

${featured ? `## Köy tanıtımı: ${featured.name}
${ek(featured.name, "da")} ${featured.activeCount} aktif tarla ilanı var, medyan **${ppm2(featured.summary!.median)}** (ilanların yarısı ${num(featured.summary!.p25)}–${num(featured.summary!.p75)} TL/m² arasında). [Köy sayfası](${SITE}/kocaeli/kandira/${featured.slug})
` : ""}
> İlan fiyatları pazarlık öncesi istenen fiyattır, gerçekleşen satış değildir.
`;

const wa = `*Kandıra’da bu hafta* (${dateTr(meta.lastScan)})
${w.yeniCount} yeni tarla ilanı, ${w.dusenCount} fiyat düşüşü. İlçe medyanı ${num(dist?.median)} TL/m².

En dikkat çeken:
${cheapest.map((l) => `• ${l.villageName} ${m2(l.areaM2)}, ${tl(l.priceTry)} — köy ortalamasının %${Math.round((1 - (l.vsMedian ?? 1)) * 100)} altında`).join("\n")}

${featured ? `Haftanın köyü: ${featured.name} (${ppm2(featured.summary!.median)})\n` : ""}Hepsi: ${SITE}/bulten/${week}
`;

writeText(`content/bulten/${week}.md`, md);
writeText(`content/bulten/${week}-whatsapp.txt`, wa);
console.log(`✓ content/bulten/${week}.md\n✓ content/bulten/${week}-whatsapp.txt`);

// --- Instagram görseli (1080×1350) ---
async function font(weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@${weight}`, { headers: { "user-agent": "Mozilla/4.0" } })).text();
    const url = css.match(/src:\s*url\(([^)]+)\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

async function image() {
  const [regular, bold] = await Promise.all([font(500), font(800)]);
  if (!regular || !bold) {
    console.log("! Yazı tipi indirilemedi; Instagram görseli atlandı.");
    return;
  }
  const { default: satori } = await import("satori");
  const { Resvg } = await import("@resvg/resvg-js");
  const h = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style: { display: "flex", ...style }, children } });
  const card = (l: ListingView) =>
    h("div", { flexDirection: "column", width: 920, background: "rgba(255,255,255,0.07)", borderRadius: 24, padding: "26px 30px", marginTop: 18 }, [
      h("div", { fontSize: 30, color: "#f2ae6d", fontWeight: 800 }, `${l.villageName}${l.ada ? ` · ${l.ada}/${l.parsel}` : ""}`),
      h("div", { fontSize: 50, fontWeight: 800, marginTop: 6 }, `${num(l.ppm2)} TL/m²`),
      h("div", { fontSize: 28, opacity: 0.8, marginTop: 4 }, `${m2(l.areaM2)} · ${tl(l.priceTry)} · köy ort. %${Math.round((1 - (l.vsMedian ?? 1)) * 100)} altı`),
    ]);
  const svg = await satori(
    h("div", { width: 1080, height: 1350, background: "#16231c", color: "#fff", flexDirection: "column", padding: 80, fontFamily: "Jakarta" }, [
      h("div", { fontSize: 30, letterSpacing: 6, color: "#f2ae6d", fontWeight: 800 }, `KANDIRA · ${dateTr(meta.lastScan).toLocaleUpperCase("tr-TR")}`),
      h("div", { fontSize: 92, fontWeight: 800, lineHeight: 1.02, marginTop: 24 }, `${w.yeniCount} yeni tarla ilanı`),
      h("div", { fontSize: 40, opacity: 0.85, marginTop: 16 }, `${w.dusenCount} fiyat düşüşü · medyan ${num(dist?.median)} TL/m²`),
      h("div", { fontSize: 34, fontWeight: 800, marginTop: 60 }, "Köy ortalamasının en altındakiler"),
      h("div", { flexDirection: "column" }, cheapest.map(card)),
      h("div", { marginTop: "auto", fontSize: 32, fontWeight: 800, alignItems: "center" }, [
        h("div", { width: 40, height: 40, borderRadius: 10, border: "4px solid #e5484d", marginRight: 16 }),
        "Parsel Rehberi",
      ]),
    ]) as never,
    { width: 1080, height: 1350, fonts: [{ name: "Jakarta", data: regular, weight: 500 }, { name: "Jakarta", data: bold, weight: 800 }] },
  );
  const png = new Resvg(svg).render().asPng();
  fs.mkdirSync(`${ROOT}/public/og`, { recursive: true });
  fs.writeFileSync(`${ROOT}/public/og/bulten-${week}.png`, png);
  console.log(`✓ public/og/bulten-${week}.png`);
}

async function send() {
  const { sendWeekly } = await import("./lib/send");
  await sendWeekly({ week, subject: `Kandıra’da bu hafta: ${w.yeniCount} yeni tarla ilanı`, markdown: md, newListings: w.yeni.concat(activeListings.filter((l) => daysBetween(l.firstSeen, meta.lastScan) <= 7 && !w.yeni.includes(l))), site: SITE });
}

(async () => {
  await image();
  if (a.gonder) await send();
})();
