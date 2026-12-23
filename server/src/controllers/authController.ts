import type { Request, Response, NextFunction } from "express";
import type { ServerConfig } from "../config/env.js";
import type { PortfolioRepository } from "../database/repository.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";
import {
  constantTimeStringEqual,
  createSessionCookieOptions,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../security/crypto.js";
import {
  buildAttemptKey,
  checkLoginLockout,
  recordFailedLogin,
} from "../security/lockout.js";
import { changePasswordSchema, loginSchema } from "../validation/schemas.js";

export function createAuthController(
  config: ServerConfig,
  repo: PortfolioRepository | null
) {
  const getActivePasswordHash = async (): Promise<string | null> => {
    if (repo) {
      const dbHash = await repo.getAdminPasswordHash();
      if (dbHash) return dbHash;
    }
    return config.adminPasswordHash || null;
  };

  return {
    login: async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }

        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: "Valid email and password are required." });
          return;
        }

        const configuredEmail = config.adminEmail;
        const storedHash = await getActivePasswordHash();
        if (!configuredEmail || !storedHash) {
          res.status(503).json({
            error: "Admin authentication is not configured on the server.",
          });
          return;
        }

        const attemptKey = buildAttemptKey(req.ip || "unknown", parsed.data.email);
        const lockout = await checkLoginLockout(repo, attemptKey);
        if (lockout.locked) {
          res.setHeader("Retry-After", String(lockout.retryAfterSeconds));
          res.status(429).json({
            error: "Account temporarily locked due to too many failed attempts. Please try again later.",
          });
          return;
        }

        const emailMatches = constantTimeStringEqual(
          parsed.data.email.trim().toLowerCase(),
          configuredEmail
        );
        // Always run scrypt verify to prevent user/email enumeration via timing
        const passwordMatches = await verifyPassword(parsed.data.password, storedHash);

        if (!emailMatches || !passwordMatches) {
          const status = await recordFailedLogin(
            repo,
            attemptKey,
            config.loginMaxAttempts,
            config.loginLockoutMs
          );
          if (status.locked) {
            res.setHeader("Retry-After", String(status.retryAfterSeconds));
            res.status(429).json({
              error: "Too many failed login attempts. Login is temporarily locked.",
            });
            return;
          }
          res.status(401).json({ error: "Invalid email or password." });
          return;
        }

        await repo.clearLoginAttempt(attemptKey);
        await repo.purgeExpiredSessions();

        const rawToken = generateSessionToken();
        const tokenHash = hashSessionToken(rawToken, config.sessionSecret);
        const expiresAt = new Date(Date.now() + config.sessionTtlMs).toISOString();

        await repo.createSession(tokenHash, configuredEmail, expiresAt);

        res.cookie(
          config.sessionCookieName,
          rawToken,
          createSessionCookieOptions(config.isProduction, config.sessionTtlMs)
        );
        res.json({ authenticated: true, email: configuredEmail, expiresAt });
      } catch (err) {
        next(err);
      }
    },

    logout: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const rawToken = req.cookies?.[config.sessionCookieName];
        if (repo && typeof rawToken === "string" && rawToken) {
          await repo.deleteSession(hashSessionToken(rawToken, config.sessionSecret));
        }
        res.clearCookie(
          config.sessionCookieName,
          createSessionCookieOptions(config.isProduction, 0)
        );
        res.json({ authenticated: false });
      } catch (err) {
        next(err);
      }
    },

    session: async (req: Request, res: Response, next: NextFunction) => {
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
        const session = await repo.findActiveSession(
          hashSessionToken(rawToken, config.sessionSecret)
        );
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
          email: session.email || config.adminEmail,
          expiresAt: session.expires_at,
          dbConfigured: true,
        });
      } catch (err) {
        next(err);
      }
    },

    changePassword: async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }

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

        const validCurrent = await verifyPassword(
          parsed.data.currentPassword,
          storedHash
        );
        if (!validCurrent) {
          res.status(401).json({ error: "Current password is incorrect." });
          return;
        }

        const newHash = await hashPassword(parsed.data.newPassword);
        await repo.setAdminPasswordHash(newHash);
        // Revoke all other active sessions
        await repo.deleteAllSessions(req.sessionTokenHash);

        res.json({ success: true, message: "Password updated successfully." });
      } catch (err) {
        next(err);
      }
    },
  };
}
