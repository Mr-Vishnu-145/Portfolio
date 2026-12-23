import type { Request, Response, NextFunction } from "express";
import type { ServerConfig } from "../config/env.js";
import type { PortfolioRepository } from "../database/repository.js";
import { createSessionCookieOptions, hashSessionToken } from "../security/crypto.js";

export interface AuthenticatedRequest extends Request {
  sessionTokenHash?: string;
  adminEmail?: string;
}

export function createRequireAdmin(
  config: ServerConfig,
  repo: PortfolioRepository | null
) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!repo) {
      res.status(503).json({ error: "Database is not configured on the server." });
      return;
    }

    const rawToken = req.cookies?.[config.sessionCookieName];
    if (typeof rawToken !== "string" || !rawToken) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    const tokenHash = hashSessionToken(rawToken, config.sessionSecret);
    const session = await repo.findActiveSession(tokenHash);
    if (!session) {
      res.clearCookie(
        config.sessionCookieName,
        createSessionCookieOptions(config.isProduction, 0)
      );
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }

    req.sessionTokenHash = tokenHash;
    req.adminEmail = session.email;
    next();
  };
}
