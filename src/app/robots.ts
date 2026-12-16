import type { MetadataRoute } from "next";
import { appUrl, noIndex } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const base = appUrl();
  if (noIndex()) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/offline"] }, sitemap: `${base}/sitemap.xml` };
}
