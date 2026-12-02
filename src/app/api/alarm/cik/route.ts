import { NextResponse } from "next/server";
import { update, verifyToken } from "@/lib/store";

export async function GET(req: Request) {
  const v = verifyToken(new URL(req.url).searchParams.get("t") ?? "");
  if (!v?.startsWith("alarm:")) return NextResponse.redirect(new URL("/alarm?durum=gecersiz", req.url));
  await update("alerts", { id: v.slice(6) }, { unsubscribed: true });
  return NextResponse.redirect(new URL("/alarm?durum=kapatildi", req.url));
}
