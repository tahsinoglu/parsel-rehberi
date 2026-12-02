import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { update } from "@/lib/store";

export async function PATCH(req: Request) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "giris" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (typeof b.name === "string") patch.name = b.name.trim().slice(0, 60) || null;
  if (["aninda", "haftalik", "kapali"].includes(b.notify)) patch.notify = b.notify;
  await update("users", { id: u.id }, patch);
  return NextResponse.json({ ok: true, message: "Kaydedildi." });
}
