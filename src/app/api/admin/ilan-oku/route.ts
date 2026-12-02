import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { currentUser } from "@/lib/auth";
import { parseEmlakjetDetail, categoryFrom, tapuFrom, type ExtractedListing } from "@/lib/listing-extract";

/**
 * Yönetici: ilan linki, ekran görüntüsü ya da yapıştırılan metinden ilan alanlarını çıkarır.
 * - Emlakjet linki: sayfa sunucuda okunur (JSON-LD).
 * - Sahibinden ve diğer siteler: OTOMATİK ÇEKİLMEZ; ekran görüntüsü ya da metin istenir.
 * - Görsel / metin: Claude ile yapılandırılmış çıkarım (ANTHROPIC_API_KEY gerekir).
 */

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "price_try", "area_m2", "village", "ada", "parsel", "tapu", "imar", "category", "listing_date", "kimden", "takas", "features", "confidence_note"],
  properties: {
    title: { type: ["string", "null"], description: "İlan başlığı" },
    price_try: { type: ["integer", "null"], description: "Fiyat, TL, yalnızca rakam" },
    area_m2: { type: ["integer", "null"], description: "Alan, m² (dönüm yazıyorsa ×1000)" },
    village: { type: ["string", "null"], description: "Köy/mahalle adı, 'Mahallesi' eki olmadan" },
    ada: { type: ["string", "null"] },
    parsel: { type: ["string", "null"] },
    tapu: { type: ["string", "null"], enum: ["mustakil", "hisseli", null] },
    imar: { type: ["string", "null"], description: "İmar durumu (ör. Tarla, Konut)" },
    category: { type: ["string", "null"], enum: ["tarla", "bag-bahce", "arsa", "arazi", null] },
    listing_date: { type: ["string", "null"], description: "İlan tarihi yyyy-mm-dd" },
    kimden: { type: ["string", "null"], enum: ["emlakci", "sahibi", null] },
    takas: { type: ["boolean", "null"] },
    features: { type: "array", items: { type: "string" }, description: "Altyapı/konum özellikleri (ör. Elektrik Hattı, Yolu Açılmış)" },
    confidence_note: { type: "string", description: "Emin olunamayan alanlar için kısa Türkçe not; yoksa boş" },
  },
} as const;

const PROMPT =
  "Bu bir Türk emlak sitesindeki satılık arazi/tarla ilanı. Görülen bilgileri şemaya göre çıkar. Görünmeyen ya da emin olmadığın alanı null bırak; tahmin etme. " +
  "Fiyatı ve m²'yi rakam olarak yaz (2.145.000 TL → 2145000). Köy adı Kocaeli Kandıra'daki bir mahalle olabilir. İlan açıklamasını kopyalama, yalnızca alanları çıkar.";

async function extractWithClaude(content: Anthropic.Beta.BetaContentBlockParam[]): Promise<{ fields: ExtractedListing; note: string }> {
  const client = new Anthropic();
  const res = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
    messages: [{ role: "user", content: [...content, { type: "text", text: PROMPT }] }],
  });
  if (res.stop_reason === "refusal") throw new Error("Model bu içeriği işlemedi.");
  const text = res.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text ?? "{}";
  const j = JSON.parse(text);
  return {
    fields: {
      title: j.title, priceTry: j.price_try, areaM2: j.area_m2, village: j.village, ada: j.ada, parsel: j.parsel,
      tapu: tapuFrom(j.tapu) ?? j.tapu ?? null, imar: j.imar, category: categoryFrom(j.category) ?? j.category ?? null,
      listingDate: j.listing_date, kimden: j.kimden, takas: j.takas, features: j.features ?? [], sourceId: null,
    },
    note: j.confidence_note ?? "",
  };
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (u?.role !== "admin") return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const url = typeof b.url === "string" ? b.url.trim() : "";

  if (url) {
    if (/emlakjet\.com\/ilan\//i.test(url)) {
      const r = await fetch(url, { headers: { "user-agent": "ParselRehberi/0.1 (yonetici tekil okuma)", "accept-language": "tr-TR" } });
      if (!r.ok) return NextResponse.json({ error: `Emlakjet sayfası açılamadı (${r.status}).` }, { status: 502 });
      const fields = parseEmlakjetDetail(await r.text(), url);
      return NextResponse.json({ fields, source: "emlakjet", note: fields.ada ? "" : "İlanda ada/parsel yazmıyor." });
    }
    return NextResponse.json({
      needImage: true,
      message: /sahibinden\.com/i.test(url)
        ? "Sahibinden sayfalarını otomatik çekmiyoruz. İlanın ekran görüntüsünü yükleyin ya da metnini yapıştırın; alanları ondan okuyalım."
        : "Bu siteyi otomatik okuyamıyoruz. Ekran görüntüsü ya da metin ekleyin.",
    });
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN)
    return NextResponse.json({ error: "Ekran görüntüsü okumak için ANTHROPIC_API_KEY tanımlı olmalı. Alanları elle de doldurabilirsiniz." }, { status: 400 });

  try {
    if (b.image?.data) {
      const mediaType = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(b.image.mediaType) ? b.image.mediaType : "image/png";
      if (String(b.image.data).length > 7_000_000) return NextResponse.json({ error: "Görsel çok büyük (en fazla ~5 MB)." }, { status: 400 });
      const out = await extractWithClaude([{ type: "image", source: { type: "base64", media_type: mediaType, data: b.image.data } }]);
      return NextResponse.json({ ...out, source: "gorsel" });
    }
    if (typeof b.text === "string" && b.text.trim().length > 10) {
      const out = await extractWithClaude([{ type: "text", text: `İlan metni:\n${b.text.slice(0, 8000)}` }]);
      return NextResponse.json({ ...out, source: "metin" });
    }
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "Yoğunluk var, biraz sonra tekrar deneyin." }, { status: 429 });
    if (e instanceof Anthropic.APIError) return NextResponse.json({ error: `Okuma hatası (${e.status}).` }, { status: 502 });
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
  return NextResponse.json({ error: "Link, ekran görüntüsü ya da metin gönderin." }, { status: 400 });
}
