import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { MAX_FAVORITES, matchPlay, meLotteries, notifyLotteryUsers } from "./_lottery_users";

const dir = mkdtempSync(join(tmpdir(), "descubre-lotusers-test-"));
const TODAY = "2026-11-13";
let db: Client;
let lottery = "", draw = "", drawId = "";

const call = (method: string, path: string, body: Record<string, unknown> = {}) => meLotteries(db, db, "visitante", method, path, body, TODAY);

beforeAll(async () => {
  copyFileSync(join(__dirname, "../staging/descubre-staging.sqlite"), join(dir, "db.sqlite"));
  db = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  await db.execute("INSERT INTO users (id, email, password_hash, roles) VALUES ('visitante', 'v@x.do', 'x', '[]')");
  const d = (await db.execute("SELECT d.id, d.slug, l.slug AS lottery FROM lottery_draws d JOIN lotteries l ON l.id = d.lottery_id WHERE d.is_active = 1 AND l.is_active = 1 AND d.number_of_balls = 3 AND d.ball_range_min = 0 AND d.ball_range_max = 99 LIMIT 1")).rows[0];
  [drawId, draw, lottery] = [String(d.id), String(d.slug), String(d.lottery)];
  await db.execute({ sql: "DELETE FROM lottery_results WHERE draw_date = ?", args: [TODAY] });
}, 30000);

afterAll(() => {
  db.close();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* EBUSY en Windows */
  }
});

describe("Espacio del visitante en Loterías", () => {
  it("reconoce quiniela, palé y aciertos parciales", () => {
    expect(matchPlay([5], [1, 5, 9]).kind).toBe("Quiniela");
    expect(matchPlay([9, 1], [1, 5, 9]).kind).toBe("Palé");
    expect(matchPlay([1, 2], [1, 5, 9]).kind).toBe("1 de 2");
    expect(matchPlay([2], [1, 5, 9]).kind).toBeNull();
  });

  it("rechaza números que no son enteros escritos", async () => {
    for (const numbers of [[null], [""], [true], [100], [3, 3]]) {
      expect((await call("POST", "/me/lotteries/numbers", { numbers }))?.status).toBe(422);
    }
    expect((await call("POST", "/me/lotteries/numbers", { numbers: ["05", 12] }))?.status).toBe(201);
  });

  it("avisa una sola vez por favorito y por jugada, y una lista vacía no marca nada leído", async () => {
    await call("POST", "/me/lotteries/favorites", { lottery_slug: lottery, draw_slug: draw });
    await db.execute({ sql: "INSERT INTO lottery_results (id, draw_id, draw_date, winning_numbers, is_active) VALUES ('res-t', ?, ?, '[5,40,70]', 1)", args: [drawId, TODAY] });
    expect(await notifyLotteryUsers(db, db, TODAY)).toBe(2);
    expect(await notifyLotteryUsers(db, db, TODAY)).toBe(0);
    const unread = async () => ((await call("GET", "/me/lotteries"))?.body as { data: { unread: number } }).data.unread;
    await call("POST", "/me/notifications/read", { ids: [] });
    expect(await unread()).toBe(2);
    await call("POST", "/me/notifications/read");
    expect(await unread()).toBe(0);
  });

  it("una jugada sin sorteo elegido no «pega» en un loto", async () => {
    const loto = "2026-11-12";
    await db.execute({ sql: "DELETE FROM lottery_results WHERE draw_date = ?", args: [loto] });
    await db.execute({ sql: "INSERT INTO lottery_results (id, draw_id, draw_date, winning_numbers, is_active) VALUES ('res-loto', 'draw-lei-loto', ?, '[5,12,20,21,22,23]', 1)", args: [loto] });
    expect(await notifyLotteryUsers(db, db, loto)).toBe(0);
  });

  it("en el tope, repetir un favorito sigue respondiendo 201", async () => {
    for (let i = 1; i < MAX_FAVORITES; i++) {
      await db.execute({ sql: "INSERT INTO user_lottery_favorites (id, user_id, lottery_slug, draw_slug) VALUES (?, 'visitante', ?, '')", args: [`f${i}`, `relleno-${i}`] });
    }
    expect((await call("POST", "/me/lotteries/favorites", { lottery_slug: lottery, draw_slug: draw }))?.status).toBe(201);
    expect((await call("POST", "/me/lotteries/favorites", { lottery_slug: lottery }))?.status).toBe(422);
  });
});
