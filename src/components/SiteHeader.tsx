"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

const NAV = [
  { href: "/harita", label: "Harita" },
  { href: "/kocaeli/kandira", label: "Köyler" },
  { href: "/ne-yapabilirim", label: "Ne yapabilirim?" },
  { href: "/rehber", label: "Rehber" },
  { href: "/bulten", label: "Bülten" },
];

export function SiteHeader() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const isMap = path.startsWith("/harita");

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const solid = scrolled || isMap || open;

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={`sticky top-0 z-50 transition-[background,box-shadow,border-color] duration-300 border-b ${
        solid ? "bg-[color-mix(in_srgb,var(--bg)_86%,transparent)] backdrop-blur-xl border-line" : "bg-transparent border-transparent"
      }`}
    >
      <div className={`${isMap ? "px-4" : "wrap"} flex h-[var(--header-h)] items-center justify-between gap-3`}>
        <Logo />
        <nav aria-label="Ana menü" className="hidden lg:flex items-center gap-1">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                transitionTypes={["nav-forward"]}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-[10px] px-3.5 py-2.5 text-[15px] font-semibold no-underline transition-colors ${
                  active ? "text-ink" : "text-muted hover:text-ink hover:bg-soft"
                }`}
              >
                {n.label}
                <span
                  className={`absolute left-3.5 right-3.5 -bottom-[3px] h-[2.5px] rounded-full bg-accent origin-left transition-transform duration-500 ease-[var(--spring)] ${
                    active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <UserMenu />
          <Link href="/ilan-kontrol" transitionTypes={["nav-forward"]} className="btn btn-ink btn-sm hidden sm:inline-flex">
            İlan makul mu?
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm lg:hidden !px-3"
            aria-expanded={open}
            aria-controls="mobil-menu"
            aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "x" : "menu"} size={22} />
          </button>
        </div>
      </div>
      <div
        id="mobil-menu"
        className={`lg:hidden overflow-hidden transition-[max-height,opacity] duration-500 ease-[var(--spring)] ${open ? "max-h-[80vh] opacity-100" : "max-h-0 opacity-0"}`}
      >
        <nav aria-label="Mobil menü" className="wrap pb-6 pt-1 flex flex-col">
          {[...NAV, { href: "/forum", label: "Köy sohbetleri" }, { href: "/ilan-kontrol", label: "Bu ilan makul mu?" }, { href: "/hesabim", label: "Hesabım" }].map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center justify-between border-b border-line py-4 text-[19px] font-bold no-underline"
              style={{ transition: `transform .5s var(--spring) ${i * 35}ms, opacity .4s ${i * 35}ms`, transform: open ? "none" : "translateY(-8px)", opacity: open ? 1 : 0 }}
            >
              {n.label}
              <Icon name="chevronRight" className="text-muted" />
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
