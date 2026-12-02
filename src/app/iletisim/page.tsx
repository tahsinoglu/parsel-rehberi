import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "İletişim", alternates: { canonical: "/iletisim" } };

export default function IletisimPage() {
  return (
    <Page>
      <section className="wrap-narrow pt-14 sm:pt-20 pb-24">
        <div className="eyebrow anim-up">İletişim</div>
        <h1 className="t-1 mt-4 anim-up" style={{ animationDelay: ".06s" }}>Bir hata mı gördünüz, bir <Accent>fikriniz</Accent> mi var?</h1>
        <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>Yazın, okuyoruz. İlanlarla ilgili hatalar için parsel sayfasındaki “Bilgi hatalı” düğmesi daha hızlıdır.</p>
        <div className="mt-10 anim-up" style={{ animationDelay: ".18s" }}><ContactForm /></div>
      </section>
    </Page>
  );
}
