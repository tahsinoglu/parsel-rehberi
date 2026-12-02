import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Page } from "@/components/Page";
import { Icon } from "@/components/Icon";
import { SponsorSlot } from "@/components/SponsorSlot";
import { SubscribeForm } from "@/components/forms";
import { posts } from "@/lib/content";
import { getVillage, villageStats } from "@/lib/data";
import { ppm2 } from "@/lib/format";

export function generateStaticParams() {
  return posts().map((p) => ({ slug: p.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = posts().find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.description, alternates: { canonical: `/rehber/${p.slug}` } } : {};
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = posts();
  const i = all.findIndex((x) => x.slug === slug);
  const p = all[i];
  if (!p) notFound();
  const next = all[(i + 1) % all.length];
  const koyler = p.koyler.map((k) => getVillage(k)).filter(Boolean);
  return (
    <Page>
      <article className="wrap-narrow pt-10 sm:pt-14 pb-20">
        <Link href="/rehber" transitionTypes={["nav-back"]} className="link-arrow tiny muted"><Icon name="arrowLeft" size={15} /> Rehber</Link>
        <div className="mt-6 flex items-center gap-2">
          <span className="eyebrow">Rehber · {String(i + 1).padStart(2, "0")}</span>
          {p.taslak && <span className="badge badge-soft">Taslak</span>}
        </div>
        <ViewTransition name={`rehber-${p.slug}`} share="morph" default="none">
          <h1 className="t-1 mt-3">{p.title}</h1>
        </ViewTransition>
        <p className="lead mt-4">{p.description}</p>
        <hr className="divider my-8" />
        <div className="prose anim-up" style={{ animationDelay: ".1s" }}>
          <MDXRemote source={p.body} />
        </div>
        <div className="my-10"><SponsorSlot slot="rehber-ici" /></div>
        <aside className="panel-soft p-6 mt-12">
          <div className="font-extrabold text-[19px]">Sıradaki adım</div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link href="/ne-yapabilirim" className="card card-hover p-4 no-underline"><b>Bu arazide ne yapabilirim?</b><p className="small muted m-0 mt-1">5 soruluk test</p></Link>
            {koyler.map((v) => {
              const s = villageStats(v!.slug);
              return (
                <Link key={v!.slug} href={`/kocaeli/kandira/${v!.slug}`} className="card card-hover p-4 no-underline">
                  <b>{v!.name} tarla fiyatları</b>
                  <p className="small muted m-0 mt-1">{s.enough ? `Medyan ${ppm2(s.summary!.median)}` : `${s.activeCount} ilan`}</p>
                </Link>
              );
            })}
          </div>
        </aside>
        <div className="mt-10 card card-pad">
          <div className="font-extrabold text-[19px]">Haftalık bülten</div>
          <p className="small muted mt-1 mb-4">Yeni rehber yazıları ve haftanın tarlaları her pazartesi.</p>
          <SubscribeForm source={`rehber-${p.slug}`} />
        </div>
        <Link href={`/rehber/${next.slug}`} transitionTypes={["nav-forward"]} className="mt-10 card card-hover p-6 flex items-center justify-between gap-4 no-underline">
          <span><span className="tiny muted font-bold block">Sonraki yazı</span><span className="font-extrabold text-[18px]">{next.title}</span></span>
          <Icon name="arrow" />
        </Link>
      </article>
    </Page>
  );
}
