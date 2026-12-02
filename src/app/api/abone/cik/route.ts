import { NextResponse } from "next/server";
import { update, verifyToken } from "@/lib/store";

/** Tek tıkla abonelikten çıkış */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const v = verifyToken(t);
  if (!v?.startsWith("abone:")) return NextResponse.redirect(new URL("/bulten?durum=gecersiz", req.url));
  await update("subscribers", { email: v.slice(6) }, { unsubscribed: true });
  return NextResponse.redirect(new URL("/bulten?durum=cikildi", req.url));
}
export const POST = GET; // List-Unsubscribe-Post desteği
