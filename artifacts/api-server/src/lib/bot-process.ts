/**
 * bot-process.ts — manages the Telegram bot Python process.
 * SEPARATE FILE: remove this + bot-db.ts + bot-admin.ts to roll back to plain bot.
 */
import { spawn, type ChildProcess } from "child_process";
import path from "path";
import { logger } from "./logger";

const BOT_DIR =
  process.env["BOT_DIR"] ??
  path.resolve(process.cwd(), "../../I_am_an-engineer");

// Use venv Python if available (production), fall back to system python3 (dev)
function getPython(): string {
  const venvPython = path.join(BOT_DIR, ".venv", "bin", "python3");
  try {
    require("fs").accessSync(venvPython, require("fs").constants.X_OK);
    return venvPython;
  } catch {
    return "python3";
  }
}

interface BotState {
  process: ChildProcess | null;
  startedAt: Date | null;
  running: boolean;
}

const state: BotState = { process: null, startedAt: null, running: false };

function buildEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    BOT_TOKEN: process.env["BOT_TOKEN"] ?? "",
    OPENAI_API_KEY: process.env["OPENAI_API_KEY"] ?? "",
    OWNER_ID: process.env["OWNER_ID"] ?? "",
    ADMIN_IDS: process.env["ADMIN_IDS"] ?? "",
    DB_URL: process.env["BOT_DB_URL"] ?? "sqlite+aiosqlite:///app.db",
  };
}

export function startBot(): void {
  if (state.running && state.process) {
    logger.info("Bot already running, skipping start");
    return;
  }

  logger.info({ dir: BOT_DIR }, "Starting Telegram bot process");

  const proc = spawn(getPython(), ["-m", "app.main"], {
    cwd: BOT_DIR,
    env: buildEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });

  state.process = proc;
  state.startedAt = new Date();
  state.running = true;

  proc.stdout?.on("data", (data: Buffer) => {
    logger.info({ src: "bot" }, data.toString().trim());
  });

  proc.stderr?.on("data", (data: Buffer) => {
    logger.warn({ src: "bot" }, data.toString().trim());
  });

  proc.on("exit", (code, signal) => {
    logger.warn({ code, signal }, "Bot process exited — restarting in 5s");
    state.running = false;
    state.process = null;
    state.startedAt = null;
    setTimeout(() => startBot(), 5000);
  });

  proc.on("error", (err) => {
    logger.error({ err }, "Bot process error");
    state.running = false;
    state.process = null;
  });
}

export function stopBot(): void {
  if (state.process) {
    state.process.removeAllListeners("exit"); // prevent auto-restart
    state.process.kill("SIGTERM");
    state.process = null;
    state.running = false;
    state.startedAt = null;
    logger.info("Bot process stopped");
  }
}

export function restartBot(): BotStatusInfo {
  stopBot();
  setTimeout(() => startBot(), 500);
  return getStatus();
}

export interface BotStatusInfo {
  running: boolean;
  pid: number | null;
  uptime: number | null;
}

export function getStatus(): BotStatusInfo {
  return {
    running: state.running,
    pid: state.process?.pid ?? null,
    uptime: state.startedAt
      ? Math.floor((Date.now() - state.startedAt.getTime()) / 1000)
      : null,
  };
}
