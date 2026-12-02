import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { Icon } from "@/components/Icon";
import { posts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Rehber: tarla alırken bilinmesi gerekenler",
  description: "Hisseli tapu, geçit hakkı, bağ evi, konteyner, kuyu, elektrik, sınır aplikasyonu: hobi bahçesi ve küçük arazi alırken sade rehberler.",
  alternates: { canonical: "/rehber" },
};

export default function RehberPage() {
  const all = posts();
  return (
    <Page>
      <section className="wrap pt-14 sm:pt-20 pb-24">
        <div className="max-w-3xl">
          <div className="eyebrow anim-up">Rehber</div>
          <h1 className="t-display mt-4 anim-up" style={{ animationDelay: ".06s" }}>Tarla almadan önce <Accent>okuyun</Accent></h1>
          <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>Hukuk dilinden arındırılmış, kısa ve uygulamalı yazılar. Her yazının sonunda ilgili köylere ve “Ne yapabilirim?” testine bağlantı var.</p>
        </div>
        <ol className="list-none m-0 p-0 mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {all.map((p, i) => (
            <li key={p.slug} data-reveal style={{ ["--d" as string]: `${(i % 6) * 50}ms` }}>
              <Link href={`/rehber/${p.slug}`} transitionTypes={["nav-forward"]} className="card card-hover group h-full p-6 flex flex-col no-underline">
                <div className="flex items-center justify-between">
                  <span className="serif-accent text-accent-ink text-[26px] leading-none">{String(i + 1).padStart(2, "0")}</span>
                  {p.taslak && <span className="badge badge-soft">Taslak</span>}
                </div>
                <ViewTransition name={`rehber-${p.slug}`} share="morph" default="none">
                  <h2 className="text-[20px] font-extrabold tracking-tight mt-4 leading-snug">{p.title}</h2>
                </ViewTransition>
                <p className="small muted mt-2 mb-5">{p.description}</p>
                <span className="mt-auto link-arrow small">Oku <Icon name="arrow" /></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Page>
  );
}
