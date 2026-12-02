"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Success } from "./forms";

const MSG: Record<string, [string, string]> = {
  onaylandi: ["Onaylandı!", "Kaydınız tamamlandı. İlk e-posta bir sonraki haftalık taramadan sonra gelecek."],
  cikildi: ["Abonelikten çıktınız", "Artık bülten göndermeyeceğiz. Fikrinizi değiştirirseniz aşağıdan tekrar katılabilirsiniz."],
  kapatildi: ["Alarm kapatıldı", "Bu alarm için artık e-posta göndermeyeceğiz."],
  gecersiz: ["Bağlantı geçersiz", "Bağlantının süresi dolmuş ya da eksik kopyalanmış olabilir."],
};

function Inner() {
  const d = useSearchParams().get("durum");
  if (!d || !MSG[d]) return null;
  return <div className="mb-8"><Success title={MSG[d][0]}>{MSG[d][1]}</Success></div>;
}
export function StatusNote() {
  return <Suspense><Inner /></Suspense>;
}
