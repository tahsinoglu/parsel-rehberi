import { NextResponse } from "next/server";
import { EMAIL_RE, insert, rateLimit } from "@/lib/store";

/**
 * Veritabanında olmayan ilanlar için inceleme kuyruğu (link_checks).
 * Sahibinden linkleri OTOMATİK ÇEKİLMEZ; proje sahibi haftalık oturumda elle işler.
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("kontrol:" + ip, 6)) return NextResponse.json({ error: "Çok fazla gönderim. Biraz sonra tekrar deneyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const url = String(b.url ?? "").trim().slice(0, 600);
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!/^https?:\/\//i.test(url)) return NextResponse.json({ error: "Geçerli bir ilan linki yapıştırın." }, { status: 400 });
  if (email && !EMAIL_RE.test(email)) return NextResponse.json({ error: "E-posta adresi geçersiz görünüyor." }, { status: 400 });
  if (email && !b.consent) return NextResponse.json({ error: "Sonucu e-postayla gönderebilmemiz için onay kutusunu işaretleyin." }, { status: 400 });
  await insert("link_checks", {
    url,
    contact_email: email || null,
    consent: !!b.consent,
    pasted_text: String(b.text ?? "").slice(0, 4000) || null,
    parsed: b.parsed ?? null,
    status: "bekliyor",
    result_listing_id: null,
  });
  return NextResponse.json({ ok: true, message: "Katkınız için teşekkürler, bu ilan Kandıra haritasına eklenecek." });
}
