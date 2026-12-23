import "dotenv/config";
import type { Server } from "node:http";
import { loadConfig } from "./config/env.js";
import { createLibsqlClient, LibsqlRepository } from "./database/repository.js";
import { createApp } from "./app.js";

let server: Server | null = null;
let repo: LibsqlRepository | null = null;

const shutdown = (signal: string) => {
  console.info(`Received ${signal}. Starting graceful shutdown...`);
  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out; exiting.");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  if (server) {
    server.close(() => {
      repo?.close();
      console.info("HTTP server and database client closed.");
      process.exit(0);
    });
  } else {
    repo?.close();
    process.exit(0);
  }
};

const start = async () => {
  const config = loadConfig();

  if (config.tursoDatabaseUrl) {
    const client = createLibsqlClient(
      config.tursoDatabaseUrl,
      config.tursoAuthToken || undefined
    );
    repo = new LibsqlRepository(client);
    await repo.init();
    console.info("Database connection initialized.");
  } else {
    console.warn(
      "TURSO_DATABASE_URL is not set. Running in unconfigured database mode."
    );
  }

  if (!config.adminEmail || !config.adminPasswordHash) {
    console.warn(
      "ADMIN_EMAIL or ADMIN_PASSWORD_HASH is not set. Admin login remains disabled until configured."
    );
  }

  const app = createApp({ config, repo });
  server = app.listen(config.port, "0.0.0.0", () => {
    console.info(`Portfolio API listening on port ${config.port}`);
  });

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start().catch((err) => {
  console.error("Failed to start server:", err instanceof Error ? err.message : err);
  process.exit(1);
});
