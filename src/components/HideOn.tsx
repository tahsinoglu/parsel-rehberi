"use client";
import { usePathname } from "next/navigation";

/** Harita gibi tam ekran sayfalarda alt bilgiyi gizler. */
export function HideOn({ prefixes, children }: { prefixes: string[]; children: React.ReactNode }) {
  const path = usePathname();
  if (prefixes.some((p) => path.startsWith(p))) return null;
  return <>{children}</>;
}
