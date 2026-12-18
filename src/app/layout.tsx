import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { appUrl } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, geoMeta } from "@/lib/seo";
import "./globals.css";

const outfit = localFont({
  variable: "--font-outfit",
  src: [
    { path: "../../public/fonts/Outfit-Regular.ttf", weight: "400" },
    { path: "../../public/fonts/Outfit-Medium.ttf", weight: "500" },
  ],
});

export const viewport: Viewport = { themeColor: "#0f172a" };

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: `${SITE_NAME} — tessere fedeltà digitali per negozi`, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Bitora", url: "https://bitora.it" }],
  creator: "Bitora",
  publisher: "Bitora",
  keywords: [
    "tessera fedeltà digitale",
    "carta fedeltà",
    "raccolta punti",
    "timbri fedeltà",
    "Apple Wallet",
    "programma fedeltà negozi",
    "fidelizzazione clienti",
    "tessera fedeltà Carmagnola",
    "tessera fedeltà Torino",
    "Piemonte",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "it_IT",
    title: `${SITE_NAME} — tessere fedeltà digitali per negozi`,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  other: geoMeta,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={outfit.variable}>
      <body className="min-h-dvh antialiased">
        {children}
        {/* Statistiche anonime (Umami self-hosted, senza cookie): vedi informativa privacy. */}
        <Script
          src="https://umami.bitora.it/script.js"
          data-website-id="65c56c49-f322-44a1-935b-d3b0814e6845"
          strategy="afterInteractive"
          defer
        />
      </body>
    </html>
  );
}
