import { NextResponse } from "next/server";
import { EMAIL_RE, rateLimit } from "@/lib/store";
import { loginToken } from "@/lib/auth";
import { mailButton, mailLayout, sendMail } from "@/lib/mail";
import { siteConfig } from "@/lib/config";

/** E-postaya tek kullanımlık giriş bağlantısı (30 dk geçerli) */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("giris:" + ip, 6, 600_000)) return NextResponse.json({ error: "Çok fazla deneme. 10 dakika sonra tekrar deneyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Geçerli bir e-posta adresi yazın." }, { status: 400 });
  const next = typeof b.next === "string" && b.next.startsWith("/") ? b.next : "/hesabim";
  const link = `${siteConfig.url}/api/giris/dogrula?t=${encodeURIComponent(loginToken(email, next))}`;
  const sent = await sendMail(email, "Parsel Rehberi giriş bağlantınız", mailLayout("Giriş yapın", `<p>Aşağıdaki düğmeye dokunarak giriş yapabilirsiniz. Bağlantı 30 dakika geçerlidir.</p>${mailButton(link, "Giriş yap")}<p style="font-size:13px;color:#5d6d64">Siz istemediyseniz bu e-postayı yok sayın.</p>`));
  // Geliştirmede e-posta gönderilmediyse bağlantı doğrudan döner
  const dev = !sent.sent && process.env.NODE_ENV !== "production" ? { devLink: link } : {};
  return NextResponse.json({ ok: true, message: "Giriş bağlantısını e-postanıza gönderdik. Gelen kutunuza (ve gereksiz klasörüne) bakın.", ...dev });
}
