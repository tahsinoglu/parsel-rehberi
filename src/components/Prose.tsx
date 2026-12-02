import { Page } from "./Page";
import { Accent } from "./Underline";

export function ProsePage({ eyebrow, title, accent, lead, children }: { eyebrow: string; title: string; accent?: string; lead?: string; children: React.ReactNode }) {
  return (
    <Page>
      <article className="wrap-narrow pt-14 sm:pt-20 pb-24">
        <div className="eyebrow anim-up">{eyebrow}</div>
        <h1 className="t-1 mt-4 anim-up" style={{ animationDelay: ".06s" }}>{title}{accent && <> <Accent>{accent}</Accent></>}</h1>
        {lead && <p className="lead mt-5 anim-up" style={{ animationDelay: ".12s" }}>{lead}</p>}
        <hr className="divider my-10" />
        <div className="prose anim-up" style={{ animationDelay: ".16s" }}>{children}</div>
      </article>
    </Page>
  );
}
