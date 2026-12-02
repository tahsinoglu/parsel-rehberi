import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { SubscribeForm } from "@/components/forms";
import { StatusNote } from "@/components/StatusNote";
import { Icon } from "@/components/Icon";
import { bulletins } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { dateTr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Haftalık bülten",
  description: "Kandıra’da her hafta yeni tarla ilanları, fiyatı düşenler, köy medyanının en altındakiler. Ücretsiz, tek tıkla çıkış.",
  alternates: { canonical: "/bulten" },
};

export default function BultenPage() {
  const all = bulletins();
  return (
    <Page>
      <section className="wrap pt-14 sm:pt-20 pb-24 grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <StatusNote />
          <div className="eyebrow anim-up">Her pazartesi · ücretsiz</div>
          <h1 className="t-display mt-4 anim-up" style={{ animationDelay: ".06s" }}>Haftanın tarlaları, <Accent>e-postanızda</Accent></h1>
          <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>Beş dakikada okunur: bu hafta kaç yeni ilan çıktı, hangilerinin fiyatı düştü, köy medyanının en altındakiler ve bir köy tanıtımı.</p>
          <div className="mt-8 max-w-xl anim-up" style={{ animationDelay: ".18s" }}>
            <SubscribeForm source="bulten-sayfasi" />
            <p className="tiny muted mt-3">Çift onaylıdır: e-postanıza gelen bağlantıya dokunmadan kayıt tamamlanmaz. Her e-postada tek tıkla çıkış bağlantısı var.</p>
          </div>
          {siteConfig.whatsappChannel && (
            <a href={siteConfig.whatsappChannel} className="mt-6 btn btn-line"><Icon name="whatsapp" /> WhatsApp kanalı</a>
          )}
        </div>
        <div>
          <h2 className="t-3">Arşiv</h2>
          {all.length ? (
            <ul className="list-none m-0 p-0 mt-4 space-y-2">
              {all.map((b, i) => (
                <li key={b.slug} data-reveal style={{ ["--d" as string]: `${i * 50}ms` }}>
                  <Link href={`/bulten/${b.slug}`} transitionTypes={["nav-forward"]} className="card card-hover block p-5 no-underline">
                    <div className="tiny muted font-bold">{dateTr(b.date)} · {b.slug}. hafta</div>
                    <div className="font-extrabold text-[18px] mt-1">{b.title}</div>
                    {b.summary && <p className="small muted m-0 mt-1">{b.summary}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-3">İlk bülten yakında.</p>
          )}
        </div>
      </section>
    </Page>
  );
}
