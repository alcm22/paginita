import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Paginita",
    short_name: "Paginita",
    description: "Tu espacio para compartir publicaciones, fotos y mensajes.",
    start_url: "/inicio",
    display: "standalone",
    background_color: "#0d1410",
    theme_color: "#0d1410",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}