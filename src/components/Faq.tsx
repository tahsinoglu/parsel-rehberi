import { Icon } from "./Icon";

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-[var(--line)] border-y border-line">
      {items.map((it) => (
        <details key={it.q} className="group py-1">
          <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none font-bold text-[17px] [&::-webkit-details-marker]:hidden">
            {it.q}
            <span className="grid place-items-center w-8 h-8 rounded-full bg-soft shrink-0 transition-transform duration-500 ease-[var(--spring)] group-open:rotate-180"><Icon name="chevronDown" size={16} /></span>
          </summary>
          <p className="muted mt-0 pb-4 pr-10 anim-up">{it.a}</p>
        </details>
      ))}
    </div>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
