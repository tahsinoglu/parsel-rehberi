import { NextResponse } from "next/server";
import { insert, rateLimit, select, update } from "@/lib/store";
import { COMPLAINT_REASONS, SUSPEND_AT, SUSPEND_REASONS } from "@/lib/experts";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("sikayet:" + ip, 5, 3_600_000)) return NextResponse.json({ error: "Çok fazla gönderim." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  if (!(b.reason in COMPLAINT_REASONS)) return NextResponse.json({ error: "Bir neden seçin." }, { status: 400 });
  const [e] = await select<{ id: string; status: string }>("experts", { id: String(b.id ?? "") });
  if (!e) return NextResponse.json({ error: "Bilirkişi bulunamadı." }, { status: 404 });
  await insert("expert_complaints", { expert_id: e.id, reason: b.reason, note: String(b.note ?? "").slice(0, 500) || null, resolved: false });
  const all = await select<{ reason: string; resolved: boolean }>("expert_complaints", { expert_id: e.id });
  const serious = all.filter((c) => !c.resolved && SUSPEND_REASONS.includes(c.reason)).length;
  if (serious >= SUSPEND_AT && e.status === "onayli") await update("experts", { id: e.id }, { status: "askida" });
  return NextResponse.json({ ok: true, message: "Bildiriminiz bize ulaştı, teşekkürler. İnceleyip gerekirse bu kişiyi listeden çıkaracağız." });
}
