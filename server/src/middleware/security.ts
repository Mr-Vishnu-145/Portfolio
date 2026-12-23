import type { Request, Response, NextFunction } from "express";
import type { ServerConfig } from "../config/env.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function extractOrigin(urlValue?: string): string | null {
  if (!urlValue) return null;
  try {
    return new URL(urlValue).origin;
  } catch {
    return null;
  }
}

/**
 * Enforces HTTPS-only traffic behind Render's TLS-terminating proxy in production.
 * Allows internal health checks cleanly.
 */
export function enforceHttpsInProduction(config: ServerConfig) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!config.isProduction || req.path === "/api/health") {
      next();
      return;
    }

    const forwardedProto = String(req.headers["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim()
      .toLowerCase();

    if (forwardedProto && forwardedProto !== "https") {
      res.status(403).json({ error: "HTTPS is required in production." });
      return;
    }
    next();
  };
}

/**
 * CSRF defense-in-depth for state-changing requests.
 * Rejects invalid Origin/Referer headers everywhere and rejects missing Origin/Referer
 * in production (or when strictly enabled in tests).
 */
export function createCsrfOriginGuard(
  config: ServerConfig,
  requireOriginHeader = config.isProduction
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(req.method) || req.path === "/api/health") {
      next();
      return;
    }

    const originHeader = req.headers.origin;
    if (typeof originHeader === "string" && originHeader.trim()) {
      const normalized = originHeader.trim().replace(/\/+$/, "");
      if (!config.allowedOrigins.includes(normalized)) {
        res.status(403).json({ error: "Forbidden origin." });
        return;
      }
      next();
      return;
    }

    const refererOrigin = extractOrigin(req.headers.referer);
    if (refererOrigin) {
      if (!config.allowedOrigins.includes(refererOrigin)) {
        res.status(403).json({ error: "Forbidden origin." });
        return;
      }
      next();
      return;
    }

    // Missing Origin and Referer headers
    if (requireOriginHeader) {
      res.status(403).json({ error: "Missing required Origin header." });
      return;
    }

    next();
  };
}
