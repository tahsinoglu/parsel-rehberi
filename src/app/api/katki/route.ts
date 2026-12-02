import { NextResponse } from "next/server";
import { insert, rateLimit, select } from "@/lib/store";
import { getVillage, listingViews } from "@/lib/data";
import { AREA_BUCKETS, FIELD_QUESTIONS, PRICE_BUCKETS } from "@/lib/questions";
import { MIN_SAMPLE } from "@/lib/stats";

type FieldRow = { village_slug: string; question_key: string; answer: string };
type SaleRow = { village_slug: string; price_bucket: string; area_bucket: string; year: number; verified?: boolean };

async function aggregate(slug: string) {
  const answers = await select<FieldRow>("field_answers", { village_slug: slug });
  const field: Record<string, { evet: number; hayir: number; bilmiyorum: number; total: number }> = {};
  for (const q of FIELD_QUESTIONS) field[q.key] = { evet: 0, hayir: 0, bilmiyorum: 0, total: 0 };
  for (const a of answers) {
    const f = field[a.question_key];
    if (!f || !(a.answer in f)) continue;
    f[a.answer as "evet"]++;
    f.total++;
  }
  const sales = await select<SaleRow>("sale_reports", { village_slug: slug });
  // Gerçekleşen satış aralığı: en az 3 kayıt olunca (yalnızca kova aralığı; tekil kayıt asla gösterilmez)
  let saleRange: { low: string; high: string; years: string } | null = null;
  if (sales.length >= MIN_SAMPLE) {
    const idx = sales.map((s) => PRICE_BUCKETS.indexOf(s.price_bucket)).filter((i) => i >= 0).sort((a, b) => a - b);
    const ys = sales.map((s) => s.year).sort();
    if (idx.length >= MIN_SAMPLE)
      saleRange = { low: PRICE_BUCKETS[idx[Math.floor(idx.length * 0.25)]], high: PRICE_BUCKETS[idx[Math.floor(idx.length * 0.75)]], years: `${ys[0]}–${ys[ys.length - 1]}` };
  }
  const answeredQuestions = Object.values(field).filter((f) => f.total > 0).length;
  return {
    field,
    sales: { count: sales.length, range: saleRange },
    totalContribs: answers.length + sales.length,
    fillPct: Math.round((answeredQuestions / FIELD_QUESTIONS.length) * 100),
  };
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("koy") ?? "";
  if (!getVillage(slug)) return NextResponse.json({ error: "Köy bulunamadı" }, { status: 404 });
  return NextResponse.json(await aggregate(slug), { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "yerel";
  if (!rateLimit("katki:" + ip, 30)) return NextResponse.json({ error: "Çok fazla gönderim. Biraz sonra tekrar deneyin." }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const slug = String(b.village ?? "");
  const type = String(b.type ?? "");

  if (type === "bildirim") {
    // "Bu parsel satıldı mı?", "Fiyat değişti mi?", "Hatalı"
    const listing = listingViews.find((l) => l.id === b.listingId);
    const kinds = ["satildi", "fiyat_degisti", "hatali", "yol_elektrik"];
    if (!listing || !kinds.includes(b.kind)) return NextResponse.json({ error: "Geçersiz bildirim" }, { status: 400 });
    await insert("listing_flags", { listing_id: listing.id, type: b.kind, note: String(b.note ?? "").slice(0, 500), resolved: false });
    return NextResponse.json({ ok: true, message: "Teşekkürler! Haftalık kontrolde bakıp ilanı güncelleyeceğiz." });
  }

  if (!getVillage(slug)) return NextResponse.json({ error: "Köy bulunamadı" }, { status: 404 });

  if (type === "saha") {
    if (!FIELD_QUESTIONS.some((q) => q.key === b.question) || !["evet", "hayir", "bilmiyorum"].includes(b.answer))
      return NextResponse.json({ error: "Geçersiz cevap" }, { status: 400 });
    await insert("field_answers", { village_slug: slug, question_key: b.question, answer: b.answer, note: String(b.note ?? "").slice(0, 300) || null });
  } else if (type === "satis") {
    const year = Number(b.year);
    if (!PRICE_BUCKETS.includes(b.priceBucket) || !AREA_BUCKETS.includes(b.areaBucket) || !(year >= 2000 && year <= 2100))
      return NextResponse.json({ error: "Lütfen yıl, m² ve fiyat aralığını seçin." }, { status: 400 });
    await insert("sale_reports", { village_slug: slug, parcel_key: b.parcelKey ?? null, price_bucket: b.priceBucket, area_bucket: b.areaBucket, year, verified: false });
  } else {
    return NextResponse.json({ error: "Geçersiz katkı türü" }, { status: 400 });
  }
  const agg = await aggregate(slug);
  return NextResponse.json({ ok: true, ...agg });
}
