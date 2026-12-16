// Couleurs proposées dans Paramètres : toutes ont un contraste suffisant avec du texte blanc.
export const BRAND_PRESETS = [
  { name: "Bleu", value: "#0066E6" },
  { name: "Indigo", value: "#4F46E5" },
  { name: "Graphite", value: "#27272A" },
  { name: "Vert", value: "#0E8F5A" },
  { name: "Orange", value: "#D9480F" },
  { name: "Rouge", value: "#D3263A" },
] as const;
export const DEFAULT_BRAND = BRAND_PRESETS[0].value;
export const safeBrand = (v: string | null | undefined) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : DEFAULT_BRAND);
