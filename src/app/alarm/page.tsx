import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { StatusNote } from "@/components/StatusNote";
import { AlarmForm } from "./AlarmForm";
import { searchIndex } from "@/lib/data";

export const metadata: Metadata = {
  title: "Arazi alarmı",
  description: "Köy, bütçe, m² ve tapu tipine göre alarm kurun; Kandıra’da uygun yeni tarla ilanı çıkınca e-postayla haber verelim. Ücretsiz.",
  alternates: { canonical: "/alarm" },
};

export default function AlarmPage() {
  return (
    <Page>
      <section className="wrap-narrow pt-14 sm:pt-20 pb-24">
        <StatusNote />
        <div className="eyebrow anim-up">Ücretsiz ve sınırsız</div>
        <h1 className="t-display mt-4 anim-up" style={{ animationDelay: ".06s" }}>Aradığınız tarla çıkınca <Accent>haber verelim</Accent></h1>
        <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>
          Köyleri, bütçenizi ve istediğiniz büyüklüğü seçin. Haftalık taramadan sonra eşleşen yeni ilanları, köy medyanına göre ne kadar ucuz ya da pahalı olduklarını ve kaç gündür satışta olduklarını yazarak gönderiyoruz.
        </p>
        <div className="mt-10 anim-up" style={{ animationDelay: ".18s" }}>
          <Suspense><AlarmForm villages={searchIndex()} /></Suspense>
        </div>
      </section>
    </Page>
  );
}
