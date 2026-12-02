import Link from "next/link";
import { isSample } from "@/lib/data";

export function SampleBar() {
  if (!isSample) return null;
  return (
    <div className="sample-bar">
      <div className="wrap py-2 text-[13px] font-bold flex items-center justify-center gap-2 text-center">
        <span className="sm:hidden">Örnek veri gösteriliyor.</span>
        <span className="hidden sm:inline">Örnek veri: köy özetleri ve köy sınırları gerçek; ilanlar bu özetlerden üretildi, parsel çizimi henüz yok.</span>
        <Link href="/veri-kaynaklari#ornek-veri" className="underline underline-offset-2 whitespace-nowrap">Ne demek?</Link>
      </div>
    </div>
  );
}
