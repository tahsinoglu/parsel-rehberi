import { NextResponse } from "next/server";
import { insert, rateLimit, select } from "@/lib/store";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  const { id } = await req.json().catch(() => ({}));
  if (!rateLimit(`faydali:${ip}:${id}`, 1, 86_400_000)) return NextResponse.json({ ok: true });
  const [e] = await select<{ id: string }>("experts", { id: String(id ?? "") });
  if (!e) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  await insert("expert_votes", { expert_id: e.id });
  return NextResponse.json({ ok: true });
}
