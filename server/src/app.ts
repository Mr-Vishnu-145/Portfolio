import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import type { ServerConfig } from "./config.js";
import type { PortfolioRepository } from "./db.js";
import {
  createSessionCookieOptions,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "./security.js";
import {
  changePasswordSchema,
  contactMessageSchema,
  loginSchema,
  portfolioDataSchema,
  sectionVisibilitySchema,
} from "./validation.js";
import { syncPortfolioToGitHub } from "./githubSync.js";

export interface AppDependencies {
  config: ServerConfig;
  repo: PortfolioRepository | null;
  fetchImpl?: typeof fetch;
  contactRateLimitMax?: number;
  loginRateLimitMax?: number;
}

interface AuthedRequest extends Request {
  sessionTokenHash?: string;
}

const githubSyncRequestSchema = z.object({
  data: portfolioDataSchema.optional(),
  path: z.string().max(200).optional(),
});

export function createApp(deps: AppDependencies) {
  const { config, repo, fetchImpl = fetch } = deps;
  const app = express();

  app.set("trust proxy", 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  // Strict CORS allowlist
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.allowedOrigins.includes(origin)) {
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

  // Origin check for state-changing requests (CSRF defense-in-depth alongside SameSite cookies)
  const enforceAllowedOrigin = (req: Request, res: Response, next: NextFunction) => {
    const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
    if (safeMethods.has(req.method)) return next();

    const origin = req.headers.origin;
    if (origin && !config.allowedOrigins.includes(origin)) {
      res.status(403).json({ error: "Forbidden origin." });
      return;
    }
    next();
  };
  app.use(enforceAllowedOrigin);

  // Route-scoped JSON parsers
  const smallJson = express.json({ limit: "100kb" });
  // Preserve compatibility with existing base64 cert images until Phase 7 extracts them
  const portfolioJson = express.json({ limit: "15mb" });

  // Rate limiters
  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: deps.contactRateLimitMax ?? 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many messages submitted. Please try again later." },
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: deps.loginRateLimitMax ?? 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many login attempts. Please try again later." },
  });

  const adminLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many admin requests. Please slow down." },
  });

  const getActivePasswordHash = async (): Promise<string | null> => {
    if (repo) {
      const dbHash = await repo.getAdminPasswordHash();
      if (dbHash) return dbHash;
    }
    return config.adminPasswordHash || null;
  };

  const requireDb = (res: Response): PortfolioRepository | null => {
    if (!repo) {
      res.status(503).json({ error: "Database is not configured on the server." });
      return null;
    }
    return repo;
  };

  const requireAdmin = async (
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const db = requireDb(res);
    if (!db) return;

    const rawToken = req.cookies?.[config.sessionCookieName];
    if (typeof rawToken !== "string" || !rawToken) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await db.findActiveSession(tokenHash);
    if (!session) {
      res.clearCookie(
        config.sessionCookieName,
        createSessionCookieOptions(config.isProduction, 0)
      );
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }

    req.sessionTokenHash = tokenHash;
    next();
  };

  // --- Public Endpoints ---

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      dbConfigured: Boolean(repo),
      githubConfigured: Boolean(config.githubToken),
      authConfigured: Boolean(config.adminPasswordHash),
    });
  });

  app.get("/api/portfolio", async (_req: Request, res: Response, next: NextFunction) => {
    try {
      if (!repo) {
        res.json({ data: null, dbConfigured: false });
        return;
      }
      const data = await repo.getPortfolio();
      res.json({ data, dbConfigured: true });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    "/api/contact",
    contactLimiter,
    smallJson,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = contactMessageSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: "Please check your contact form inputs.",
            issues: parsed.error.issues.map((i) => ({
              field: i.path.join("."),
              message: i.message,
            })),
          });
          return;
        }

        // Honeypot check: silently accept without storing bot spam
        if (parsed.data.website && parsed.data.website.trim().length > 0) {
          res.status(201).json({ success: true, message: "Message received." });
          return;
        }

        await db.insertContactMessage({
          name: parsed.data.name,
          email: parsed.data.email,
          subject: parsed.data.subject,
          message: parsed.data.message,
        });

        res.status(201).json({
          success: true,
          message: "Thank you! Your message has been sent successfully.",
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // --- Authentication Endpoints ---

  app.post(
    "/api/auth/login",
    loginLimiter,
    smallJson,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: "Password is required." });
          return;
        }

        const storedHash = await getActivePasswordHash();
        if (!storedHash) {
          res.status(503).json({
            error: "Admin authentication is not configured on the server.",
          });
          return;
        }

        const isValid = await verifyPassword(parsed.data.password, storedHash);
        if (!isValid) {
          res.status(401).json({ error: "Invalid credentials." });
          return;
        }

        await db.purgeExpiredSessions();
        const rawToken = generateSessionToken();
        const tokenHash = hashSessionToken(rawToken);
        const expiresAt = new Date(Date.now() + config.sessionTtlMs).toISOString();

        await db.createSession(tokenHash, expiresAt);

        res.cookie(
          config.sessionCookieName,
          rawToken,
          createSessionCookieOptions(config.isProduction, config.sessionTtlMs)
        );
        res.json({ authenticated: true, expiresAt });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    "/api/auth/logout",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const rawToken = req.cookies?.[config.sessionCookieName];
        if (repo && typeof rawToken === "string" && rawToken) {
          await repo.deleteSession(hashSessionToken(rawToken));
        }
        res.clearCookie(
          config.sessionCookieName,
          createSessionCookieOptions(config.isProduction, 0)
        );
        res.json({ authenticated: false });
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    "/api/auth/session",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.json({ authenticated: false, dbConfigured: false });
          return;
        }
        const rawToken = req.cookies?.[config.sessionCookieName];
        if (typeof rawToken !== "string" || !rawToken) {
          res.json({ authenticated: false, dbConfigured: true });
          return;
        }
        const session = await repo.findActiveSession(hashSessionToken(rawToken));
        if (!session) {
          res.clearCookie(
            config.sessionCookieName,
            createSessionCookieOptions(config.isProduction, 0)
          );
          res.json({ authenticated: false, dbConfigured: true });
          return;
        }
        res.json({
          authenticated: true,
          expiresAt: session.expires_at,
          dbConfigured: true,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    "/api/auth/change-password",
    adminLimiter,
    smallJson,
    requireAdmin,
    async (req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = changePasswordSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message || "Invalid password input.",
          });
          return;
        }

        const storedHash = await getActivePasswordHash();
        if (!storedHash) {
          res.status(503).json({
            error: "Admin authentication is not configured on the server.",
          });
          return;
        }

        const currentValid = await verifyPassword(
          parsed.data.currentPassword,
          storedHash
        );
        if (!currentValid) {
          res.status(401).json({ error: "Current password is incorrect." });
          return;
        }

        const newHash = await hashPassword(parsed.data.newPassword);
        await db.setAdminPasswordHash(newHash);
        // Revoke all other sessions
        await db.deleteAllSessions(req.sessionTokenHash);

        res.json({ success: true, message: "Password updated successfully." });
      } catch (err) {
        next(err);
      }
    }
  );

  // --- Protected Admin CMS Endpoints ---

  app.put(
    "/api/admin/portfolio",
    adminLimiter,
    portfolioJson,
    requireAdmin,
    async (req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = portfolioDataSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: "Invalid portfolio payload.",
            issues: parsed.error.issues.slice(0, 10).map((i) => ({
              field: i.path.join("."),
              message: i.message,
            })),
          });
          return;
        }

        await db.savePortfolio(parsed.data);
        res.json({ success: true, data: parsed.data });
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    "/api/admin/visibility",
    adminLimiter,
    smallJson,
    requireAdmin,
    async (req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = sectionVisibilitySchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: "Invalid section visibility payload." });
          return;
        }

        const current = await db.getPortfolio();
        if (!current) {
          res.status(404).json({ error: "Portfolio record not initialized yet." });
          return;
        }

        const updated = { ...current, sectionVisibility: parsed.data };
        await db.savePortfolio(updated);
        res.json({ success: true, sectionVisibility: parsed.data });
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    "/api/admin/messages",
    adminLimiter,
    requireAdmin,
    async (_req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const messages = await db.listContactMessages();
        res.json({ messages });
      } catch (err) {
        next(err);
      }
    }
  );

  app.delete(
    "/api/admin/messages/:id",
    adminLimiter,
    requireAdmin,
    async (req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: "Invalid message ID." });
          return;
        }

        const deleted = await db.deleteContactMessage(id);
        if (!deleted) {
          res.status(404).json({ error: "Message not found." });
          return;
        }

        res.json({ success: true });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    "/api/admin/github/sync",
    adminLimiter,
    portfolioJson,
    requireAdmin,
    async (req: AuthedRequest, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(res);
        if (!db) return;

        const parsed = githubSyncRequestSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
          res.status(400).json({
            error: "Invalid GitHub sync request.",
          });
          return;
        }

        const dataToSync = parsed.data.data ?? (await db.getPortfolio());
        if (!dataToSync) {
          res.status(404).json({ error: "No portfolio data available to synchronize." });
          return;
        }

        const result = await syncPortfolioToGitHub(
          config,
          dataToSync,
          parsed.data.path,
          fetchImpl
        );
        res.status(result.status).json({
          success: result.success,
          message: result.message,
          ...(result.commitSha ? { commitSha: result.commitSha } : {}),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Unknown API route
  app.use("/api/*", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Safe global error handler (never leaks stack traces or secrets)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message === "CORS origin denied") {
      res.status(403).json({ error: "Forbidden origin." });
      return;
    }
    if ("type" in err && (err as { type?: string }).type === "entity.parse.failed") {
      res.status(400).json({ error: "Malformed JSON payload." });
      return;
    }
    if ("type" in err && (err as { type?: string }).type === "entity.too.large") {
      res.status(413).json({ error: "Request payload too large." });
      return;
    }
    console.error("Unhandled server error:", err.message);
    res.status(500).json({ error: "Internal server error." });
  });

  return app;
}
