import { NextResponse } from "next/server";
import { EMAIL_RE, insert, rateLimit } from "@/lib/store";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("iletisim:" + ip, 3)) return NextResponse.json({ error: "Çok fazla gönderim." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const email = String(b.email ?? "").trim();
  const message = String(b.message ?? "").trim();
  if (!EMAIL_RE.test(email) || message.length < 5) return NextResponse.json({ error: "E-posta ve mesaj gerekli." }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Size dönebilmemiz için onay kutusunu işaretleyin." }, { status: 400 });
  await insert("contact_messages", { email, message: message.slice(0, 3000) });
  return NextResponse.json({ ok: true, message: "Mesajınız ulaştı. En geç birkaç gün içinde dönüş yapacağız." });
}
