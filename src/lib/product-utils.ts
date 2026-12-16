// Utilitaires sans dépendance serveur : utilisables dans les composants client.
export const isBuyable = (p: { available: boolean; stock: number | null }) => p.available && p.stock !== 0;
