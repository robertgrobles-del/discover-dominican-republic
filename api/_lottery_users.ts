/**
 * Espacio del visitante en Loterías: loterías, sorteos y números favoritos, y la campana de avisos.
 * Las preferencias viven en la base principal (Base 2 · Usuarios) y guardan slugs; los sorteos y resultados viven en
 * la base de loterías. Nunca hay JOIN entre las dos: se consultan por separado y se cruzan aquí.
 */
import { randomUUID } from "node:crypto";
import type { Client, InValue } from "@libsql/client/web";
import type { ApiResponse } from "./index.js";

type Fields = Record<string, unknown>;
const err = (status: number, message: string): ApiResponse => ({ status, body: { error: { message } } });
const SLUG = /^[a-z0-9-]{1,100}$/;
export const MAX_FAVORITES = 60;
export const MAX_NUMBER_SETS = 30;

const parseNums = (v: unknown): number[] => {
  try { const a = JSON.parse(String(v)); return Array.isArray(a) ? a.filter((n) => Number.isInteger(n)) : []; } catch { return []; }
};
const pad = (n: number) => String(n).padStart(2, "0");

interface DrawInfo { lottery_slug: string; lottery_name: string; draw_slug: string; draw_name: string; draw_time: string; quiniela: boolean }

/** Sorteos activos por «loteria/sorteo» y loterías activas por slug. */
async function catalog(lotDb: Client) {
  const rows = (await lotDb.execute(`SELECT l.slug AS lottery_slug, l.name AS lottery_name, d.slug AS draw_slug, d.name AS draw_name, d.draw_time, d.id AS draw_id,
    (d.number_of_balls = 3 AND d.ball_range_min = 0 AND d.ball_range_max = 99) AS quiniela
    FROM lottery_draws d JOIN lotteries l ON l.id = d.lottery_id WHERE d.is_active = 1 AND l.is_active = 1`)).rows;
  const draws = new Map<string, DrawInfo & { draw_id: string }>();
  const lotteries = new Map<string, string>();
  for (const r of rows) {
    const info = { lottery_slug: String(r.lottery_slug), lottery_name: String(r.lottery_name), draw_slug: String(r.draw_slug), draw_name: String(r.draw_name), draw_time: String(r.draw_time), quiniela: Boolean(Number(r.quiniela)), draw_id: String(r.draw_id) };
    draws.set(`${info.lottery_slug}/${info.draw_slug}`, info);
    lotteries.set(info.lottery_slug, info.lottery_name);
  }
  return { draws, lotteries };
}

/** Resultados activos de los últimos `days` días hasta `today`, por draw_id. */
async function recentResults(lotDb: Client, today: string, days: number) {
  const rows = (await lotDb.execute({
    sql: "SELECT draw_id, draw_date, winning_numbers FROM lottery_results WHERE is_active = 1 AND draw_date > date(?, ?) AND draw_date <= ? ORDER BY draw_date DESC",
    args: [today, `-${days} days`, today],
  })).rows;
  return rows.map((r) => ({ draw_id: String(r.draw_id), draw_date: String(r.draw_date), numbers: parseNums(r.winning_numbers) }));
}

/** Qué números de la jugada salieron y en qué posición (1.ª, 2.ª, 3.ª…). */
export function matchPlay(play: number[], winning: number[]) {
  const hits = play.filter((n) => winning.includes(n)).map((n) => ({ n, position: winning.indexOf(n) + 1 }));
  const kind = hits.length === 0 ? null
    : play.length === 1 ? "Quiniela"
    : hits.length === play.length && play.length === 2 ? "Palé"
    : hits.length === play.length && play.length === 3 ? "Tripleta"
    : hits.length === play.length ? "Todos los números"
    : `${hits.length} de ${play.length}`;
  return { hits, kind };
}

// Sin sorteo elegido, la jugada solo cuenta en sorteos de 3 bolos 00-99: en un loto o kino un número suelto no es premio.
const appliesTo = (p: { lottery_slug: string | null; draw_slug: string | null }, d: DrawInfo) =>
  (!p.lottery_slug || p.lottery_slug === d.lottery_slug) && (p.draw_slug ? p.draw_slug === d.draw_slug : d.quiniela);

