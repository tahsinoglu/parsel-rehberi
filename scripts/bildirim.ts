/**
 * Haftalık bildirimler:  npm run bildirim   (npm run tara'dan sonra)
 * - Takip edilen köy/parsellerde son taramada olanlar: yeni ilan, fiyat düşüşü, ilandan kalkma.
 * - Takipçilere site içi bildirim + tercihine göre tek e-posta özeti (Resend).
 * Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) gerekir.
 */
import { createClient } from "@supabase/supabase-js";
import { listingViews, meta, getVillage } from "../src/lib/data";
import { m2, ppm2, tl } from "../src/lib/format";
import { ek } from "../src/lib/text";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://parsel-rehberi.vercel.app";
type Note = { target: string; type: string; title: string; body: string; url: string };

function weekNotes(): Note[] {
  const at = meta.lastScan;
  const out: Note[] = [];
  for (const l of listingViews) {
    const v = getVillage(l.village);
    if (!v) continue;
    const url = l.parcelKey ? `/parsel/${l.parcelKey}` : `/harita?ilan=${l.id}`;
    const desc = `${m2(l.areaM2)} · ${tl(l.priceTry)} (${ppm2(l.ppm2)})`;
    for (const e of l.events.filter((x) => x.at === at)) {
      const targets = [`koy:${v.slug}`, ...(l.parcelKey ? [`parsel:${l.parcelKey}`] : [])];
      const n =
        e.type === "yeni" || e.type === "yeniden_ilana_cikti"
          ? { type: "yeni_ilan", title: `${ek(v.name, "da")} ${e.type === "yeni" ? "yeni ilan" : "yeniden ilana çıkan parsel"}`, body: desc }
          : e.type === "fiyat_dustu"
            ? { type: "fiyat_dustu", title: `${ek(v.name, "da")} fiyat düştü`, body: `${tl(e.oldPrice)} → ${tl(e.newPrice)} · ${m2(l.areaM2)}` }
            : e.type === "ilandan_kalkti"
              ? { type: "ilandan_kalkti", title: `${ek(v.name, "da")} bir ilan kalktı`, body: `${desc}. Satılmış olabilir.` }
              : null;
      if (n) for (const t of targets) out.push({ target: t, url, ...n });
    }
  }
  return out;
}

async function main() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const notes = weekNotes();
  console.log(`Son tarama (${meta.lastScan}): ${notes.length} olay.`);
  if (!url || !key) return console.log("! Supabase yok; bildirim gönderilmedi.");
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data: follows } = await sb.from("follows").select("user_id,target");
  const { data: users } = await sb.from("users").select("id,email,notify");
  const per = new Map<string, Note[]>();
  for (const f of follows ?? []) for (const n of notes.filter((x) => x.target === f.target)) per.set(f.user_id, [...(per.get(f.user_id) ?? []), n]);
  let mails = 0;
  for (const [uid, ns] of per) {
    const uniq = ns.filter((n, i) => ns.findIndex((x) => x.url === n.url && x.type === n.type) === i);
    await sb.from("notifications").insert(uniq.map((n) => ({ user_id: uid, type: n.type, title: n.title, body: n.body, url: n.url, read: false, emailed: true })));
    const u = users?.find((x) => x.id === uid);
    if (!u || u.notify === "kapali" || !process.env.RESEND_API_KEY) continue;
    const html = `<h2 style="font-size:18px">Takip ettiklerinizde bu hafta</h2>` + uniq.slice(0, 25).map((n) => `<p style="margin:10px 0"><b>${n.title}</b><br><span style="color:#5d6d64">${n.body}</span> · <a href="${SITE}${n.url}">Gör</a></p>`).join("") + `<p style="font-size:12px;color:#5d6d64">Bildirim ayarları: <a href="${SITE}/hesabim">Hesabım</a></p>`;
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM || "Parsel Rehberi <bulten@parselrehberi.com>", to: u.email, subject: `Takip ettiklerinizde ${uniq.length} gelişme`, html }),
    });
    mails++;
    await new Promise((r) => setTimeout(r, 600));
  }
  console.log(`✓ ${per.size} kullanıcıya bildirim, ${mails} e-posta.`);
}
main();
