import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { KatkiPicker } from "./KatkiPicker";
import { searchIndex } from "@/lib/data";

export const metadata: Metadata = {
  title: "Bildiğim bir şey var",
  description: "Kandıra köyleri hakkında saha bilgisi paylaşın: yol, elektrik, su, internet, gerçekleşen satış fiyatı. İsimsiz.",
};

export default function KatkiPage() {
  return (
    <Page>
      <section className="wrap-narrow py-14 sm:py-20">
        <div className="eyebrow anim-up">Saha bilgisi</div>
        <h1 className="t-1 mt-3 anim-up" style={{ animationDelay: ".06s" }}>Bildiğiniz bir şey mi var? <Accent>Tek tık</Accent> yeter.</h1>
        <p className="lead mt-4 anim-up" style={{ animationDelay: ".12s" }}>
          Hangi köyü biliyorsunuz? Seçin; köyün gönüllü bilirkişisi olun, yol, elektrik, su ve internet sorularını cevaplayın ya da o köyde aldığınız arazinin fiyat aralığını isimsiz paylaşın.
        </p>
        <div className="mt-8 anim-up" style={{ animationDelay: ".18s" }}>
          <KatkiPicker villages={searchIndex()} />
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-3 small">
          {[
            ["İsim istemiyoruz", "Saha cevapları ve satış kayıtları tamamen isimsizdir."],
            ["Tekil kayıt görünmez", "Satış aralığı ancak 3 kayıttan sonra, aralık olarak gösterilir."],
            ["Herkes faydalanır", "Bilginiz bir sonraki alıcının yanlış tarla almasını önler."],
          ].map(([t, d]) => (
            <div key={t} className="panel-soft p-4" data-reveal><b>{t}</b><p className="muted m-0 mt-1">{d}</p></div>
          ))}
        </div>
      </section>
    </Page>
  );
}
