import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HTracker",
    short_name: "HTracker",
    description: "Track anything, beautifully.",
    start_url: "/dashboard",
    display: "standalone",
    orientation: "any",
    background_color: "#07070a",
    theme_color: "#07070a",
    categories: ["productivity", "lifestyle", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
