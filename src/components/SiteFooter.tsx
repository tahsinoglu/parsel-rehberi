import Link from "next/link";
import { Logo } from "./Logo";
import { meta } from "@/lib/data";
import { dateTr } from "@/lib/format";

export const DISCLAIMER =
  "İlan fiyatları pazarlık öncesi istenen fiyattır, gerçekleşen satış değildir. Bilgiler bilgilendirme amaçlıdır; resmî işlemlerde tapu müdürlüğü, belediye ve il/ilçe tarım müdürlüğü belgeleri esastır.";

const COLS = [
  { t: "Keşfet", l: [["/harita", "Harita"], ["/kocaeli/kandira", "Kandıra köyleri"], ["/ilan-kontrol", "Bu ilan makul mu?"], ["/ne-yapabilirim", "Bu arazide ne yapabilirim?"]] },
  { t: "Takip", l: [["/bulten", "Haftalık bülten"], ["/alarm", "Arazi alarmı"], ["/rehber", "Rehber yazıları"]] },
  { t: "Hakkında", l: [["/veri-kaynaklari", "Veri kaynakları ve yöntem"], ["/hakkinda", "Biz kimiz?"], ["/kvkk", "KVKK aydınlatma metni"], ["/iletisim", "İletişim"]] },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-soft">
      <div className="wrap py-14 grid gap-10 md:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 small muted">
            İstanbul’a yakın köylerde tarla, bahçe ve küçük arsa arayanlar için ilan geçmişi, köy fiyatları ve saha bilgisi. Kayıt gerekmez.
          </p>
          <p className="mt-3 tiny muted">Son güncelleme: {dateTr(meta.lastScan)}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
          {COLS.map((c) => (
            <div key={c.t}>
              <div className="eyebrow !text-muted">{c.t}</div>
              <ul className="mt-3 space-y-1 list-none p-0 m-0">
                {c.l.map(([h, t]) => (
                  <li key={h}>
                    <Link href={h} className="inline-block py-1.5 small font-semibold no-underline text-ink-2 hover:text-accent-ink transition-colors">
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap py-6 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <p className="tiny muted max-w-3xl m-0">{DISCLAIMER}</p>
          <p className="tiny muted m-0 md:text-right shrink-0">
            Harita verisi © OpenStreetMap katkıcıları (ODbL)
          </p>
        </div>
      </div>
    </footer>
  );
}
