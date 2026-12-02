import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { insert, remove, select } from "@/lib/store";

/** Oturumdaki kullanıcının takipleri ve okunmamış bildirim sayısı (başlık için) */
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ user: null }, { headers: { "cache-control": "no-store" } });
  const [follows, notes] = await Promise.all([select<{ target: string }>("follows", { user_id: u.id }), select<{ read: boolean }>("notifications", { user_id: u.id })]);
  return NextResponse.json(
    { user: { email: u.email, name: u.name, role: u.role }, follows: follows.map((f) => f.target), unread: notes.filter((n) => !n.read).length },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  const { target } = await req.json().catch(() => ({}));
  if (typeof target !== "string" || !/^(koy|parsel):[\w-]+$/.test(target)) return NextResponse.json({ error: "Geçersiz" }, { status: 400 });
  const has = await select("follows", { user_id: u.id, target });
  if (has.length) await remove("follows", { user_id: u.id, target });
  else await insert("follows", { user_id: u.id, target });
  return NextResponse.json({ following: !has.length });
}
