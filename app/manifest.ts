import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GiftMate — Find your GiftMate",
    short_name: "GiftMate",
    description: "Find your GiftMate. Gift someone. Feel loved.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF5F7",
    theme_color: "#FF2D55",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
