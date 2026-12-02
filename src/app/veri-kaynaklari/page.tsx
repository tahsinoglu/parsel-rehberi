import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/Prose";
import { DISCLAIMER } from "@/components/SiteFooter";
import { meta, isSample } from "@/lib/data";
import { dateTr } from "@/lib/format";

export const metadata: Metadata = { title: "Veri kaynakları ve yöntem", description: "Rakamların nereden geldiği, nasıl hesaplandığı ve sınırları.", alternates: { canonical: "/veri-kaynaklari" } };

export default function Page() {
  return (
    <ProsePage eyebrow="Şeffaflık" title="Veri kaynakları ve" accent="yöntem" lead="Sitedeki her rakamın nereden geldiğini, nasıl hesaplandığını ve neyi göstermediğini burada anlatıyoruz.">
      <blockquote>{DISCLAIMER}</blockquote>
      <h2>Kaynaklar</h2>
      <table>
        <thead><tr><th>Kaynak</th><th>Ne alıyoruz</th><th>Sıklık</th></tr></thead>
        <tbody>
          <tr><td>Emlakjet</td><td>İlan listesi (köy, m², fiyat, tarih, link) ve ilan detayındaki ada, parsel, tapu ve imar durumu. Fotoğraf ve açıklama metni kopyalanmaz.</td><td>Haftada bir</td></tr>
          <tr><td>TKGM Parsel Sorgu</td><td>Parsel sınırı, tapu alanı, nitelik, mevkii, pafta ve komşu parseller. Aynı parsel 180 gün tekrar sorgulanmaz.</td><td>Yeni parseller için</td></tr>
          <tr><td>OpenStreetMap</td><td>Köy merkezleri ve köy sınırları (Nominatim), yol ve harita altlığı (ODbL).</td><td>Gerektiğinde</td></tr>
          <tr><td>Kullanıcı katkıları</td><td>Saha bilgisi, isimsiz gerçekleşen satış aralığı, “satıldı” bildirimleri.</td><td>Sürekli</td></tr>
        </tbody>
      </table>
      <p>Sahibinden.com otomatik olarak taranmaz. Kullanıcıların “Bu ilan makul mu?” sayfasına yapıştırdığı linkler elle incelenir.</p>
      <h2>Hesaplama yöntemi</h2>
      <ul>
        <li><b>Medyan m² fiyatı:</b> Köydeki aktif ilanların istenen fiyatı ÷ ilandaki m². Ortalama yerine medyan kullanırız; birkaç aşırı ilan sonucu bozmaz.</li>
        <li><b>Aykırı değer ayıklama:</b> 50 TL/m² altı ilanlar hatalı sayılır (ör. Mülküşehsuvar’da 1 TL/m² görünen ilan). p1–p99 dışındaki değerler ve köy medyanının 10 katından büyük ya da onda birinden küçük değerler atılır.</li>
        <li><b>En az 3 ilan kuralı:</b> Bir istatistik ancak en az 3 ilan varsa gösterilir. Altındaysa “yeterli veri yok” yazar.</li>
        <li><b>Hisseli ilanlar:</b> m² fiyatı ilandaki m² üzerinden hesaplanır ve ayrıca işaretlenir. Köy medyanına varsayılan olarak dahil edilmez.</li>
        <li><b>Fiyat bandı:</b> Köy medyanının %85’inden ucuzsa “ucuz” (yeşil), %85–125 arası “ortalama” (turuncu), %125’ten pahalıysa “pahalı” (kırmızı). Renk her zaman metinle birlikte verilir.</li>
        <li><b>Satışta kalma süresi:</b> İlanın ilk görüldüğü tarihten bugüne. Aynı parsel farklı ilan numarasıyla yeniden çıkarsa ilk ilanın tarihi esas alınır (ör. “13 aydır satışta, 2 kez ilana çıktı”).</li>
        <li><b>İlandan kalkma:</b> Art arda 2 taramada görünmeyen ilan “ilandan kalktı” sayılır. Bu satıldığı anlamına gelmez.</li>
        <li><b>Alan uyumu:</b> Müstakil tapuda ilandaki m² ile tapu alanı arasında %10’dan fazla fark varsa ilan “alan uyumsuz” olarak işaretlenir.</li>
        <li><b>Gerçekleşen satış aralığı:</b> Kullanıcıların isimsiz bildirdiği kayıtlar en az 3 olunca, yalnızca aralık olarak gösterilir.</li>
      </ul>
      <h2>Sınırlar</h2>
      <ul>
        <li>İlan fiyatı, gerçekleşen satış fiyatı değildir. Pazarlıkla genellikle düşer.</li>
        <li>İlanların yaklaşık dörtte birinde ada/parsel yazmaz; bunlar köy düzeyinde “konumu belirsiz” olarak listelenir.</li>
        <li>Tapu niteliği, araziyi bugün nasıl kullanabileceğinizi tek başına söylemez. Resmî işlemler için tapu müdürlüğü, belediye ve tarım müdürlüğü esastır.</li>
      </ul>
      <h2 id="ornek-veri">Örnek veri hakkında</h2>
      {isSample ? (
        <p>
          Site şu an <b>örnek veriyle</b> çalışıyor. Köy özetleri (ilan sayısı, medyan, en düşük ve en yüksek m² fiyatı) {dateTr(meta.lastScan)} tarihli gerçek Emlakjet taramasından gelir. Köy konumları ve sınırları OpenStreetMap’ten alınmıştır. Tek tek ilanlar bu özetlerden üretilmiş <b>örnek</b> ilanlardır; ada/parsel ve parsel çizimi içermezler. Nasuhlar 111/2, Kocakaymaz 153/378 ve Sepetçi 117/114 ilanlarının rakamları gerçektir; parsel sınırları ilk TKGM taramasında haritaya işlenecek. İlk haftalık taramadan sonra tüm ilanlar gerçek ilanlarla değişir.
        </p>
      ) : (
        <p>Site gerçek tarama verisiyle çalışıyor. Son tarama: {dateTr(meta.lastScan)}.</p>
      )}
      <p>Bir hata mı gördünüz? <Link href="/iletisim">Bize yazın</Link>.</p>
    </ProsePage>
  );
}
