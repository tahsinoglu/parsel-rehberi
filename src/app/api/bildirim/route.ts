import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { select, update } from "@/lib/store";

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  const rows = await select<Record<string, unknown>>("notifications", { user_id: u.id });
  return NextResponse.json({ notifications: rows.slice(0, 100) }, { headers: { "cache-control": "no-store" } });
}

/** Tümünü okundu yap */
export async function POST() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  await update("notifications", { user_id: u.id, read: false }, { read: true });
  return NextResponse.json({ ok: true });
}
