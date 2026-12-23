import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import type { ServerConfig } from "./config/env.js";
import type { PortfolioRepository } from "./database/repository.js";
import {
  createCsrfOriginGuard,
  enforceHttpsInProduction,
} from "./middleware/security.js";
import { notFoundHandler, safeErrorHandler } from "./middleware/errorHandler.js";
import { createApiRouter } from "./routes/index.js";

export interface AppDependencies {
  config: ServerConfig;
  repo: PortfolioRepository | null;
  fetchImpl?: typeof fetch;
  contactRateLimitMax?: number;
  loginRateLimitMax?: number;
  requireOriginOnMutations?: boolean;
}

export function createApp(deps: AppDependencies) {
  const { config, repo, fetchImpl = fetch } = deps;
  const app = express();

  app.set("trust proxy", 1);

  // HTTPS-only enforcement in production (Render proxy)
  app.use(enforceHttpsInProduction(config));

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  // Explicit CORS allowlist
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, "");
        if (config.allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin denied"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-Requested-With"],
    })
  );

  app.use(cookieParser());

  // Strict CSRF Origin/Referer protection on state-changing requests
  app.use(
    createCsrfOriginGuard(
      config,
      deps.requireOriginOnMutations ?? config.isProduction
    )
  );

  app.use(
    "/api",
    createApiRouter({
      config,
      repo,
      fetchImpl,
      contactRateLimitMax: deps.contactRateLimitMax,
      loginRateLimitMax: deps.loginRateLimitMax,
    })
  );

  app.use("/api/*", notFoundHandler);
  app.use(safeErrorHandler);

  return app;
}
