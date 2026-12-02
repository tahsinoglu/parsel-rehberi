import { NextResponse } from "next/server";
import { insert, rateLimit, select, update } from "@/lib/store";
import { REPORT_HIDE_AT } from "@/lib/forum";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("forumrapor:" + ip, 10, 3_600_000)) return NextResponse.json({ error: "Çok fazla bildirim." }, { status: 429 });
  const { id, reason } = await req.json().catch(() => ({}));
  const [p] = await select<{ id: string; status: string }>("posts", { id: String(id ?? "") });
  if (!p) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  await insert("post_reports", { post_id: p.id, reason: String(reason ?? "diger").slice(0, 40), resolved: false });
  const n = (await select<{ resolved: boolean }>("post_reports", { post_id: p.id })).filter((r) => !r.resolved).length;
  if (n >= REPORT_HIDE_AT && p.status === "yayinda") await update("posts", { id: p.id }, { status: "gizli" });
  return NextResponse.json({ ok: true, message: "Teşekkürler, inceleyeceğiz." });
}
