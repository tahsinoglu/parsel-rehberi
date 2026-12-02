import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SampleBar } from "@/components/SampleBar";
import { RevealObserver } from "@/components/RevealObserver";
import { HideOn } from "@/components/HideOn";
import { siteConfig } from "@/lib/config";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-jakarta", weight: ["400", "500", "600", "700", "800"] });
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext"], variable: "--font-playfair", style: ["italic"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: "Parsel Rehberi · Kandıra tarla fiyatları, parsel parsel", template: "%s · Parsel Rehberi" },
  description:
    "İstanbul’a yakın köylerde satılık tarla ve bahçe ilanlarını gerçek parsel sınırlarıyla, ilan geçmişiyle ve köy medyan fiyatıyla görün. Kandıra’nın tüm köyleri.",
  openGraph: { type: "website", locale: "tr_TR", siteName: "Parsel Rehberi" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1511" },
  ],
};

// Tema, sayfa çizilmeden önce uygulanır (yanıp sönme olmasın)
const themeScript = `try{var t=localStorage.getItem('tema');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${jakarta.variable} ${playfair.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN && (
          <script defer data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} src="https://plausible.io/js/script.js" />
        )}
      </head>
      <body className="min-h-dvh flex flex-col">
        <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] btn btn-ink btn-sm">
          İçeriğe geç
        </a>
        <SampleBar />
        <SiteHeader />
        {children}
        <HideOn prefixes={["/harita"]}>
          <SiteFooter />
        </HideOn>
        <RevealObserver />
      </body>
    </html>
  );
}
