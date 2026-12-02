"use client";
import { useEffect, useRef, useState } from "react";

/** Sayfa içi yapışkan bölüm menüsü; görünen bölümü vurgular, seçili sekmeyi görünür tutar. */
export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  useEffect(() => {
    const el = bar.current?.querySelector(`[data-id="${active}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);
  return (
    <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur-xl">
      <div ref={bar} className="wrap flex gap-1 overflow-x-auto no-scrollbar py-2">
        {items.map((i) => (
          <a
            key={i.id}
            data-id={i.id}
            href={`#${i.id}`}
            aria-current={active === i.id ? "true" : undefined}
            className={`relative shrink-0 rounded-[10px] px-3.5 py-2 text-[14.5px] font-bold no-underline transition-colors ${active === i.id ? "text-ink bg-soft" : "text-muted hover:text-ink"}`}
          >
            {i.label}
            <span className={`absolute left-3 right-3 -bottom-[9px] h-[2.5px] rounded-full bg-accent origin-left transition-transform duration-500 ease-[var(--spring)] ${active === i.id ? "scale-x-100" : "scale-x-0"}`} />
          </a>
        ))}
      </div>
    </div>
  );
}
