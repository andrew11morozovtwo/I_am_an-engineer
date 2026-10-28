import app from "./app";
import { logger } from "./lib/logger";
// SEPARATE: bot process manager — remove this import+call to roll back
import { startBot } from "./lib/bot-process";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  // SEPARATE: In production (no separate bot workflow), call startBot() here.
  // In development the "Telegram Bot" Replit workflow manages the process.
  if (process.env["BOT_AUTOSTART"] === "1") {
    startBot();
  }
});
