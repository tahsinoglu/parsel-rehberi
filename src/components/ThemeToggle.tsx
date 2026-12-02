"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  function toggle() {
    const next = !dark;
    setDark(next);
    const apply = () => {
      document.documentElement.dataset.theme = next ? "dark" : "light";
    };
    // Tema geçişi de yumuşak olsun
    const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (d.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(apply);
    else apply();
    try {
      localStorage.setItem("tema", next ? "dark" : "light");
    } catch {}
    window.dispatchEvent(new Event("temachange"));
  }
  return (
    <button type="button" onClick={toggle} className="btn btn-ghost btn-sm !px-3" aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}>
      <Icon name={dark ? "sun" : "moon"} size={19} />
    </button>
  );
}
