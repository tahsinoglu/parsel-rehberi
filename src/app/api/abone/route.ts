import { NextResponse } from "next/server";
import { EMAIL_RE, insert, rateLimit, select, signToken } from "@/lib/store";
import { mailButton, mailLayout, sendMail } from "@/lib/mail";
import { siteConfig } from "@/lib/config";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("abone:" + ip, 5)) return NextResponse.json({ error: "Çok fazla deneme. Biraz sonra tekrar deneyin." }, { status: 429 });
  const { email, source } = await req.json().catch(() => ({}));
  const e = String(email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(e)) return NextResponse.json({ error: "Geçerli bir e-posta adresi yazın." }, { status: 400 });
  const existing = await select<{ confirmed: boolean; unsubscribed?: boolean }>("subscribers", { email: e });
  if (!existing.length) await insert("subscribers", { email: e, confirmed: false, unsubscribed: false, source: String(source ?? "site").slice(0, 40) });
  const t = signToken(`abone:${e}`);
  await sendMail(
    e,
    "Bülten kaydınızı onaylayın",
    mailLayout(
      "Bir adım kaldı",
      `<p>Parsel Rehberi haftalık bültenine kaydolmak için aşağıdaki düğmeye dokunun. Siz istemediyseniz bu e-postayı yok sayabilirsiniz.</p>${mailButton(`${siteConfig.url}/api/abone/onay?t=${t}`, "Kaydımı onayla")}`,
    ),
  );
  return NextResponse.json({ ok: true, message: "E-postanıza bir onay bağlantısı gönderdik. Onayladığınızda her pazartesi bülten gelecek." });
}
