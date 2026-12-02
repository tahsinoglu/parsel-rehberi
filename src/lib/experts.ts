/** Gönüllü köy bilirkişileri: ortak tanımlar (istemci + sunucu) */

export const RELATIONS: Record<string, string> = {
  koyde_yasiyorum: "Köyde yaşıyor",
  arazim_var: "Köyde arazisi var",
  koylu_disarida: "Köylü, şehirde yaşıyor",
  muhtar: "Muhtar / azası",
  esnaf: "Köy esnafı",
  diger: "Köyü iyi tanıyor",
};

export const TOPICS: Record<string, string> = {
  yol: "Yol ve ulaşım",
  su_elektrik: "Su ve elektrik",
  sinirlar: "Parsel sınırları, mevkiler",
  fiyat: "Köyde gerçekleşen fiyatlar",
  komsuluk: "Köy hayatı, komşuluk",
  tarim: "Toprak ve ne yetişir",
};

export const AVAILABILITY: Record<string, string> = {
  aksam: "Hafta içi akşam",
  hafta_sonu: "Hafta sonu",
  her_zaman: "Gün içinde",
};

export const COMPLAINT_REASONS: Record<string, string> = {
  emlakcilik: "Arazi satmaya / aracılık yapmaya çalıştı",
  ucret: "Ücret ya da komisyon istedi",
  ulasilamadi: "Ulaşılamadı / numara yanlış",
  yaniltici: "Yanlış ya da yanıltıcı bilgi verdi",
  kaba: "Kaba davrandı",
  diger: "Diğer",
};

/** Bu nedenlerden 2 şikayet gelirse bilirkişi otomatik askıya alınır (yönetici inceler). */
export const SUSPEND_REASONS = ["emlakcilik", "ucret"];
export const SUSPEND_AT = 2;

export type PublicExpert = {
  id: string;
  name: string; // "Ahmet Y."
  relation: string;
  topics: string[];
  available: string | null;
  note: string | null;
  whatsapp: boolean;
  helpful: number;
  since: string;
};

/** 05xx / 5xx / +905xx → "+90 5xx xxx xx xx"; geçersizse null */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("90")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!/^[2-5]\d{9}$/.test(d)) return null;
  return `+90 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
}

/** "ahmet yılmaz" → "Ahmet Y." (soyadı açık yazılmaz) */
export function displayName(raw: string): string {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase("tr-TR") + s.slice(1).toLocaleLowerCase("tr-TR");
  if (!parts.length) return "";
  if (parts.length === 1) return cap(parts[0]);
  return `${cap(parts[0])} ${parts[parts.length - 1].charAt(0).toLocaleUpperCase("tr-TR")}.`;
}
