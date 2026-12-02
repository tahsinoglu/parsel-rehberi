/** İlan bilgisi çıkarma: Emlakjet detay HTML'i (JSON-LD) — saf fonksiyon, sunucu ve betikler kullanır */

export type ExtractedListing = {
  title: string | null;
  priceTry: number | null;
  areaM2: number | null;
  village: string | null; // ham köy adı (ör. "Nasuhlar")
  ada: string | null;
  parsel: string | null;
  tapu: "mustakil" | "hisseli" | null;
  imar: string | null;
  category: "tarla" | "bag-bahce" | "arsa" | "arazi" | null;
  listingDate: string | null;
  kimden: "emlakci" | "sahibi" | null;
  takas: boolean | null;
  features: string[];
  sourceId: string | null;
};

const num = (s: string | null | undefined) => {
  if (!s) return null;
  const d = String(s).replace(/[^\d]/g, "");
  return d ? Number(d) : null;
};

export function categoryFrom(s: string | null | undefined): ExtractedListing["category"] {
  const t = (s ?? "").toLocaleLowerCase("tr-TR");
  if (/bağ|bahçe/.test(t)) return "bag-bahce";
  if (/tarla/.test(t)) return "tarla";
  if (/arazi/.test(t)) return "arazi";
  if (/arsa/.test(t)) return "arsa";
  return null;
}

export function tapuFrom(s: string | null | undefined): ExtractedListing["tapu"] {
  if (!s) return null;
  if (/hisse/i.test(s)) return "hisseli";
  if (/müstakil|mustakil|tek tapu/i.test(s)) return "mustakil";
  return null;
}

export function parseEmlakjetDetail(html: string, url = ""): ExtractedListing {
  const props = new Map<string, string>();
  for (const m of html.matchAll(/"name"\s*:\s*"([^"]{1,40})"\s*,\s*"value"\s*:\s*"([^"]{0,200})"/g)) if (!props.has(m[1])) props.set(m[1], m[2]);
  const clean = (s: string | undefined) => (s && /^\d+$/.test(s.replace(/\s/g, "")) ? s.replace(/\s/g, "") : null);
  const street = html.match(/"streetAddress"\s*:\s*"([^"]+)"/)?.[1] ?? props.get("Konum") ?? null;
  const village = street ? street.replace(/,.*$/, "").replace(/\s*Mahallesi\s*$/i, "").trim() || null : null;
  const date = html.match(/"datePosted"\s*:\s*"(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
  const features = (props.get("Altyapı Özellikleri") ?? props.get("Dış Özellikler") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return {
    title: html.match(/"@type"\s*:\s*"RealEstateListing"[^}]*?"name"\s*:\s*"([^"]+)"/)?.[1] ?? html.match(/<title>([^<|]+)/)?.[1]?.trim() ?? null,
    priceTry: num(html.match(/"price"\s*:\s*"?(\d+)/)?.[1]),
    areaM2: num(props.get("Metrekare")) ?? num(html.match(/"floorSize"[^}]*"value"\s*:\s*(\d+)/)?.[1]),
    village,
    ada: clean(props.get("Ada")),
    parsel: clean(props.get("Parsel")),
    tapu: tapuFrom(props.get("Tapu Durumu")),
    imar: props.get("İmar Durumu") ?? null,
    category: categoryFrom(props.get("Kategori") ?? props.get("İlan Tipi")),
    listingDate: date,
    kimden: /kimden[^}]{0,40}sahibinden/i.test(html) ? "sahibi" : /"agentType"\s*:\s*"corporate"|data-agent-type="corporate"|Emlak Ofisinden/i.test(html) ? "emlakci" : null,
    takas: props.has("Takas") ? props.get("Takas") === "Var" : null,
    features,
    sourceId: url.match(/-(\d{6,})(?:[/?#]|$)/)?.[1] ?? null,
  };
}