/** /me/lotteries…: todo lo del visitante con sesión (cualquier rol). */
export async function meLotteries(db: Client, lotDb: Client, userId: string, method: string, path: string, body: Fields, today: string): Promise<ApiResponse | null> {
  if (path === "/me/lotteries" && method === "GET") return dashboard(db, lotDb, userId, today);

  const fav = path.match(/^\/me\/lotteries\/favorites(?:\/([A-Za-z0-9-]+))?$/);
  if (fav && method === "POST" && !fav[1]) {
    const lottery = typeof body.lottery_slug === "string" ? body.lottery_slug : "";
    const draw = typeof body.draw_slug === "string" ? body.draw_slug : "";
    if (!SLUG.test(lottery) || (draw && !SLUG.test(draw))) return err(422, "Lotería o sorteo no válido");
    const { draws, lotteries } = await catalog(lotDb);
    if (draw ? !draws.has(`${lottery}/${draw}`) : !lotteries.has(lottery)) return err(404, "Lotería o sorteo no encontrado");
    // Repetir un favorito ya guardado no cuenta contra el tope.
    const c = (await db.execute({ sql: "SELECT COUNT(*) AS n, COALESCE(SUM(lottery_slug = ? AND draw_slug = ?), 0) AS dup FROM user_lottery_favorites WHERE user_id = ?", args: [lottery, draw, userId] })).rows[0];
    if (!Number(c?.dup) && Number(c?.n) >= MAX_FAVORITES) return err(422, `Puedes seguir hasta ${MAX_FAVORITES} loterías y sorteos`);
    const id = randomUUID();
    await db.execute({ sql: "INSERT OR IGNORE INTO user_lottery_favorites (id, user_id, lottery_slug, draw_slug) VALUES (?, ?, ?, ?)", args: [id, userId, lottery, draw] });
    return { status: 201, body: { data: { lottery_slug: lottery, draw_slug: draw || null } } };
  }
  if (fav && method === "DELETE") {
    // Por id (desde «Mi espacio») o por slugs (la estrella de una tarjeta).
    const lottery = typeof body.lottery_slug === "string" ? body.lottery_slug : "";
    const draw = typeof body.draw_slug === "string" ? body.draw_slug : "";
    const r = fav[1]
      ? await db.execute({ sql: "DELETE FROM user_lottery_favorites WHERE id = ? AND user_id = ?", args: [fav[1], userId] })
      : await db.execute({ sql: "DELETE FROM user_lottery_favorites WHERE user_id = ? AND lottery_slug = ? AND draw_slug = ?", args: [userId, lottery, draw] });
    return r.rowsAffected ? { status: 204 } : err(404, "No encontrado");
  }

  const num = path.match(/^\/me\/lotteries\/numbers(?:\/([A-Za-z0-9-]+))?$/);
  if (num && method === "POST" && !num[1]) {
    const nums = Array.isArray(body.numbers) ? body.numbers.map((v) => (typeof v === "number" || (typeof v === "string" && /^\d{1,2}$/.test(v)) ? Number(v) : NaN)) : [];
    if (nums.length < 1 || nums.length > 6 || nums.some((n) => !Number.isInteger(n) || n < 0 || n > 99) || new Set(nums).size !== nums.length) {
      return err(422, "Guarda de 1 a 6 números distintos entre 00 y 99");
    }
    const label = typeof body.label === "string" ? body.label.trim().slice(0, 60) || null : null;
    const lottery = typeof body.lottery_slug === "string" && body.lottery_slug ? body.lottery_slug : null;
    const draw = typeof body.draw_slug === "string" && body.draw_slug ? body.draw_slug : null;
    if ((lottery && !SLUG.test(lottery)) || (draw && (!lottery || !SLUG.test(draw)))) return err(422, "Lotería o sorteo no válido");
    if (lottery) {
      const { draws, lotteries } = await catalog(lotDb);
      if (draw ? !draws.has(`${lottery}/${draw}`) : !lotteries.has(lottery)) return err(404, "Lotería o sorteo no encontrado");
    }
    const n = Number((await db.execute({ sql: "SELECT COUNT(*) AS n FROM user_lottery_numbers WHERE user_id = ?", args: [userId] })).rows[0]?.n ?? 0);
    if (n >= MAX_NUMBER_SETS) return err(422, `Puedes guardar hasta ${MAX_NUMBER_SETS} jugadas`);
    const id = randomUUID();
    await db.execute({
      sql: "INSERT INTO user_lottery_numbers (id, user_id, label, numbers, lottery_slug, draw_slug) VALUES (?, ?, ?, ?, ?, ?)",
      args: [id, userId, label, JSON.stringify(nums), lottery, draw],
    });
    return { status: 201, body: { data: { id, label, numbers: nums, lottery_slug: lottery, draw_slug: draw } } };
  }
  if (num && method === "DELETE" && num[1]) {
    const r = await db.execute({ sql: "DELETE FROM user_lottery_numbers WHERE id = ? AND user_id = ?", args: [num[1], userId] });
    return r.rowsAffected ? { status: 204 } : err(404, "No encontrado");
  }

  if (path === "/me/notifications" && method === "GET") {
    const rows = (await db.execute({ sql: "SELECT id, kind, title, body, link, draw_date, read_at, created_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50", args: [userId] })).rows;
    return { status: 200, body: { data: rows.map((r) => ({ ...r })) } };
  }
  if (path === "/me/notifications/read" && method === "POST") {
    // Sin «ids» = todos; una lista vacía o mal formada no marca nada.
    const ids = body.ids === undefined ? null : Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string").slice(0, 100) : [];
    if (ids && !ids.length) return { status: 204 };
    const now = new Date().toISOString();
    if (ids) {
      await db.execute({ sql: `UPDATE user_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL AND id IN (${ids.map(() => "?").join(",")})`, args: [now, userId, ...ids] });
    } else {
      await db.execute({ sql: "UPDATE user_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", args: [now, userId] });
    }
    return { status: 204 };
  }
  return null;
}

