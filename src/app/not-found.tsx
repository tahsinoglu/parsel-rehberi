import Link from "next/link";
import { Page } from "@/components/Page";
import { Accent } from "@/components/Underline";

export default function NotFound() {
  return (
    <Page>
      <section className="wrap-narrow py-24 text-center">
        <div className="eyebrow">404</div>
        <h1 className="t-1 mt-4">Bu parseli <Accent>bulamadık</Accent></h1>
        <p className="lead mt-4">Sayfa taşınmış ya da ilan kalkmış olabilir.</p>
        <div className="mt-8 flex justify-center gap-2 flex-wrap">
          <Link href="/harita" className="btn btn-ink">Haritaya git</Link>
          <Link href="/kocaeli/kandira" className="btn btn-line">Köyler</Link>
        </div>
      </section>
    </Page>
  );
}
