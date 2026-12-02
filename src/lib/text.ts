/** Türkçe metin yardımcıları. Hem site hem veri hattı (scripts/) kullanır. */

const TR_MAP: Record<string, string> = {
  ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", I: "i", İ: "i", ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
  â: "a", î: "i", û: "u",
};

/** "Kaymaz Erikli" → "kaymaz-erikli" */
export function slugify(s: string): string {
  return s
    .split("")
    .map((ch) => TR_MAP[ch] ?? ch)
    .join("")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Türkçe küçük harf → "ı"→"i" → harf dışını at. Köy adı eşleştirmede kullanılır. */
export function normalizeVillage(s: string): string {
  return slugify(s.toLocaleLowerCase("tr-TR").replace(/ı/g, "i"))
    .replace(/-/g, "")
    .replace(/(mahallesi|mah|koyu)$/, "");
}

/** Sondaki "s" → "z" denemesi dahil, olası anahtarlar (Kocakaymas → kocakaymaz). */
export function villageKeys(s: string): string[] {
  const n = normalizeVillage(s);
  const keys = [n];
  if (n.endsWith("s")) keys.push(n.slice(0, -1) + "z");
  if (n.endsWith("z")) keys.push(n.slice(0, -1) + "s");
  return keys;
}

export function trUpperFirst(s: string): string {
  return s.charAt(0).toLocaleUpperCase("tr-TR") + s.slice(1);
}

/**
 * Özel isme ünlü uyumuna göre ek: ek("Sepetçi", "da") → "Sepetçi’de", ek("Akdurak", "da") → "Akdurak’ta".
 * Türler: "da" (bulunma), "daki", "a" (yönelme), "ı" (belirtme), "ın" (ilgi).
 */
export function ek(name: string, type: "da" | "daki" | "a" | "ı" | "ın"): string {
  const low = name.toLocaleLowerCase("tr-TR");
  const vowels = [...low].filter((c) => "aeıioöuü".includes(c));
  const lv = vowels[vowels.length - 1] ?? "a";
  const back = "aıou".includes(lv);
  const round = "ouöü".includes(lv);
  const last = low[low.length - 1];
  const endsVowel = "aeıioöuü".includes(last);
  const hard = "fstkçşhp".includes(last);
  const a = back ? "a" : "e";
  const i = back ? (round ? "u" : "ı") : round ? "ü" : "i";
  let s = "";
  if (type === "da" || type === "daki") s = (hard ? "t" : "d") + a + (type === "daki" ? "ki" : "");
  if (type === "a") s = (endsVowel ? "y" : "") + a;
  if (type === "ı") s = (endsVowel ? "y" : "") + i;
  if (type === "ın") s = (endsVowel ? "n" : "") + i + "n";
  return `${name}’${s}`;
}
