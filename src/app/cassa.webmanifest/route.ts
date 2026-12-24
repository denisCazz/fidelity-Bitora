import { NextResponse } from "next/server";

/** «Aggiungi alla schermata Home» dal pannello: l'icona apre la Cassa, non le tessere dei clienti. */
export function GET() {
  return NextResponse.json(
    {
      id: "/dashboard/cassa",
      name: "Fidelity Cassa",
      short_name: "Cassa",
      description: "Timbri e premi della tua tessera fedeltà.",
      start_url: "/dashboard/cassa",
      scope: "/",
      display: "standalone",
      background_color: "#0f172a",
      theme_color: "#0f172a",
      lang: "it",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
