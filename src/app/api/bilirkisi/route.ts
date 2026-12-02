import { NextResponse } from "next/server";
import { insert, rateLimit, select } from "@/lib/store";
import { currentUser } from "@/lib/auth";
import { getVillage } from "@/lib/data";
import { AVAILABILITY, RELATIONS, TOPICS, displayName, normalizePhone, type PublicExpert } from "@/lib/experts";

type Row = {
  id: string; village_slug: string; name: string; relation: string; topics: string[]; available: string | null; note: string | null;
  whatsapp: boolean; status: string; created_at: string;
};

/** Onaylı bilirkişiler (telefon numarası DÖNMEZ; numara ayrı uçtan, uyarıdan sonra) */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("koy") ?? "";
  if (!getVillage(slug)) return NextResponse.json({ error: "Köy bulunamadı" }, { status: 404 });
  const rows = (await select<Row & { paused?: boolean }>("experts", { village_slug: slug, status: "onayli" })).filter((r) => !r.paused);
  const votes = await select<{ expert_id: string }>("expert_votes");
  const out: PublicExpert[] = rows.map((r) => ({
    id: r.id, name: r.name, relation: RELATIONS[r.relation] ?? RELATIONS.diger, topics: (r.topics ?? []).map((t) => TOPICS[t]).filter(Boolean),
    available: r.available ? AVAILABILITY[r.available] ?? null : null, note: r.note, whatsapp: !!r.whatsapp,
    helpful: votes.filter((v) => v.expert_id === r.id).length, since: r.created_at.slice(0, 10),
  }));
  out.sort((a, b) => b.helpful - a.helpful);
  return NextResponse.json({ experts: out }, { headers: { "cache-control": "no-store" } });
}

/** "Bu köyü biliyorum" başvurusu: yönetici onayından sonra yayına girer */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Başvuru için giriş yapın." }, { status: 401 });
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("bilirkisi:" + ip, 3, 3_600_000)) return NextResponse.json({ error: "Çok fazla başvuru. Daha sonra tekrar deneyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const v = getVillage(String(b.village ?? ""));
  if (!v) return NextResponse.json({ error: "Köy seçin." }, { status: 400 });
  const name = displayName(String(b.name ?? "")).slice(0, 40);
  if (name.length < 2) return NextResponse.json({ error: "Adınızı yazın." }, { status: 400 });
  const phone = normalizePhone(String(b.phone ?? ""));
  if (!phone) return NextResponse.json({ error: "Telefon numarası geçersiz görünüyor (ör. 0532 123 45 67)." }, { status: 400 });
  if (!(b.relation in RELATIONS)) return NextResponse.json({ error: "Köyle ilişkinizi seçin." }, { status: 400 });
  if (!b.pledge) return NextResponse.json({ error: "Emlakçılık yapmama taahhüdünü onaylamanız gerekiyor." }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Numaranızın bu sayfada paylaşılmasına açık rıza vermeniz gerekiyor." }, { status: 400 });
  await insert("experts", {
    village_slug: v.slug,
    user_id: user.id,
    paused: false,
    name,
    full_name: String(b.name).trim().slice(0, 80),
    phone,
    whatsapp: !!b.whatsapp,
    relation: b.relation,
    topics: (Array.isArray(b.topics) ? b.topics : []).filter((t: string) => t in TOPICS).slice(0, 6),
    available: b.available in AVAILABILITY ? b.available : null,
    note: String(b.note ?? "").trim().slice(0, 200) || null,
    pledge: true,
    consent: true,
    status: "bekliyor",
  });
  return NextResponse.json({ ok: true, message: `Teşekkürler ${name}! Başvurunuzu kontrol edip 1–2 gün içinde ${v.name} sayfasında yayına alacağız.` });
}
