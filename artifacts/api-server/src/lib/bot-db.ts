/**
 * bot-db.ts — SQLite access layer for the Telegram bot database.
 * SEPARATE FILE: remove this + bot-admin.ts + bot-process.ts to roll back to plain bot.
 */
import Database from "better-sqlite3";
import path from "path";
import { logger } from "./logger";

const DB_PATH =
  process.env["BOT_DB_PATH"] ??
  path.resolve(process.cwd(), "../I_am_an-engineer/app.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    try {
      _db = new Database(DB_PATH, { readonly: false });
      _db.pragma("journal_mode = WAL");
      logger.info({ path: DB_PATH }, "Bot SQLite DB opened");
    } catch (err) {
      logger.error({ err, path: DB_PATH }, "Failed to open bot SQLite DB");
      throw err;
    }
  }
  return _db;
}

// ── Stats ─────────────────────────────────────────────────────────────────────

export function getStats() {
  const db = getDb();
  const totalUsers = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  const activeBans = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM bans WHERE until IS NULL OR until > datetime('now')"
      )
      .get() as { c: number }
  ).c;
  const totalWarns = (db.prepare("SELECT COUNT(*) as c FROM warns").get() as { c: number }).c;
  const totalLogs = (db.prepare("SELECT COUNT(*) as c FROM logs").get() as { c: number }).c;
  const aiRequests = (db.prepare("SELECT COUNT(*) as c FROM ai_usage").get() as { c: number }).c;
  const recentViolations = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM logs WHERE event_type LIKE '%violation%' OR event_type LIKE '%warn%' OR event_type LIKE '%ban%'"
      )
      .get() as { c: number }
  ).c;
  const topEventTypes = db
    .prepare(
      "SELECT event_type, COUNT(*) as count FROM logs GROUP BY event_type ORDER BY count DESC LIMIT 8"
    )
    .all() as { event_type: string; count: number }[];

  return { totalUsers, activeBans, totalWarns, totalLogs, aiRequests, recentViolations, topEventTypes };
}

// ── Logs ──────────────────────────────────────────────────────────────────────

export function getLogs(page: number, limit: number, eventType?: string) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const where = eventType ? "WHERE event_type = ?" : "";
  const params = eventType ? [limit, offset, eventType] : [limit, offset];
  const countParams = eventType ? [eventType] : [];

  const items = db
    .prepare(
      `SELECT id, event_type, user_id, message, created_at FROM logs ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
    )
    .all(eventType ? [eventType, limit, offset] : [limit, offset]) as object[];

  const total = (
    db.prepare(`SELECT COUNT(*) as c FROM logs ${where}`).get(...countParams) as { c: number }
  ).c;

  return { items, total, page, limit };
}

// ── Users ─────────────────────────────────────────────────────────────────────

export function getUsers(page: number, limit: number, status?: string) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const where = status ? "WHERE status = ?" : "";
  const countParams = status ? [status] : [];

  const items = db
    .prepare(
      `SELECT id, username, full_name, status, warn_count, is_banned, created_at FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
    )
    .all(status ? [status, limit, offset] : [limit, offset]) as object[];

  const total = (
    db.prepare(`SELECT COUNT(*) as c FROM users ${where}`).get(...countParams) as { c: number }
  ).c;

  return { items, total, page, limit };
}

export function banUser(userId: number, reason: string, hours?: number) {
  const db = getDb();
  const until = hours
    ? new Date(Date.now() + hours * 3600 * 1000).toISOString()
    : null;

  db.prepare("UPDATE users SET is_banned = 1, status = 'banned' WHERE id = ?").run(userId);
  db.prepare("INSERT OR IGNORE INTO users (id, status, warn_count, is_banned) VALUES (?, 'banned', 0, 1)").run(userId);
  db.prepare("INSERT INTO bans (user_id, reason, until) VALUES (?, ?, ?)").run(userId, reason, until);

  return db.prepare("SELECT id, username, full_name, status, warn_count, is_banned, created_at FROM users WHERE id = ?").get(userId);
}

export function unbanUser(userId: number) {
  const db = getDb();
  db.prepare("UPDATE users SET is_banned = 0, status = 'active' WHERE id = ?").run(userId);
  db.prepare("UPDATE bans SET until = datetime('now') WHERE user_id = ? AND (until IS NULL OR until > datetime('now'))").run(userId);
  return db.prepare("SELECT id, username, full_name, status, warn_count, is_banned, created_at FROM users WHERE id = ?").get(userId);
}

export function clearWarns(userId: number) {
  const db = getDb();
  db.prepare("DELETE FROM warns WHERE user_id = ?").run(userId);
  db.prepare("UPDATE users SET warn_count = 0 WHERE id = ?").run(userId);
  return db.prepare("SELECT id, username, full_name, status, warn_count, is_banned, created_at FROM users WHERE id = ?").get(userId);
}

// ── Blacklist ─────────────────────────────────────────────────────────────────

export function getBlacklist(page: number, limit: number) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const items = db
    .prepare("SELECT id, phrase, added_by, created_at FROM blacklist ORDER BY id DESC LIMIT ? OFFSET ?")
    .all(limit, offset) as object[];
  const total = (db.prepare("SELECT COUNT(*) as c FROM blacklist").get() as { c: number }).c;
  return { items, total, page, limit };
}

export function addBlacklistItem(phrase: string) {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM blacklist WHERE phrase = ?").get(phrase);
  if (existing) throw new Error("Phrase already exists");
  const result = db.prepare("INSERT INTO blacklist (phrase) VALUES (?)").run(phrase);
  return db.prepare("SELECT id, phrase, added_by, created_at FROM blacklist WHERE id = ?").get(result.lastInsertRowid);
}

export function deleteBlacklistItem(id: number) {
  const db = getDb();
  const changes = db.prepare("DELETE FROM blacklist WHERE id = ?").run(id).changes;
  return { success: changes > 0 };
}

// ── Admins ────────────────────────────────────────────────────────────────────

export function getAdmins() {
  const db = getDb();
  return db
    .prepare("SELECT id, user_id, username, full_name, role, is_active, added_by, created_at FROM admins ORDER BY created_at DESC")
    .all() as object[];
}
