# parsel-rehberi — çalışma kuralları

- Şartname: proje sahibinin hazırladığı ürün şartnamesi (Kandıra, tarla odaklı). Kararlar `DECISIONS.md`'de.
- **Görünüm:** Lezzet Günleri / Matvuu çizgisi. Gövde `Plus Jakarta Sans`, vurgu satırları `Playfair Display` italik (`.serif-accent`, `<Accent>`). Renkler `src/app/globals.css` `:root` tokenlarında. Mor gradyan, emoji ikon, stok fotoğraf yok. Yazı tipi/renk değişikliği için önce onay alın.
- **Geçişler:** Her sayfa `<Page>` ile sarılır (React `ViewTransition`). İleri giden linklerde `transitionTypes={["nav-forward"]}`, geri dönüşte `["nav-back"]`.
- **Veri:** Site `data/*.json` okur; yeni alan eklerken `src/lib/types.ts` ve `scripts/` birlikte güncellenir. Mevzuat eşikleri asla tahminle doldurulmaz (`config/rules.yaml`).
- **Hukuk:** İlan fotoğrafı/açıklaması kopyalanmaz; Sahibinden otomatik taranmaz.
- Test: `npm test` · Tip kontrolü: `npm run typecheck`
