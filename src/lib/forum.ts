/** Köy sohbeti: ortak tanımlar */
export const POST_KINDS: Record<string, string> = { soru: "Soru", bilgi: "Bilgi", uyari: "Uyarı" };
export const REPORT_HIDE_AT = 3;

export type PublicPost = {
  id: string; village: string; author: string; expert: boolean; kind: string; body: string; parentId: string | null;
  createdAt: string; votes: number; replies?: PublicPost[];
};

const PHONE = /(\+?90[\s-]?)?\(?0?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/;
const LINK = /(https?:\/\/|www\.)\S+/i;

/** Emlakçılık/ilan reklamını önlemek için içerik kontrolü */
export function checkPostBody(body: string): string | null {
  const t = body.trim();
  if (t.length < 10) return "Biraz daha ayrıntı yazın (en az 10 karakter).";
  if (t.length > 1500) return "Mesaj çok uzun (en fazla 1500 karakter).";
  if (PHONE.test(t)) return "Telefon numarası paylaşılamaz. Köyü biliyorsanız gönüllü bilirkişi olabilirsiniz; numaranız uyarıyla korunur.";
  if (LINK.test(t)) return "Bağlantı paylaşılamaz. İlan sormak için “Bu ilan makul mu?” sayfasını kullanın.";
  return null;
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "az önce";
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}