/** «Mi espacio»: favoritos con su último resultado, jugadas con sus aciertos de los últimos 7 días y avisos sin leer. */
async function dashboard(db: Client, lotDb: Client, userId: string, today: string): Promise<ApiResponse> {
  const [favRows, numRows, unread, { draws, lotteries }, results] = await Promise.all([
    db.execute({ sql: "SELECT id, lottery_slug, draw_slug FROM user_lottery_favorites WHERE user_id = ? ORDER BY created_at", args: [userId] }),
    db.execute({ sql: "SELECT id, label, numbers, lottery_slug, draw_slug FROM user_lottery_numbers WHERE user_id = ? ORDER BY created_at", args: [userId] }),
    db.execute({ sql: "SELECT COUNT(*) AS n FROM user_notifications WHERE user_id = ? AND read_at IS NULL", args: [userId] }),
    catalog(lotDb),
    recentResults(lotDb, today, 7),
  ]);
  const byId = new Map([...draws.values()].map((d) => [d.draw_id, d]));
  const latest = new Map<string, { draw_date: string; numbers: number[] }>();
  for (const r of results) if (!latest.has(r.draw_id)) latest.set(r.draw_id, r);

  const favorites = favRows.rows.map((f) => {
    const lottery = String(f.lottery_slug), draw = String(f.draw_slug);
    const info = draw ? draws.get(`${lottery}/${draw}`) : undefined;
    const last = info ? latest.get(info.draw_id) : undefined;
    return {
      id: String(f.id), lottery_slug: lottery, draw_slug: draw || null,
      lottery_name: lotteries.get(lottery) ?? lottery, draw_name: info?.draw_name ?? null, draw_time: info?.draw_time ?? null,
      latest: last ? { date: last.draw_date, numbers: last.numbers } : null,
    };
  });

  const numbers = numRows.rows.map((p) => {
    const play = { id: String(p.id), label: p.label ? String(p.label) : null, numbers: parseNums(p.numbers), lottery_slug: p.lottery_slug ? String(p.lottery_slug) : null, draw_slug: p.draw_slug ? String(p.draw_slug) : null };
    const hits = results.flatMap((r) => {
      const d = byId.get(r.draw_id);
      if (!d || !appliesTo(play, d)) return [];
      const m = matchPlay(play.numbers, r.numbers);
      return m.kind ? [{ date: r.draw_date, lottery_slug: d.lottery_slug, lottery_name: d.lottery_name, draw_slug: d.draw_slug, draw_name: d.draw_name, winning: r.numbers, hits: m.hits, kind: m.kind }] : [];
    }).slice(0, 20);
    return { ...play, hits };
  });

  return { status: 200, body: { data: { favorites, numbers, unread: Number(unread.rows[0]?.n ?? 0) } } };
}

