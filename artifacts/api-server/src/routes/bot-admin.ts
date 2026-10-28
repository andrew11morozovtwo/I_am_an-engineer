/**
 * bot-admin.ts — API routes for the bot admin panel.
 * SEPARATE FILE: remove this + bot-db.ts + bot-process.ts to roll back to plain bot.
 */
import { Router, type IRouter } from "express";
import {
  getStats,
  getLogs,
  getUsers,
  banUser,
  unbanUser,
  clearWarns,
  getBlacklist,
  addBlacklistItem,
  deleteBlacklistItem,
  getAdmins,
} from "../lib/bot-db";
import { getStatus, restartBot } from "../lib/bot-process";
import {
  BanBotUserBody,
  BanBotUserParams,
  UnbanBotUserParams,
  ClearBotUserWarnsParams,
  ListBotLogsQueryParams,
  ListBotUsersQueryParams,
  ListBotBlacklistQueryParams,
  AddBotBlacklistItemBody,
  DeleteBotBlacklistItemParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// ── Status ────────────────────────────────────────────────────────────────────

router.get("/bot/status", async (_req, res): Promise<void> => {
  res.json(getStatus());
});

router.post("/bot/restart", async (_req, res): Promise<void> => {
  const status = restartBot();
  res.json(status);
});

// ── Stats ─────────────────────────────────────────────────────────────────────

router.get("/bot/stats", async (req, res): Promise<void> => {
  try {
    res.json(getStats());
  } catch (err) {
    req.log.error({ err }, "Failed to get bot stats");
    res.status(500).json({ error: "Failed to read bot database" });
  }
});

// ── Logs ──────────────────────────────────────────────────────────────────────

router.get("/bot/logs", async (req, res): Promise<void> => {
  const parsed = ListBotLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page = 1, limit = 50, event_type } = parsed.data;
  try {
    res.json(getLogs(page, limit, event_type ?? undefined));
  } catch (err) {
    req.log.error({ err }, "Failed to get bot logs");
    res.status(500).json({ error: "Failed to read bot database" });
  }
});

// ── Users ─────────────────────────────────────────────────────────────────────

router.get("/bot/users", async (req, res): Promise<void> => {
  const parsed = ListBotUsersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page = 1, limit = 50, status } = parsed.data;
  try {
    res.json(getUsers(page, limit, status ?? undefined));
  } catch (err) {
    req.log.error({ err }, "Failed to get bot users");
    res.status(500).json({ error: "Failed to read bot database" });
  }
});

router.post("/bot/users/:userId/ban", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const paramsParsed = BanBotUserParams.safeParse({ userId: Number(rawId) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  const bodyParsed = BanBotUserBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  try {
    const user = banUser(paramsParsed.data.userId, bodyParsed.data.reason, bodyParsed.data.hours ?? undefined);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch (err) {
    req.log.error({ err }, "Failed to ban user");
    res.status(500).json({ error: "Failed to ban user" });
  }
});

router.delete("/bot/users/:userId/ban", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const parsed = UnbanBotUserParams.safeParse({ userId: Number(rawId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  try {
    const user = unbanUser(parsed.data.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch (err) {
    req.log.error({ err }, "Failed to unban user");
    res.status(500).json({ error: "Failed to unban user" });
  }
});

router.delete("/bot/users/:userId/warns", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const parsed = ClearBotUserWarnsParams.safeParse({ userId: Number(rawId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  try {
    const user = clearWarns(parsed.data.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch (err) {
    req.log.error({ err }, "Failed to clear warns");
    res.status(500).json({ error: "Failed to clear warns" });
  }
});

// ── Blacklist ─────────────────────────────────────────────────────────────────

router.get("/bot/blacklist", async (req, res): Promise<void> => {
  const parsed = ListBotBlacklistQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page = 1, limit = 50 } = parsed.data;
  try {
    res.json(getBlacklist(page, limit));
  } catch (err) {
    req.log.error({ err }, "Failed to get blacklist");
    res.status(500).json({ error: "Failed to read bot database" });
  }
});

router.post("/bot/blacklist", async (req, res): Promise<void> => {
  const parsed = AddBotBlacklistItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const item = addBlacklistItem(parsed.data.phrase);
    res.status(201).json(item);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "Phrase already exists") {
      res.status(409).json({ error: "Phrase already exists" });
      return;
    }
    req.log.error({ err }, "Failed to add blacklist item");
    res.status(500).json({ error: "Failed to add phrase" });
  }
});

router.delete("/bot/blacklist/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteBotBlacklistItemParams.safeParse({ id: Number(rawId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const result = deleteBlacklistItem(parsed.data.id);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to delete blacklist item");
    res.status(500).json({ error: "Failed to delete phrase" });
  }
});

// ── Admins ────────────────────────────────────────────────────────────────────

router.get("/bot/admins", async (req, res): Promise<void> => {
  try {
    res.json(getAdmins());
  } catch (err) {
    req.log.error({ err }, "Failed to get admins");
    res.status(500).json({ error: "Failed to read bot database" });
  }
});

export default router;
