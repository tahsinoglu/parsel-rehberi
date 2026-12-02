import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { insert, select } from "@/lib/store";

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  const has = await select("post_votes", { post_id: String(id), user_id: u.id });
  if (!has.length) await insert("post_votes", { post_id: String(id), user_id: u.id });
  return NextResponse.json({ ok: true });
}
