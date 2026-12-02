import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { Wizard } from "./Wizard";
import { loadRules } from "@/lib/rules";

export const metadata: Metadata = {
  title: "Bu arazide ne yapabilirim?",
  description: "5 soruda tarlanıza bağ evi, depo, sera, kümes, konteyner, güneş paneli, çit, kuyu yapılıp yapılamayacağına dair genel bir özet. Bilgi amaçlıdır.",
  alternates: { canonical: "/ne-yapabilirim" },
};

export default function NePage() {
  const rules = loadRules();
  const pending = Object.values(rules.esikler).filter((e) => e.deger == null).length;
  return (
    <Page>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg pointer-events-none [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
        <div className="wrap-narrow relative pt-14 sm:pt-20 pb-24">
          <div className="eyebrow anim-up">5 soruluk test</div>
          <h1 className="t-display mt-4 anim-up" style={{ animationDelay: ".06s" }}>Bu arazide <Accent>ne yapabilirim?</Accent></h1>
          <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>
            Bağ evi, depo, sera, kümes, konteyner, güneş paneli, çit, kuyu ve bölünme için genel bir yol haritası. Sonuç bilgi amaçlıdır; resmî karar tarım müdürlüğü ve belediyenindir.
          </p>
          {pending > 0 && (
            <p className="mt-4 badge badge-sample !text-[13px] !whitespace-normal !leading-snug !py-2 !px-3 anim-up" style={{ animationDelay: ".16s" }}>
              {pending} mevzuat eşiği henüz doğrulanmadı. Bu eşiklere bağlı sonuçlar “Belirsiz” olarak görünür.
            </p>
          )}
          <div className="mt-10 anim-up" style={{ animationDelay: ".2s" }}>
            <Suspense><Wizard rules={rules} /></Suspense>
          </div>
        </div>
      </section>
    </Page>
  );
}
