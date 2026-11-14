// Genera staging/migrations/032_eateries.sql: la tabla eateries (restaurantes, cafeterías, bares y discotecas) y, como
// BORRADOR, los establecimientos de alimentos y bebidas del Registro Nacional Turístico con la licencia ACTIVA.
// Se revisan y publican desde el panel (Guía y lugares → Restaurantes y bares). Sin foto: la web pone una genérica.
// Uso: node scripts/build-rnt-gastronomia.mjs  (solo antes de aplicar la migración; una vez aplicada no se toca)
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("src/data/agenciasToursRNT.ts", "utf8");
const all = JSON.parse(src.slice(src.indexOf("([") + 1, src.lastIndexOf("])") + 1));

const slugify = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const title = (t) => String(t || "").toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
// db.mjs quita "--" y separa por ";": los textos no pueden llevarlos.
const q = (v) => (v == null || v === "" ? "NULL" : `'${String(v).replace(/-{2,}/g, "-").replace(/;/g, ",").replace(/'/g, "''")}'`);

const used = new Set();
const uniqueSlug = (name) => {
  const base = (slugify(name) || "establecimiento").slice(0, 110);
  let s = base, i = 2;
  while (used.has(s)) s = `${base}-${i++}`;
  used.add(s);
  return s;
};

const rows = all.filter((x) => x.subsector === "Establecimientos de expendio de alimentos y bebidas"
  && x.estatusLicencia === "Activa" && !/artesan|minimarket/i.test(x.actividad))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

const values = rows.map((x) => {
  const kind = /^bares$/i.test(x.actividad) ? "bar" : /discotec/i.test(x.actividad) ? "discoteca" : /cafeter/i.test(x.actividad) ? "cafeteria" : "restaurante";
  const slug = uniqueSlug(x.nombre);
  const zone = title(x.sectorZona);
  const cuisine = kind === "restaurante" && !/^restaurantes$/i.test(x.actividad) ? [x.actividad] : [];
  return `(${q(slug)}, ${q(slug)}, ${q(x.nombre.trim())}, ${q(kind)}, (SELECT id FROM provinces WHERE slug = ${q(slugify(x.provincia))}), `
    + `${q(JSON.stringify(cuisine))}, ${q([zone, x.provincia].filter(Boolean).join(", "))}, ${q(x.telefono)}, ${q(x.rut)}, 'draft')`;
});

writeFileSync("staging/migrations/032_eateries.sql", `-- Restaurantes, cafeterías, bares y discotecas (Base 1, Contenido), con ubicación como el resto del contenido con lugar.
-- Semilla: ${rows.length} establecimientos del Registro Nacional Turístico con licencia activa, en borrador para revisarlos.
-- Generado por scripts/build-rnt-gastronomia.mjs.
CREATE TABLE IF NOT EXISTS eateries (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'restaurante' CHECK (kind IN ('restaurante', 'cafeteria', 'bar', 'discoteca')),
  province_id TEXT REFERENCES provinces(id) ON DELETE SET NULL,
  municipality_id TEXT REFERENCES municipalities(id) ON DELETE SET NULL,
  destination_id TEXT REFERENCES destinations(id) ON DELETE SET NULL,
  short_description TEXT,
  description TEXT,
  image_url TEXT,
  image_alt TEXT,
  gallery TEXT NOT NULL DEFAULT '[]',
  cuisine TEXT NOT NULL DEFAULT '[]',
  specialties TEXT NOT NULL DEFAULT '[]',
  services TEXT NOT NULL DEFAULT '[]',
  price_range TEXT NOT NULL DEFAULT '' CHECK (price_range IN ('', '$', '$$', '$$$', '$$$$')),
  address TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  instagram TEXT,
  menu_url TEXT,
  reservation_url TEXT,
  opening_hours TEXT,
  rnt_code TEXT,
  latitude REAL,
  longitude REAL,
  rating REAL NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_eateries_status ON eateries (status, kind, name);
CREATE INDEX IF NOT EXISTS idx_eateries_location ON eateries (province_id, municipality_id, destination_id);

INSERT OR IGNORE INTO eateries (id, slug, name, kind, province_id, cuisine, address, phone, rnt_code, status) VALUES
${values.join(",\n")};
`);
console.log(`eateries: ${rows.length}`);
