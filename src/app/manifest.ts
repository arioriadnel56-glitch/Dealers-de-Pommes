import type { MetadataRoute } from "next";
import { safeBrand } from "@/lib/brand";
import { getSettings } from "@/lib/shop";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let name = "DEALERS DE POMMES";
  let description = "Boutique de produits Apple.";
  let color = safeBrand(null);
  try {
    const s = await getSettings();
    name = s.shopName || name;
    description = s.tagline || s.description || description;
    color = safeBrand(s.brandColor);
  } catch {}
  return {
    id: "/",
    name,
    short_name: name.length > 14 ? name.slice(0, 12).trim() : name,
    description,
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: color,
    categories: ["shopping"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
