# Kararlar

Şartnamede belirsiz kalan noktalarda seçilen en sade / en az maliyetli seçenek. Her satır bir karar.

- **Next.js 16 (15 yerine):** Kurulum anındaki güncel kararlı sürüm. React 19.3'ün yerleşik `<ViewTransition>` bileşeni sayfa geçişleri için kullanıldı (ek animasyon kütüphanesi yok).
- **Cache Components kapalı:** `create-next-app` varsayılanı olan `cacheComponents` kapatıldı; sayfalar klasik `generateStaticParams` ile statik üretiliyor. Daha az kavram, aynı sonuç.
- **Veri kaynağı = `data/*.json`:** Site ilan/parsel/köy verisini derleme anında JSON dosyalarından okur. Veri hattı (scripts/) bu dosyaları günceller, `git push` ile yayına çıkar. Supabase yalnızca kullanıcı katkıları ve abonelikler için. Ücretsiz katman sınırlarına takılmaz, veritabanı çökse de site açık kalır.
- **Supabase yoksa yerel depo:** `SUPABASE_URL` boşsa katkılar `.yerel-veri/*.jsonl` dosyalarına yazılır (yalnızca geliştirme; Vercel'de kalıcı değildir).
- **Yönetim paneli girişi:** Supabase Auth yerine tek bir `ADMIN_PASSWORD` + imzalı çerez. Tek kullanıcı için yeterli; Supabase Auth'a geçmek kolay.
- **Yazı tipi:** Şartname tek aile öneriyordu; proje sahibinin diğer işleriyle (Lezzet Günleri, Matvuu) aynı dil için **Plus Jakarta Sans** gövde + **Playfair Display italik** vurgu satırları kullanıldı. Sayılar ve gövde tek aile.
- **Uydu altlığı:** `NEXT_PUBLIC_MAP_SATELLITE_PROVIDER=maptiler|mapbox|esri`. Esri World Imagery yalnızca geliştirme içindir (Esri'nin ücretsiz kullanımı ticari olmayan/geliştirme amaçlıdır). Üretimde MapTiler (ücretsiz katman ticari olmayan kullanım içindir, ticari kullanımda ücretli plan gerekir) ya da Mapbox (aylık ücretsiz kota, sonrası ücretli) — yayından önce güncel koşullar okunmalı. Sade harita: geliştirmede OpenStreetMap karoları (yoğun kullanım yasak), üretimde aynı sağlayıcının sokak haritası.
- **Harita etiketleri HTML ile:** MapLibre sembol katmanı için glif sunucusu gerekmesin diye m² fiyatı ve köy etiketleri HTML işaretleyici. Etiketlerde renk yanında "ucuz/ortalama/pahalı" metni var.
- **MapLibre worker:** Turbopack worker dosyasını paketleyemediği için `postinstall` ile `public/vendor/maplibre/` altına kopyalanıyor.
- **Köy konumu ve sınırı = OpenStreetMap:** `npm run koy-konum` her köyü Nominatim'de arar (saniyede ≤1 istek), gerçek merkezi ve sınır poligonunu `data/villages.json` ve `data/village-boundaries.json`'a yazar (ODbL atfı sitede). `/harita` koropleti bu sınırlarla çizilir.
- **Ana sayfa "koroplet":** Ana sayfada harita yerine ilçe medyanına göre renklenen, ucuzdan pahalıya sıralı **köy mozaiği** kullanıldı (telefonda harita yerine hızlı ve okunur). Coğrafi koroplet `/harita`'da.
- **Örnek veri:** İlk gerçek tarama yapılmadan köy sayfalarının dolu görünmesi için `npm run ornek-veri`, seed'deki gerçek köy özetlerinden ilan üretir. Her ilan `ornek: true`; sitede çizgili "Örnek veri" şeridi görünür. Örnek ilanlara **ada/parsel ve parsel çizimi üretilmez**: haritada sahte parsel göstermek yanıltıcı olduğu için ilk sürümdeki örnek geometriler kaldırıldı. Bilinen 3 ilanın gerçek ada/parseli var; parsel sayfaları çizimsiz çalışır ve "TKGM'de gör" bağlantısı verir. İlk `npm run tara` örnek ilanları siler.
- **Aykırı değer:** p1–p99 küçük örneklemde (köy başına 3–17 ilan) hiçbir şey atmadığı için ek kural: medyanın 10 katından büyük / onda birinden küçük değerler de atılır (ör. Kaymaz Erikli 49.632 TL/m²).
- **Satışta kalma süresi:** Ortalama (ilandan kalkanlar için) en az 3 kalkan ilan olunca gösterilir; o zamana kadar aktif ilanların **medyan ilan yaşı** gösterilir ve etiketi buna göre değişir.
- **İlandan kalkma:** Yalnızca o taramada taranan kategorilerdeki ilanlar için sayılır (tek kategori taraması diğerlerini "kalktı" yapmasın).
- **Köy konumu yedeği:** OSM'de bulunamayan köy için TKGM parsel merkezlerinin ortalaması; o da yoksa `approx: true` kalır ve sitede "konum yaklaşık" yazar.
- **Kategori sayfaları:** Bağ-bahçe ve arsa için köy sayfası `/kocaeli/kandira/{koy}/{kategori}` (statik). `satilik-arazi` taranır ama arayüzde ayrı sekme yok.
- **Kurallar (`config/rules.yaml`):** Hiçbir mevzuat eşiği tahminle doldurulmadı. Eşiği `null` olan bir "hayır" kuralı değerlendirilemez → sonuç "Belirsiz" + "Bu kural henüz doğrulanmadı" rozeti.
- **Satış aralığı:** "Veren alır" kayıtları fiyat kovalarıyla (ör. "1–2 milyon TL") tutulur; köyde 3 kayıt olunca 25.–75. yüzdelik kovalar aralık olarak gösterilir. Tekil kayıt asla görünmez.
- **Saha bilgisi sonuçları:** Kullanıcı cevap verdikten sonra yüzdeler görünür (önce cevap, sonra sonuç: cevabı etkilememek için).
- **Takip listesi:** Kayıtsız, `localStorage`. "Fiyatı düşerse haber ver" arazi alarmına yönlendirir.
- **Sahibinden:** Otomatik çekim yok. `/ilan-kontrol` kullanıcının yapıştırdığı metinden fiyat/m²/köy/ada-parsel ayrıştırır ve anında ön kıyas yapar; link elle işlenmek üzere kuyruğa düşer.
- **OG görselleri:** Uydu karosu derleme anında indirilemeyebileceği için parsel OG görseli koyu zemin üzerinde parsel + komşu çizimi ve fiyatla üretilir.
- **Analitik:** Plausible (çerezsiz); `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` boşsa betik yüklenmez.
- **Emlakjet'ten alınanlar (2 Aralık 2026 incelemesi):** fiyat avantajı sıralaması, Sahibinden/Emlakçıdan sekmeleri, altyapı filtreleri (ilan kartındaki "Parselli, Elektrik Hattı" gibi özellikler), takaslı ve ilan tarihi filtresi, karttaki "Yeni/Takaslı/Yola yakın" etiketleri, panelde Kaydet/Paylaş, komşu köy fiyat kıyası. Alınmayanlar: "Danışmanı Ara" düğmeleri, fotoğraflar, köye uymayan genel tanıtım metinleri. Ayrıştırıcı "Benzer İlanlar" bölümünü atlar (başka köy/kategori ilanı getirir).
- **Gönüllü köy bilirkişisi:** "Bu köyü biliyorum" başvurusu yönetici onayıyla yayına girer. Sitede adın kısaltması görünür; telefon HTML'de yer almaz, ziyaretçi "emlakçılık yapılmaz, ücret istenmez" uyarısını onaylayınca tek tek istekle verilir (saatte 12 numara sınırı, her gösterim kaydedilir). Aracılık/ücret nedeniyle 2 şikayet gelen kişi otomatik askıya alınır, yönetici inceler. Örnek veriye sahte bilirkişi konmadı; boş köylerde "gönüllü olun" çağrısı görünür.
- **Köy künyesi:** alan (OSM sınırından), kuş uçuşu uzaklıklar (Kandıra, İzmit, İstanbul FSM, Kefken; OSM noktaları), sınır komşuları (sınır noktaları 150 m'den yakın köyler). Nüfus vb. resmî veri henüz yok.
- **Satış geçmişi:** "ilandan kalkan" ilanlar satıldı diye gösterilmez ("satılmış olabilir, sahibi vazgeçmiş de olabilir"); aynı parsel yeniden ilana çıktıysa kalkmış sayılmaz.
- **Türkçe ekler:** köy adlarına ek `ek()` yardımcısıyla ünlü uyumuna göre eklenir (Sepetçi’de, Akdurak’ta, Bolu’yu).
