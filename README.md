# Parsel Rehberi

İstanbul’a yakın köylerde (ilk etapta **Kocaeli / Kandıra**) tarla, bahçe ve küçük arsa arayanlar için harita ve bilgi sitesi: satılık ilanlar gerçek parsel sınırlarıyla, ilan geçmişi, köy bazında tarla fiyatı ve kullanıcılardan saha bilgisi.

- **Site:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, MapLibre GL, React `<ViewTransition>` ile sayfa geçişleri
- **Veri:** `data/*.json` (veri hattının çıktısı, derleme anında okunur) + Supabase (katkılar, abonelikler)
- **Veri hattı:** `scripts/` (tsx), haftada bir yerelde
- **E-posta:** Resend · **Analitik:** Plausible (çerezsiz)

## Kurulum
```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```
Anahtarsız da çalışır: örnek veri, Esri uydu altlığı (yalnızca geliştirme), katkılar `.yerel-veri/` klasörüne.

## Komutlar
| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` / `npm start` | Üretim derlemesi |
| `npm test` | Veri hattı ve kural motoru testleri |
| `npm run tara -- --ilce=kandira` | Haftalık tarama + kontrol raporu (`reports/`) |
| `npm run bildirim` | Takipçilere haftalık gelişme bildirimi |
| `npm run bulten [-- --gonder]` | Haftalık bülten (md, WhatsApp metni, Instagram görseli) |
| `npm run koy-konum` | Köylerin gerçek merkezi ve sınırı (OpenStreetMap) |
| `npm run ornek-veri` | Seed'den örnek ilan/parsel üretir (yalnızca geliştirme) |

## Ortam değişkenleri
Tamamı `.env.example` içinde açıklamalı. Önemlileri:

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yayındaki adres |
| `NEXT_PUBLIC_MAP_SATELLITE_PROVIDER` | `maptiler` \| `mapbox` \| `esri` (esri yalnızca geliştirme) |
| `NEXT_PUBLIC_MAPTILER_KEY` / `NEXT_PUBLIC_MAPBOX_TOKEN` | Uydu altlığı anahtarı |
| `NEXT_PUBLIC_PARCEL_GEOMETRY` | Parsel çizgileri herkese açık mı? TKGM izni yoksa `false` |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Katkılar ve abonelikler |
| `RESEND_API_KEY` / `MAIL_FROM` | E-posta |
| `TOKEN_SECRET` | Onay/çıkış bağlantılarının imzası |
| `ADMIN_EMAILS` | Yönetici e-postaları (`/admin`) |
| `ANTHROPIC_API_KEY` | Panelde ekran görüntüsünden ilan okuma |
| `VERCEL_DEPLOY_HOOK_URL` | Panelden "Yeniden yayınla" |
| `SPONSORS_ENABLED` | Sponsorlu alanlar (varsayılan `false`) |

## Veritabanı
Supabase projesinde `supabase/migrations/0001_sema.sql` dosyasını çalıştırın. Ham katkı tablolarına yalnızca servis anahtarı erişir (RLS açık, politika yok); herkese açık okumalar `public_*` view'ları üzerinden.

## Yayına alma (Vercel)
1. Depoyu Vercel'e bağlayın (çerçeve: Next.js, ayar gerekmez).
2. Ortam değişkenlerini Vercel proje ayarlarına girin.
3. `main` dalına her push otomatik yayınlanır. Haftalık veri güncellemesi = `npm run tara` + `git push`.

## Haftalık rutin
Ayrıntı: [RUNBOOK.md](RUNBOOK.md). Kısaca: `npm run tara` → `reports/` kontrolü → `/admin` kuyrukları → `npm run bulten` → `git push`.

## Klasörler
```
config/        kategoriler, ilçe, köy adı eşleştirme, rules.yaml (ne yapabilirim kuralları)
content/       rehber (MDX) ve bülten yazıları
data/          veri hattı çıktısı (köyler, ilanlar, parseller, istatistik, anlık görüntüler)
scripts/       tarama, TKGM, geçmiş, bülten, örnek veri, testler
seed/          2 Aralık 2026 köy özetleri
src/app/       sayfalar ve API uçları
src/components arayüz bileşenleri (harita: components/map)
src/lib/       veri, istatistik, kural motoru, depolama, e-posta
supabase/      şema
```

## Veri ve hukuk
- İlan **fotoğrafı ve açıklama metni kopyalanmaz**; yalnızca kendi hesapladığımız özet ve orijinal ilana link.
- **Sahibinden otomatik taranmaz.** Robot kontrolünü aşmaya yönelik kod yoktur.
- Emlakjet taraması düşük hacimli: istekler arası 400–800 ms, haftada bir.
- TKGM kullanım koşulları izinsiz erişimi ve ticari kullanımı yasaklar; bkz. aşağıdaki liste.

## Yayın öncesi kontrol listesi
- [ ] TKGM'den veri kullanım izni ya da izinli sağlayıcıya geçiş (`NEXT_PUBLIC_PARCEL_GEOMETRY`)
- [ ] Uydu altlığı sağlayıcısının ticari kullanım koşulları ve API anahtarı
- [ ] `config/rules.yaml` kurallarının hukukçu / il tarım müdürlüğü ile doğrulanması
- [ ] KVKK aydınlatma metni ve açık rıza metinlerinin bir hukukçuya okutulması (`/kvkk` şablondur)
- [ ] Emlakjet kullanım koşullarının okunması. Tarama hacmi düşük tutulmalı, sadece özet gösterilmeli.
- [ ] Alan adı (ör. parselrehberi.com) ve e-posta gönderim alan adı doğrulaması
- [ ] İlk gerçek `npm run tara` ile örnek verinin değiştirilmesi
