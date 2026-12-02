"use client";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import { normalizeVillage } from "@/lib/text";

type V = { slug: string; name: string; n: number };
type P = { key: string; village: string; villageName: string; ada: string; parsel: string };

const URL_RE = /(https?:\/\/|www\.)\S+|(emlakjet|sahibinden|hepsiemlak)\.com/i;
const AP_RE = /(\d{1,5})\s*(?:ada)?\s*[\/\-\s,]\s*(\d{1,5})/i;

/** Tek kutu: köy adı, ada/parsel ya da ilan linki. */
export function SearchBox({ villages, parcels, size = "lg", autoFocus = false }: { villages: V[]; parcels: P[]; size?: "lg" | "md"; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const isUrl = URL_RE.test(q);
  const ap = !isUrl ? q.match(AP_RE) : null;

  const results = useMemo(() => {
    if (!q.trim() || isUrl) return [] as { href: string; title: string; sub: string; kind: string }[];
    const out: { href: string; title: string; sub: string; kind: string }[] = [];
    const words = q.replace(AP_RE, " ").trim();
    const nq = normalizeVillage(words);
    if (ap) {
      const [, ada, parsel] = ap;
      for (const p of parcels) {
        if (p.ada === ada && p.parsel === parsel && (!nq || normalizeVillage(p.villageName).includes(nq))) {
          out.push({ href: `/parsel/${p.key}`, title: `${p.villageName} ${p.ada} ada / ${p.parsel} parsel`, sub: "Satılık parsel", kind: "parsel" });
        }
      }
    }
    if (nq) {
      const vs = villages
        .map((v) => ({ v, s: normalizeVillage(v.name) }))
        .filter(({ s }) => s.includes(nq))
        .sort((a, b) => Number(!a.s.startsWith(nq)) - Number(!b.s.startsWith(nq)) || b.v.n - a.v.n)
        .slice(0, 6);
      for (const { v } of vs) out.push({ href: `/kocaeli/kandira/${v.slug}`, title: v.name, sub: v.n ? `${v.n} aktif tarla ilanı` : "Henüz ilan yok", kind: "koy" });
    }
    return out.slice(0, 7);
  }, [q, isUrl, ap, villages, parcels]);

  function go(href: string) {
    setOpen(false);
    router.push(href, { transitionTypes: ["nav-forward"] });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return inputRef.current?.focus();
    if (isUrl) return go(`/ilan-kontrol?url=${encodeURIComponent(q.trim())}`);
    if (results[hi]) return go(results[hi].href);
    if (ap) return go(`/harita?ara=${encodeURIComponent(q.trim())}`);
  }

  const big = size === "lg";
  return (
    <form onSubmit={submit} className="relative w-full" role="search">
      <label htmlFor={listId + "-in"} className="sr-only">Köy adı, ada/parsel ya da ilan linki</label>
      <div
        className={`flex items-center gap-2 rounded-[18px] border-[1.5px] border-line bg-card transition-[border-color,box-shadow] duration-300 focus-within:border-ink focus-within:shadow-[0_0_0_5px_rgb(217_130_43_/_0.18)] ${
          big ? "p-2 pl-5 shadow-[var(--sh-float)]" : "p-1.5 pl-4"
        }`}
      >
        <Icon name={isUrl ? "link" : "search"} size={big ? 22 : 19} className="text-muted shrink-0" />
        <input
          ref={inputRef}
          id={listId + "-in"}
          value={q}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            if (e.key === "Escape") setOpen(false);
          }}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder={big ? "Köy adı, ada/parsel ya da ilan linki" : "Köy, ada/parsel, ilan linki"}
          className={`min-w-0 flex-1 bg-transparent outline-none font-semibold text-ink placeholder:text-muted placeholder:font-medium ${big ? "text-[17px] sm:text-[19px] h-12" : "text-[16px] h-10"}`}
        />
        <button type="submit" className={`btn ${isUrl ? "btn-accent" : "btn-ink"} ${big ? "" : "btn-sm"} shrink-0`}>
          {isUrl ? "İlanı kontrol et" : <><span className="hidden sm:inline">Ara</span><Icon name="arrow" className="sm:hidden" /></>}
        </button>
      </div>
      {isUrl && (
        <p className="mt-2 small font-semibold text-accent-ink anim-up">Link algılandı: “Bu ilan makul mu?” sayfasında kontrol edelim.</p>
      )}
      {open && results.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-40 left-0 right-0 mt-2 list-none m-0 p-1.5 card shadow-[var(--sh-float)] anim-pop origin-top">
          {results.map((r, i) => (
            <li key={r.href} role="option" aria-selected={i === hi}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); go(r.href); }}
                onMouseEnter={() => setHi(i)}
                className={`w-full text-left flex items-center gap-3 rounded-[12px] px-3 py-2.5 min-h-[48px] transition-colors ${i === hi ? "bg-soft" : ""}`}
              >
                <span className="grid place-items-center w-9 h-9 rounded-[10px] bg-ink text-[var(--bg)] shrink-0">
                  <Icon name={r.kind === "parsel" ? "grid" : "pin"} size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold truncate">{r.title}</span>
                  <span className="block tiny muted">{r.sub}</span>
                </span>
                <Icon name="chevronRight" className="ml-auto text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
