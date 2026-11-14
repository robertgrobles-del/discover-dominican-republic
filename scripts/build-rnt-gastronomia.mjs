// Genera src/data/rntGastronomia.ts y api/_rnt_gastronomia.ts con los restaurantes, cafeterías y bares del
// Registro Nacional Turístico (src/data/agenciasToursRNT.ts) que tienen la licencia ACTIVA.
// El RNT no trae fotos: cada ficha lleva una foto ilustrativa por tipo (photoIsIllustrative: true).
// Uso: node scripts/build-rnt-gastronomia.mjs
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/data/agenciasToursRNT.ts", "utf8");
const all = JSON.parse(src.slice(src.indexOf("([") + 1, src.lastIndexOf("])") + 1));
const existing = new Set([
  ...readFileSync("src/data/restaurants.ts", "utf8").matchAll(/slug: ['"]([^'"]+)['"]/g),
  ...readFileSync("src/data/bars.ts", "utf8").matchAll(/slug: ['"]([^'"]+)['"]/g),
].map((m) => m[1]));

const PHOTO = {
  restaurant: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&h=800&fit=crop&q=80",
  cafe: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&h=800&fit=crop&q=80",
  bar: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1200&h=800&fit=crop&q=80",
};
const slugify = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const title = (t) => String(t || "").toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

const used = new Set(existing);
const uniqueSlug = (name) => {
  const base = slugify(name) || "establecimiento";
  let s = base, i = 2;
  while (used.has(s)) s = `${base}-${i++}`;
  used.add(s);
  return s;
};

const rows = all.filter((x) => x.subsector === "Establecimientos de expendio de alimentos y bebidas"
  && x.estatusLicencia === "Activa" && !/artesan|minimarket/i.test(x.actividad))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

const restaurants = [], bars = [];
for (const x of rows) {
  const kind = /^bares$|discotec/i.test(x.actividad) ? "bar" : /cafeter/i.test(x.actividad) ? "cafe" : "restaurant";
  const slug = uniqueSlug(x.nombre);
  const zone = title(x.sectorZona);
  const label = kind === "bar" ? "Bar" : kind === "cafe" ? "Cafetería" : /^restaurantes$/i.test(x.actividad) ? "Restaurante" : x.actividad;
  const short = [`${label} en ${[zone, x.provincia].filter(Boolean).join(", ")}`, x.telefono && `Tel. ${x.telefono}`].filter(Boolean).join(" · ");
  const common = {
    id: `rnt-${slug}`, slug, name: x.nombre.trim(), destinationId: slugify(x.provincia), destinationName: zone,
    province: x.provincia, provinceId: slugify(x.provincia), shortDescription: short,
    description: `${x.nombre.trim()} es un establecimiento de ${label.toLowerCase()} en ${zone} (${x.provincia}), registrado en el Registro Nacional Turístico (RNT) del Ministerio de Turismo con la licencia activa.`,
    imageUrl: PHOTO[kind], gallery: [PHOTO[kind]], photoIsIllustrative: true, rntCode: x.rut,
    priceRange: "", rating: 0, reviewCount: 0, address: [zone, x.provincia].filter(Boolean).join(", "),
    ...(x.telefono ? { phone: x.telefono } : {}), openingHours: "",
  };
  if (kind === "bar") bars.push({ ...common, barType: "pub", musicStyle: [], minimumAge: 18 });
  else restaurants.push({ ...common, cuisineType: [label], category: "local", signatureDishes: [], services: [] });
}

const header = "// Generado por scripts/build-rnt-gastronomia.mjs a partir del Registro Nacional Turístico. No editar a mano.\n";
writeFileSync("src/data/rntGastronomia.ts", header
  + 'import type { Restaurant } from "./restaurants";\nimport type { Bar } from "./bars";\n\n'
  + `export const rntRestaurants: Restaurant[] = ${JSON.stringify(restaurants, null, 1)};\n\n`
  + `export const rntBars: Bar[] = ${JSON.stringify(bars, null, 1)};\n`);
const list = [...restaurants.map((r) => ({ path: `/restaurante/${r.slug}`, name: r.name, province: r.province, kind: r.cuisineType[0] })),
  ...bars.map((b) => ({ path: `/bar/${b.slug}`, name: b.name, province: b.province, kind: "Bar" }))];
writeFileSync("api/_rnt_gastronomia.ts", header
  + "/** Fichas públicas de restaurantes, cafeterías y bares del RNT (licencia activa): sitemap y llms.txt. */\n"
  + `export const RNT_GASTRONOMIA: { path: string; name: string; province: string; kind: string }[] = ${JSON.stringify(list)};\n`);
console.log(`restaurantes ${restaurants.length}, bares ${bars.length}`);
