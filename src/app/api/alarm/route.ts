import { NextResponse } from "next/server";
import { EMAIL_RE, insert, rateLimit, signToken } from "@/lib/store";
import { mailButton, mailLayout, sendMail } from "@/lib/mail";
import { siteConfig } from "@/lib/config";
import { getVillage } from "@/lib/data";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("alarm:" + ip, 5)) return NextResponse.json({ error: "Çok fazla deneme. Biraz sonra tekrar deneyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Geçerli bir e-posta adresi yazın." }, { status: 400 });
  const villages = (Array.isArray(b.villages) ? b.villages : []).filter((s: string) => getVillage(s)).slice(0, 30);
  const row = await insert("alerts", {
    email,
    village_slugs: villages,
    max_price: Number(b.maxPrice) || null,
    min_area: Number(b.minArea) || null,
    max_area: Number(b.maxArea) || null,
    tapu: b.tapu === "mustakil" || b.tapu === "hisseli" ? b.tapu : null,
    confirmed: false,
    unsubscribed: false,
  });
  const t = signToken(`alarm:${row.id}`);
  const names = villages.map((s: string) => getVillage(s)!.name).join(", ") || "Kandıra’nın tüm köyleri";
  await sendMail(
    email,
    "Arazi alarmınızı onaylayın",
    mailLayout("Alarmınız hazır, onay bekliyor", `<p><b>${names}</b> için yeni ilan çıktığında haftalık taramadan sonra size yazacağız.</p>${mailButton(`${siteConfig.url}/api/alarm/onay?t=${t}`, "Alarmı onayla")}`),
  );
  return NextResponse.json({ ok: true, message: "Onay bağlantısını e-postanıza gönderdik. Onayladığınızda alarm çalışmaya başlar." });
}
