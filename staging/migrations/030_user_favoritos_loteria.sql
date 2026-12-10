-- Cuentas de visitantes en Loterías (Base 2 · Usuarios; hoy en la base principal junto a users). Guardan el slug de
-- la lotería y del sorteo, nunca un JOIN con la base de loterías. El nombre del archivo evita «lotter» a propósito:
-- así db.mjs la aplica en la base principal y no en la de TURSO_DB_LOTERY_URL.
CREATE TABLE IF NOT EXISTS user_lottery_favorites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lottery_slug TEXT NOT NULL,
  draw_slug TEXT NOT NULL DEFAULT '', -- '' = sigue toda la lotería
  notify_on_result INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (user_id, lottery_slug, draw_slug)
);

CREATE TABLE IF NOT EXISTS user_lottery_numbers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT,
  numbers TEXT NOT NULL, -- JSON de enteros 0-99
  lottery_slug TEXT, -- NULL = cualquier lotería
  draw_slug TEXT,    -- NULL = cualquier sorteo de esa lotería
  notify_on_hit INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_user_lottery_numbers_user ON user_lottery_numbers (user_id);

CREATE TABLE IF NOT EXISTS user_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('draw_result', 'number_hit', 'system')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  lottery_slug TEXT,
  draw_slug TEXT,
  draw_date TEXT,
  ref TEXT NOT NULL DEFAULT '', -- id de la jugada en los aciertos: una alerta por jugada, sorteo y día
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (user_id, kind, draw_slug, draw_date, ref)
);
CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON user_notifications (user_id, created_at);
