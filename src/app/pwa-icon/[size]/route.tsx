import { ImageResponse } from "next/og";
import { safeBrand } from "@/lib/brand";
import { getSettings } from "@/lib/shop";

export const dynamic = "force-dynamic";

// Icône de l'application : couleur de la boutique + initiales du nom (générée, aucun fichier image dans le projet).
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const maskable = size === "maskable";
  const px = maskable ? 512 : size === "192" ? 192 : size === "512" ? 512 : 0;
  if (!px) return new Response("Not found", { status: 404 });

  let name = "DP";
  let color = safeBrand(null);
  try {
    const s = await getSettings();
    name = s.shopName || name;
    color = safeBrand(s.brandColor);
  } catch {}
  const initials = name.split(/\s+/).filter((w) => /\p{L}/u.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "DP";
  // Maskable : le motif reste dans la zone sûre (80 %), le fond remplit tout le carré.
  const fontSize = Math.round(px * (maskable ? 0.34 : 0.42));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: color, color: "#fff", fontSize, fontWeight: 800, letterSpacing: -2, borderRadius: maskable ? 0 : px * 0.22 }}>
        {initials}
      </div>
    ),
    { width: px, height: px, headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" } },
  );
}
