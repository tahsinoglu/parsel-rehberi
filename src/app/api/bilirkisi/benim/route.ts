import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { select, update } from "@/lib/store";
import { AVAILABILITY, TOPICS } from "@/lib/experts";

/** Bilirkişinin kendi profilini düzenlemesi / duraklatması */
export async function PATCH(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const [e] = await select<{ id: string; user_id: string }>("experts", { id: String(b.id ?? "") });
  if (!e || e.user_id !== u.id) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const patch: Record<string, unknown> = {};
  if (typeof b.note === "string") patch.note = b.note.trim().slice(0, 200) || null;
  if (Array.isArray(b.topics)) patch.topics = b.topics.filter((t: string) => t in TOPICS);
  if (b.available === "" || b.available in AVAILABILITY) patch.available = b.available || null;
  if (typeof b.paused === "boolean") patch.paused = b.paused;
  if (typeof b.whatsapp === "boolean") patch.whatsapp = b.whatsapp;
  await update("experts", { id: e.id }, patch);
  return NextResponse.json({ ok: true, message: "Profiliniz güncellendi." });
}
