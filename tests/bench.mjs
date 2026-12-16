// Mesure de charge simple : latence p50/p95 et débit par page, avec N requêtes simultanées.
const BASE = process.env.E2E_BASE || "http://localhost:3000";
const C = Number(process.env.C || 20), N = Number(process.env.N || 200);
const pages = (process.env.PAGES || "/,/products,/products?q=iphone,/products?page=50&sort=price-asc,/products/produit-test-1500,/categories/iphone,/products?condition=used,/cart,/contact").split(",");
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
for (const path of pages) {
  await fetch(BASE + path).then((r) => r.arrayBuffer());
  const times = []; let i = 0, bad = 0; const t0 = performance.now();
  await Promise.all(Array.from({ length: C }, async () => {
    while (i++ < N) { const s = performance.now(); const r = await fetch(BASE + path); await r.arrayBuffer(); if (!r.ok) bad++; times.push(performance.now() - s); }
  }));
  times.sort((a, b) => a - b);
  console.log(`${path.padEnd(38)} p50 ${pct(times, .5).toFixed(0).padStart(4)} ms  p95 ${pct(times, .95).toFixed(0).padStart(4)} ms  ${(N / ((performance.now() - t0) / 1000)).toFixed(0).padStart(4)} req/s  erreurs ${bad}`);
}
