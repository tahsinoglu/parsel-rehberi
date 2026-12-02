import Link from "next/link";

/** Logo: kırmızı sınırlı tek parsel + yazı. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 no-underline" aria-label="Parsel Rehberi ana sayfa" transitionTypes={["nav-back"]}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--ink)" />
        <path d="M7 21.5 10.5 8.5l13 3-2.5 12z" fill="var(--accent)" fillOpacity=".22" stroke="#e5484d" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M10.5 8.5 7 21.5M23.5 11.5 21 23.5" stroke="var(--bg)" strokeOpacity=".35" strokeWidth="1" />
      </svg>
      {!compact && (
        <span className="text-[17.5px] font-extrabold tracking-[-0.03em] text-ink">
          Parsel<span className="serif-accent font-semibold text-accent-ink"> Rehberi</span>
        </span>
      )}
    </Link>
  );
}
