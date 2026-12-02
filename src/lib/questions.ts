import type { IconName } from "@/components/Icon";

/** Köy sayfasındaki tek tıkla saha bilgisi soruları */
export const FIELD_QUESTIONS: { key: string; q: string; icon: IconName; group?: string }[] = [
  { key: "yol_kis", q: "Köy yolu kışın açık mı?", icon: "road" },
  { key: "elektrik", q: "Şebeke elektriği köyün çoğu tarlasına yakın mı?", icon: "bolt" },
  { key: "su", q: "Şebeke suyu ya da kuyu imkânı var mı?", icon: "drop" },
  { key: "internet_turkcell", q: "Turkcell çekiyor mu?", icon: "signal", group: "Mobil internet" },
  { key: "internet_vodafone", q: "Vodafone çekiyor mu?", icon: "signal", group: "Mobil internet" },
  { key: "internet_tt", q: "Türk Telekom çekiyor mu?", icon: "signal", group: "Mobil internet" },
  { key: "toplu_tasima", q: "Hafta sonu köye toplu taşıma var mı?", icon: "bus" },
];

export const PRICE_BUCKETS = ["0–250 bin TL", "250–500 bin TL", "500 bin–1 milyon TL", "1–2 milyon TL", "2–4 milyon TL", "4 milyon TL üstü"];
export const AREA_BUCKETS = ["1.000 m² altı", "1.000–2.500 m²", "2.500–5.000 m²", "5.000–10.000 m²", "10.000 m² üstü"];
