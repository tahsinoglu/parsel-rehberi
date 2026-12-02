import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { insert, remove, select } from "@/lib/store";
import { getVillage } from "@/lib/data";

/** Yönetici: elle eklenen ilanlar (bir sonraki derlemede siteye girer) */
export async function GET() {
  const u = await currentUser();
  if (u?.role !== "admin") return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  return NextResponse.json({ listings: await select("manual_listings") });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (u?.role !== "admin") return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const v = getVillage(String(b.village ?? ""));
  if (!v) return NextResponse.json({ error: "Köy seçin." }, { status: 400 });
  const price = Number(b.priceTry), area = Number(b.areaM2);
  if (!(price > 0) || !(area > 0)) return NextResponse.json({ error: "Fiyat ve m² gerekli." }, { status: 400 });
  const row = await insert("manual_listings", {
    village_slug: v.slug,
    category: ["tarla", "bag-bahce", "arsa", "arazi"].includes(b.category) ? b.category : "tarla",
    title: String(b.title ?? "").slice(0, 160) || `${v.name} ${area} m²`,
    url: String(b.url ?? "").slice(0, 600) || null,
    price_try: Math.round(price), area_m2: Math.round(area),
    ada: /^\d+$/.test(String(b.ada ?? "")) ? String(b.ada) : null,
    parsel: /^\d+$/.test(String(b.parsel ?? "")) ? String(b.parsel) : null,
    tapu: b.tapu === "hisseli" || b.tapu === "mustakil" ? b.tapu : null,
    imar: String(b.imar ?? "").slice(0, 60) || null,
    listing_date: /^\d{4}-\d{2}-\d{2}$/.test(b.listingDate ?? "") ? b.listingDate : new Date().toISOString().slice(0, 10),
    kimden: b.kimden === "sahibi" || b.kimden === "emlakci" ? b.kimden : null,
    takas: !!b.takas,
    features: Array.isArray(b.features) ? b.features.map(String).slice(0, 12) : [],
    source: String(b.source ?? "elle"),
    status: "yayinda",
    added_by: u.id,
  });
  return NextResponse.json({ ok: true, id: row.id, message: "İlan kaydedildi. Bir sonraki yayında sitede görünür." });
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (u?.role !== "admin") return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (id) await remove("manual_listings", { id });
  return NextResponse.json({ ok: true });
}
