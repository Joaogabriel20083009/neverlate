import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NeverLate",
    short_name: "NeverLate",
    description: "Never miss what matters.",
    lang: "pt-BR",
    start_url: "/hoje",
    display: "standalone",
    background_color: "#f5f5f7",
    theme_color: "#4f46d8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
