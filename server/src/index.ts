import "dotenv/config";
import { loadConfig } from "./config.js";
import { createLibsqlClient, LibsqlRepository } from "./db.js";
import { createApp } from "./app.js";

const start = async () => {
  const config = loadConfig();

  let repo: LibsqlRepository | null = null;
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
      "TURSO_DATABASE_URL is not set. Server running in unconfigured database mode."
    );
  }

  if (!config.adminPasswordHash) {
    console.warn(
      "ADMIN_PASSWORD_HASH is not set. Admin login will remain disabled until configured."
    );
  }

  const app = createApp({ config, repo });

  app.listen(config.port, () => {
    console.info(`Portfolio API listening on http://localhost:${config.port}`);
  });
};

start().catch((err) => {
  console.error("Failed to start server:", err instanceof Error ? err.message : err);
  process.exit(1);
});
