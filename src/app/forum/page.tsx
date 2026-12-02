import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";
import { LatestPosts } from "@/components/Forum";
import { villages } from "@/lib/data";

export const metadata: Metadata = { title: "Köy sohbetleri", description: "Kandıra köyleri hakkında sorular, saha bilgileri ve uyarılar. Köyü bilenlerden.", alternates: { canonical: "/forum" } };

export default function ForumPage() {
  const names = Object.fromEntries(villages.map((v) => [v.slug, v.name]));
  return (
    <Page>
      <section className="wrap pt-14 sm:pt-20 pb-24 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="eyebrow anim-up">Köy sohbetleri</div>
          <h1 className="t-1 mt-3 anim-up" style={{ animationDelay: ".06s" }}>Köyü bilenlere <Accent>sorun</Accent></h1>
          <p className="lead mt-4 anim-up" style={{ animationDelay: ".12s" }}>Her köyün kendi sohbeti var. Yol, su, sınır, komşuluk; tecrübesi olanlar cevaplıyor. Satış ilanı ve telefon numarası paylaşılamaz.</p>
          <div className="mt-8"><LatestPosts names={names} /></div>
        </div>
        <aside className="lg:pt-[52px]">
          <div className="card card-pad">
            <div className="font-bold">Bir köy seçin</div>
            <ul className="list-none m-0 p-0 mt-3 max-h-[480px] overflow-y-auto divide-y divide-[var(--line)]">
              {villages.map((v) => (
                <li key={v.slug}><Link href={`/kocaeli/kandira/${v.slug}#sohbet`} className="flex justify-between py-2.5 no-underline font-semibold hover:text-accent-ink">{v.name}<span className="muted">›</span></Link></li>
              ))}
            </ul>
          </div>
        </aside>
      </section>
    </Page>
  );
}
