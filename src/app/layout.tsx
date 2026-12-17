import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { appUrl } from "@/lib/config";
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
  title: { default: "Fidelity by Bitora — tessere fedeltà digitali", template: "%s · Fidelity by Bitora" },
  description:
    "Crea la tessera fedeltà digitale della tua attività: i clienti inquadrano il QR in negozio e la aggiungono ad Apple Wallet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={outfit.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