/**
 * Crea los avisos de la campana para los resultados de `date`: «ya salió» a quien sigue el sorteo o su lotería y
 * «¡Pegaste!» a quien tiene una jugada que acierta. Idempotente (índice único), así que se puede llamar en cada
 * sincronización o carga manual. Devuelve cuántos avisos nuevos creó.
 */
export async function notifyLotteryUsers(db: Client, lotDb: Client, date: string): Promise<number> {
  const [{ draws }, rows] = await Promise.all([
    catalog(lotDb),
    lotDb.execute({ sql: "SELECT draw_id, winning_numbers FROM lottery_results WHERE is_active = 1 AND draw_date = ?", args: [date] }),
  ]);
  if (!rows.rows.length) return 0;
  const byId = new Map([...draws.values()].map((d) => [d.draw_id, d]));
  const today = rows.rows.flatMap((r) => { const d = byId.get(String(r.draw_id)); return d ? [{ d, numbers: parseNums(r.winning_numbers) }] : []; });
  const lotterySlugs = [...new Set(today.map((x) => x.d.lottery_slug))];
  const marks = lotterySlugs.map(() => "?").join(",");
  const [favs, plays] = await Promise.all([
    db.execute({ sql: `SELECT user_id, lottery_slug, draw_slug FROM user_lottery_favorites WHERE notify_on_result = 1 AND lottery_slug IN (${marks})`, args: lotterySlugs }),
    db.execute({ sql: `SELECT id, user_id, label, numbers, lottery_slug, draw_slug FROM user_lottery_numbers WHERE notify_on_hit = 1 AND (lottery_slug IS NULL OR lottery_slug IN (${marks}))`, args: lotterySlugs }),
  ]);
  const inserts: { sql: string; args: InValue[] }[] = [];
  const add = (userId: string, kind: string, title: string, text: string, d: DrawInfo, ref: string) => inserts.push({
    sql: `INSERT OR IGNORE INTO user_notifications (id, user_id, kind, title, body, link, lottery_slug, draw_slug, draw_date, ref) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [randomUUID(), userId, kind, title, text, `/loteria/${d.lottery_slug}/${d.draw_slug}`, d.lottery_slug, d.draw_slug, date, ref],
  });
  for (const { d, numbers } of today) {
    const shown = numbers.map(pad).join(" - ");
    for (const f of favs.rows) {
      if (String(f.lottery_slug) !== d.lottery_slug || (String(f.draw_slug) && String(f.draw_slug) !== d.draw_slug)) continue;
      add(String(f.user_id), "draw_result", `Ya salió ${d.draw_name}`, `${d.lottery_name}: ${shown}`, d, "");
    }
    for (const p of plays.rows) {
      const play = { lottery_slug: p.lottery_slug ? String(p.lottery_slug) : null, draw_slug: p.draw_slug ? String(p.draw_slug) : null };
      if (!appliesTo(play, d)) continue;
      const m = matchPlay(parseNums(p.numbers), numbers);
      if (!m.kind) continue;
      const what = m.hits.map((h) => `${pad(h.n)} en ${h.position}.ª`).join(", ");
      add(String(p.user_id), "number_hit", `¡Pegaste en ${d.draw_name}!`, `${p.label ? `${String(p.label)}: ` : ""}${m.kind} · ${what}. Resultado: ${shown}`, d, String(p.id));
    }
  }
  if (!inserts.length) return 0;
  const before = Number((await db.execute({ sql: "SELECT COUNT(*) AS n FROM user_notifications WHERE draw_date = ?", args: [date] })).rows[0]?.n ?? 0);
  await db.batch(inserts, "write");
  const after = Number((await db.execute({ sql: "SELECT COUNT(*) AS n FROM user_notifications WHERE draw_date = ?", args: [date] })).rows[0]?.n ?? 0);
  return after - before;
}
