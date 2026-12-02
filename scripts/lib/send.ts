/** Bülten ve alarm e-postaları (Supabase + Resend). Sitedeki imza ile aynı TOKEN_SECRET kullanılır. */
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { ListingView } from "../../src/lib/data";
import { m2, ppm2, tl, durationTr } from "../../src/lib/format";

function token(payload: string) {
  const secret = process.env.TOKEN_SECRET || "gelistirme-gizli-anahtari";
  const body = Buffer.from(payload).toString("base64url");
  return `${body}.${crypto.createHmac("sha256", secret).update(body).digest("base64url").slice(0, 22)}`;
}

function mdToHtml(md: string) {
  return md
    .replace(/^---[\s\S]*?---\n/, "")
    .split("\n")
    .map((l) =>
      l
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
        .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" style="color:#9a5512">$1</a>')
        .replace(/^## (.*)$/, '<h2 style="font-size:18px;margin:22px 0 8px">$1</h2>')
        .replace(/^- (.*)$/, '<p style="margin:6px 0">• $1</p>')
        .replace(/^> (.*)$/, '<p style="color:#5d6d64;font-size:13px">$1</p>'),
    )
    .join("\n");
}

async function mail(to: string, subject: string, html: string, unsub: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.log(`  [RESEND_API_KEY yok] ${to} → ${subject}`); return; }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Parsel Rehberi <bulten@parselrehberi.com>",
      to, subject,
      html: `<div style="font-family:Arial,sans-serif;color:#16231c;max-width:560px;margin:auto">${html}<p style="font-size:12px;color:#5d6d64;margin-top:28px"><a href="${unsub}">Abonelikten tek tıkla çık</a></p></div>`,
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  if (!res.ok) console.log(`  ! ${to}: ${res.status}`);
  await new Promise((r) => setTimeout(r, 600)); // ücretsiz katman hız sınırı
}

export async function sendWeekly(o: { week: string; subject: string; markdown: string; newListings: ListingView[]; site: string }) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.log("! SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY yok; e-posta gönderilmedi."); return; }
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data: subs } = await sb.from("subscribers").select("email").eq("confirmed", true).eq("unsubscribed", false);
  const html = mdToHtml(o.markdown);
  for (const s of subs ?? []) await mail(s.email, o.subject, html, `${o.site}/api/abone/cik?t=${token(`abone:${s.email}`)}`);
  console.log(`✓ Bülten: ${subs?.length ?? 0} aboneye`);

  const { data: alerts } = await sb.from("alerts").select("*").eq("confirmed", true).eq("unsubscribed", false);
  let sent = 0;
  for (const al of alerts ?? []) {
    const hits = o.newListings.filter((l) =>
      (!al.village_slugs?.length || al.village_slugs.includes(l.village)) &&
      (!al.max_price || l.priceTry <= al.max_price) && (!al.min_area || l.areaM2 >= al.min_area) && (!al.max_area || l.areaM2 <= al.max_area) &&
      (!al.tapu || l.tapu === al.tapu));
    if (!hits.length) continue;
    const body = hits.slice(0, 15).map((l) => {
      const vs = l.vsMedian ? `köy medyanına göre %${Math.abs(Math.round((l.vsMedian - 1) * 100))} ${l.vsMedian < 1 ? "ucuz" : "pahalı"}` : "köy kıyası yok";
      const href = l.parcelKey ? `${o.site}/parsel/${l.parcelKey}` : `${o.site}/harita?ilan=${l.id}`;
      return `<p style="margin:10px 0"><b>${l.villageName}</b> · ${m2(l.areaM2)} · ${tl(l.priceTry)} (${ppm2(l.ppm2)})<br><span style="color:#5d6d64">${vs} · ${durationTr(l.daysOnMarket)} satışta</span> · <a href="${href}">Gör</a></p>`;
    }).join("");
    await mail(al.email, `Alarmınıza uyan ${hits.length} yeni ilan`, `<h2>Alarmınıza uyan yeni ilanlar</h2>${body}`, `${o.site}/api/alarm/cik?t=${token(`alarm:${al.id}`)}`);
    sent++;
  }
  console.log(`✓ Alarm: ${sent} e-posta`);
}
