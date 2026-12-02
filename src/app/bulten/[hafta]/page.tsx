import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Page } from "@/components/Page";
import { Icon } from "@/components/Icon";
import { SubscribeForm } from "@/components/forms";
import { bulletins } from "@/lib/content";
import { dateTr } from "@/lib/format";

export function generateStaticParams() {
  const b = bulletins();
  return b.length ? b.map((x) => ({ hafta: x.slug })) : [{ hafta: "yok" }];
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ hafta: string }> }): Promise<Metadata> {
  const { hafta } = await params;
  const b = bulletins().find((x) => x.slug === hafta);
  return b ? { title: b.title, description: b.summary, openGraph: { images: [`/og/bulten-${b.slug}.png`] } } : {};
}

export default async function BultenSayfa({ params }: { params: Promise<{ hafta: string }> }) {
  const { hafta } = await params;
  const b = bulletins().find((x) => x.slug === hafta);
  if (!b) notFound();
  return (
    <Page>
      <article className="wrap-narrow pt-10 pb-20">
        <Link href="/bulten" transitionTypes={["nav-back"]} className="link-arrow tiny muted"><Icon name="arrowLeft" size={15} /> Bülten arşivi</Link>
        <div className="eyebrow mt-6">{dateTr(b.date)} · {b.slug}. hafta</div>
        <h1 className="t-1 mt-3">{b.title}</h1>
        <hr className="divider my-8" />
        <div className="prose"><MDXRemote source={b.body} options={{ mdxOptions: { format: "md" } }} /></div>
        <div className="mt-12 card card-pad">
          <div className="font-extrabold text-[19px]">Her hafta e-postanıza gelsin</div>
          <div className="mt-4"><SubscribeForm source={`bulten-${b.slug}`} /></div>
        </div>
      </article>
    </Page>
  );
}
