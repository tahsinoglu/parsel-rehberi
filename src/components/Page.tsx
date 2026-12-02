import { ViewTransition } from "react";

/**
 * Her sayfanın içeriğini saran geçiş katmanı.
 * - nav-forward / nav-back: yönlü kayma
 * - diğer gezinmeler: yumuşak yükselerek belirme
 * Başlık (site-header) sabit kalır.
 */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-in" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page-out" }}
      default="none"
    >
      <main id="icerik" className={className}>{children}</main>
    </ViewTransition>
  );
}
