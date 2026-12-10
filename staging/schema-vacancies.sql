-- Referencia del esquema de vacantes (migración 031). Nada lo ejecuta: la fuente oficial es
-- staging/migrations/031_vacancies.sql. Si cambia la migración, actualizar este archivo.
-- Vacantes de empleo (Base 1, Contenido), con ubicación y forma de solicitud.
-- Sin datos de candidatos: solicitar = abrir mailto: o enlace externo.
CREATE TABLE IF NOT EXISTS vacancies (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  description TEXT,
  requirements TEXT,
  contract_type TEXT,
  modality TEXT,
  province_id TEXT REFERENCES provinces(id) ON DELETE SET NULL,
  municipality_id TEXT REFERENCES municipalities(id) ON DELETE SET NULL,
  destination_id TEXT REFERENCES destinations(id) ON DELETE SET NULL,
  application_deadline TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  apply_method TEXT NOT NULL DEFAULT 'email' CHECK (apply_method IN ('email', 'url')),
  apply_email TEXT,
  apply_url TEXT,
  image_url TEXT,
  image_alt TEXT,
  seo_title TEXT,
  seo_description TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_vacancies_status ON vacancies (status, title);
CREATE INDEX IF NOT EXISTS idx_vacancies_location ON vacancies (province_id, municipality_id, destination_id);
