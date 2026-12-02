import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Giriş", robots: { index: false } };

export default function GirisPage() {
  return (
    <Page>
      <section className="wrap-narrow pt-14 sm:pt-20 pb-24 max-w-[560px]">
        <div className="eyebrow anim-up">Şifre yok</div>
        <h1 className="t-1 mt-3 anim-up" style={{ animationDelay: ".06s" }}>E-postanıza bir <Accent>bağlantı</Accent> gönderelim</h1>
        <p className="lead mt-4 anim-up" style={{ animationDelay: ".12s" }}>
          Köyleri takip etmek, bildirim almak, köy sohbetine yazmak ve gönüllü bilirkişi olmak için giriş yapın. Herkes aynı yerden girer; bilirkişi ve yönetici araçları hesabınızda açılır.
        </p>
        <div className="mt-8 anim-up" style={{ animationDelay: ".18s" }}>
          <Suspense><LoginForm /></Suspense>
        </div>
      </section>
    </Page>
  );
}
