import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "Biz kimiz?", alternates: { canonical: "/hakkinda" } };

export default function Page() {
  return (
    <ProsePage eyebrow="Hakkında" title="Toprak arayanlar için" accent="sade bir rehber" lead="Parsel Rehberi, İstanbul’a yakın köylerde küçük bir tarla ya da bahçe arayanların işini kolaylaştırmak için kuruldu.">
      <p>Hafta sonu gidilecek bir bahçe arıyorsanız ya da küçük bir bütçeyle toprağa yatırım yapmak istiyorsanız, ilan sitelerinde aynı soruları sorarsınız: Bu fiyat makul mü? Bu tarla neden aylardır satılmıyor? Yolu kışın açık mı? Elektrik ne kadar uzakta?</p>
      <p>Büyük emlak veri siteleri ağırlıkla şehir içi konut imarlı arsaya bakıyor. Biz köy köy <b>tarla</b> ilanlarını izliyoruz: her ilanın gerçek parsel sınırını, ilk ne zaman ilana çıktığını, fiyatının nasıl değiştiğini ve köydeki diğer ilanlara göre nerede durduğunu gösteriyoruz.</p>
      <h2>Nasıl çalışıyoruz?</h2>
      <ul>
        <li>Her hafta ilanları tarıyor, değişiklikleri kaydediyoruz.</li>
        <li>İlan fotoğrafı ve açıklamasını kopyalamıyoruz; kendi hesapladığımız özeti ve orijinal ilanın linkini veriyoruz.</li>
        <li>Köyü bilenlerden isimsiz saha bilgisi topluyoruz.</li>
        <li>Kayıt istemiyoruz. E-posta yalnızca bülten ve alarm için.</li>
      </ul>
      <p>İlk etapta Kocaeli’nin Kandıra ilçesindeyiz. Yöntemimizi <Link href="/veri-kaynaklari">veri kaynakları</Link> sayfasında anlatıyoruz.</p>
    </ProsePage>
  );
}
