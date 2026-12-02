# Haftalık çalıştırma kılavuzu

Hedef süre: **30 dakika**. Kendi bilgisayarınızda (Mac) proje klasöründe çalıştırın.

## 0. Hazırlık (bir kez)
```bash
npm install
cp .env.example .env.local   # anahtarları doldurun
```

## 1. Tarama (~10–15 dk, bekleme süreleri dahil)
```bash
npm run tara -- --ilce=kandira
```
- Emlakjet liste sayfaları (tarla, bağ-bahçe, arsa, arazi), yeni ilanların detayı, TKGM parsel eşleştirmesi.
- TKGM'ye tek çalıştırmada en fazla 300 istek atılır; önbellekte olan parseller tekrar sorgulanmaz. Bütçe dolarsa komutu tekrar çalıştırabilirsiniz.
- İlk gerçek taramada "örnek veri" otomatik silinir.

## 2. Kontrol raporu (~5 dk)
`reports/tara-YYYY-AA-GG.md` dosyasını açın:
- **Eşleşmeyen köy adları:** `config/village-aliases.json` dosyasına `"Emlakjet yazımı": "TKGM yazımı"` ekleyin, sonra `npm run tara -- --ilce=kandira --tkgm-limit=50` ile tekrar.
- **TKGM'de bulunamayan parseller:** Genelde ilandaki ada/parsel hatalıdır; bir şey yapmanız gerekmez.
- **Alanı uyumsuz ilanlar:** Sitede "Alan uyumsuz" rozetiyle görünür. Göz atın.
- **Hatalar:** Bir kategori tamamen hata verdiyse Emlakjet sayfa yapısı değişmiş olabilir (`scripts/emlakjet-list.ts`).

## 3. Kuyruklar (~5 dk)
`/admin` (ADMIN_EMAILS listesindeki e-postayla giriş yapın):
- **İlan kontrol kuyruğu:** Sahibinden/diğer linkleri elle inceleyin; e-posta bırakanlara sonucu yazın, "İşlendi" deyin.
- **İlan bildirimleri:** "Satıldı" ve "Bilgi hatalı" bildirimlerine bakın.
- **Satış kayıtları:** Mantıklı görünenleri "Doğrula".
- **İlan ekle:** Emlakjet linki yapıştırın ya da Sahibinden/diğer ilanların ekran görüntüsünü sürükleyin (Ctrl/Cmd+V ile de olur); alanlar otomatik dolar, kontrol edip kaydedin. Sonra Genel → "Yeniden yayınla".
- **Bilirkişi başvuruları:** Telefonla kısa bir doğrulama yapıp "Onayla". Onaylanınca köyü takip edenlere bildirim gider.
- **Sohbet:** Bildirilen mesajlara bakın (3 bildirimde otomatik gizlenir). Şikayetle askıya alınanları inceleyin; haklıysa "Reddet / listeden çıkar".
- **Bilirkişi şikayetleri:** İnceleyip "Kapat".

## 3b. Bildirimler (~1 dk)
```bash
npm run bildirim   # takip edilen köy/parsellerdeki gelişmeler → site içi bildirim + e-posta özeti
```

## 4. Bülten (~3 dk)
```bash
npm run bulten             # dosyaları üretir
npm run bulten -- --gonder # + abonelere ve alarmlara e-posta (Supabase + Resend gerekir)
```
- `content/bulten/YYYY-HH.md` → sitede /bulten
- `content/bulten/YYYY-HH-whatsapp.txt` → WhatsApp kanalına kopyala-yapıştır
- `public/og/bulten-YYYY-HH.png` → Instagram (1080×1350)

## 5. Yayına al (~2 dk)
```bash
npm test && git add data content public/og reports && git commit -m "Tarama $(date +%F)" && git push
```
Vercel `main` dalını otomatik yayınlar.

## Sorun olursa
- `npm run tara` yarıda kaldı: tekrar çalıştırın; önbellek ve geçmiş korunur.
- Bir taramayı geri almak: `git checkout -- data/` (commit etmeden önce).
