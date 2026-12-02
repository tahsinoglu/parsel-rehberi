import type { Metadata } from "next";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "KVKK aydınlatma metni", alternates: { canonical: "/kvkk" } };

export default function Page() {
  return (
    <ProsePage eyebrow="Kişisel veriler" title="KVKK aydınlatma metni" lead="Bu metin bir şablondur; yayına almadan önce bir hukukçuya okutulmalıdır.">
      <blockquote>Şablon metin. Veri sorumlusunun adı, adresi ve iletişim bilgileri yayın öncesi doldurulacaktır.</blockquote>
      <h2>Veri sorumlusu</h2>
      <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca veri sorumlusu: <b>[Ad Soyad / Unvan]</b>, <b>[Adres]</b>, <b>[E-posta]</b>.</p>
      <h2>Hangi verileri işliyoruz?</h2>
      <ul>
        <li><b>E-posta adresi:</b> yalnızca bülten, arazi alarmı ya da ilan kontrol sonucu için siz verdiğinizde.</li>
        <li><b>İsimsiz katkılar:</b> saha bilgisi cevapları, satış yılı / m² aralığı / fiyat aralığı. Bunlar kimliğinizle ilişkilendirilmez.</li>
        <li><b>İlan linkleri ve yapıştırdığınız ilan metni:</b> ilanı incelemek için.</li>
        <li><b>Gönüllü köy bilirkişileri:</b> ad soyad, telefon numarası, köyle ilişki. Sitede yalnızca adın kısaltması (ör. “Ahmet Y.”) görünür; telefon numarası yalnızca kuralları onaylayan ziyaretçiye, tek tek istek üzerine gösterilir. Hukuki sebep: açık rızanız. İstediğiniz an listeden çıkabilirsiniz.</li>
        <li><b>Teknik veriler:</b> kötüye kullanımı önlemek için kısa süreli IP adresi kaydı. Çerez kullanan analitik araç kullanmıyoruz.</li>
      </ul>
      <h2>Hangi amaçla ve hangi hukuki sebeple?</h2>
      <ul>
        <li>Bülten ve alarm e-postaları: açık rızanız (KVKK m.5/1). Her e-postadaki bağlantıyla tek tıkla geri alabilirsiniz.</li>
        <li>İlan kontrol sonucunun gönderilmesi: açık rızanız.</li>
        <li>İsimsiz istatistikler: kişisel veri içermez.</li>
      </ul>
      <h2>Kimlerle paylaşıyoruz?</h2>
      <p>E-postalar bir e-posta gönderim hizmeti (ör. Resend) ve veritabanı hizmeti (ör. Supabase) aracılığıyla işlenir. Bu hizmetler yurt dışında bulunabilir; bu durumda KVKK m.9 kapsamındaki şartlar gözetilir. Kişisel verileriniz hiçbir zaman sitede herkese açık gösterilmez ve satılmaz.</p>
      <h2>Ne kadar saklıyoruz?</h2>
      <p>Abonelikten çıktığınızda ya da alarmı kapattığınızda e-posta adresiniz en geç [30] gün içinde silinir.</p>
      <h2>Haklarınız</h2>
      <p>KVKK m.11 uyarınca verilerinize erişme, düzeltilmesini ya da silinmesini isteme, işlemeye itiraz etme haklarınız vardır. Başvurularınızı <b>[E-posta]</b> adresine iletebilirsiniz.</p>
    </ProsePage>
  );
}
