import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { PwaRegister } from "@/components/pwa";
import { safeBrand } from "@/lib/brand";
import { appUrl, noIndex } from "@/lib/site-url";
import { getSettings } from "@/lib/shop";

// Les données viennent toujours de PostgreSQL : aucune page n'est figée au build.
export const dynamic = "force-dynamic";

export async function generateViewport(): Promise<Viewport> {
  let themeColor = safeBrand(null);
  try { themeColor = safeBrand((await getSettings()).brandColor); } catch {}
  return { themeColor, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export async function generateMetadata(): Promise<Metadata> {
  let name = "DEALERS DE POMMES";
  let description = "Boutique de produits Apple à Cotonou, Bénin.";
  let icon: string | undefined;
  try {
    const s = await getSettings();
    name = s.shopName || name;
    description = s.description || description;
    icon = s.logoUrl ?? undefined;
  } catch {}
  return {
    metadataBase: new URL(appUrl()),
    ...(noIndex() ? { robots: { index: false, follow: false } } : {}),
    applicationName: name,
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
    title: { default: name, template: `%s · ${name}` },
    description,
    icons: { icon: icon ?? "/pwa-icon/192", apple: "/pwa-icon/512" },
    ...(icon ? { openGraph: { images: [icon] } } : {}),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let brand = safeBrand(null);
  try { brand = safeBrand((await getSettings()).brandColor); } catch {}
  return (
    <html lang="fr" style={{ "--brand": brand } as React.CSSProperties}>
      <body className="min-h-dvh">{children}<PwaRegister /></body>
    </html>
  );
}
