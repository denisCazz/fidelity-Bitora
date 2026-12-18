import type { MetadataRoute } from "next";

/** Per «Aggiungi alla schermata Home»: la pagina delle tessere si apre come un'app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fidelity by Bitora",
    short_name: "Fidelity",
    description: "Le tue tessere fedeltà dei negozi Bitora, sempre nel telefono.",
    start_url: "/tessere",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#0f172a",
    lang: "it",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
