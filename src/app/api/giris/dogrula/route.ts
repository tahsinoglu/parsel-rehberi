import { NextResponse } from "next/server";
import { findOrCreateUser, readLoginToken, setSession } from "@/lib/auth";
import { insert, select } from "@/lib/store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const t = readLoginToken(url.searchParams.get("t") ?? "");
  if (!t) return NextResponse.redirect(new URL("/giris?durum=gecersiz", req.url));
  const user = await findOrCreateUser(t.email);
  await setSession(user.id);
  // Girişten önce istenen takip (ör. /giris?takip=koy:nasuhlar)
  const target = new URL(t.next, req.url).searchParams.get("takip");
  if (target && /^(koy|parsel):[\w-]+$/.test(target)) {
    const has = await select("follows", { user_id: user.id, target });
    if (!has.length) await insert("follows", { user_id: user.id, target });
  }
  return NextResponse.redirect(new URL(t.next, req.url));
}
