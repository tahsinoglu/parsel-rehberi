import { NextResponse } from "next/server";
import { insert, rateLimit, select } from "@/lib/store";

/** Kullanıcı uyarıyı okuyup "Anladım" dedikten sonra numara verilir; her gösterim kaydedilir. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("numara:" + ip, 12, 3_600_000)) return NextResponse.json({ error: "Kısa sürede çok fazla numara görüntülendi. Biraz sonra tekrar deneyin." }, { status: 429 });
  const { id, ack } = await req.json().catch(() => ({}));
  if (!ack) return NextResponse.json({ error: "Önce kuralları onaylayın." }, { status: 400 });
  const [e] = await select<{ id: string; phone: string; whatsapp: boolean; status: string }>("experts", { id: String(id ?? "") });
  if (!e || e.status !== "onayli") return NextResponse.json({ error: "Bu bilirkişi şu an listede değil." }, { status: 404 });
  await insert("expert_reveals", { expert_id: e.id });
  const digits = e.phone.replace(/\D/g, "");
  return NextResponse.json({ phone: e.phone, tel: `+${digits}`, whatsapp: e.whatsapp ? `https://wa.me/${digits}` : null });
}
