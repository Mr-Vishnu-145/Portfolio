import express, { Router } from "express";
import rateLimit from "express-rate-limit";
import type { ServerConfig } from "../config/env.js";
import type { PortfolioRepository } from "../database/repository.js";
import { createRequireAdmin } from "../middleware/auth.js";
import { createAuthController } from "../controllers/authController.js";
import { createPortfolioController } from "../controllers/portfolioController.js";
import { createContactController } from "../controllers/contactController.js";
import { createGitHubController } from "../controllers/githubController.js";

export interface RouteOptions {
  config: ServerConfig;
  repo: PortfolioRepository | null;
  fetchImpl: typeof fetch;
  contactRateLimitMax?: number;
  loginRateLimitMax?: number;
}

export function createApiRouter(options: RouteOptions): Router {
  const { config, repo, fetchImpl } = options;
  const router = Router();

  // Tight body size limits (media assets live in public/media/*.jpg)
  const smallJson = express.json({ limit: "100kb" });
  const portfolioJson = express.json({ limit: "2mb" });

  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: options.contactRateLimitMax ?? 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many messages submitted. Please try again later." },
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: options.loginRateLimitMax ?? 10,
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

  const requireAdmin = createRequireAdmin(config, repo);
  const auth = createAuthController(config, repo);
  const portfolio = createPortfolioController(repo);
  const contact = createContactController(repo);
  const github = createGitHubController(config, repo, fetchImpl);

  // --- Public Routes ---
  router.get("/health", async (_req, res) => {
    const dbConnected = repo ? await repo.ping() : false;
    const dbHash = dbConnected && repo ? await repo.getAdminPasswordHash().catch(() => null) : null;
    res.json({
      status: "ok",
      dbConfigured: Boolean(repo),
      dbConnected,
      authConfigured: Boolean(config.adminEmail && (dbHash || config.adminPasswordHash)),
      githubConfigured: Boolean(config.githubToken),
    });
  });

  router.get("/portfolio", portfolio.getPublic);
  router.post("/contact", contactLimiter, smallJson, contact.submit);

  // --- Authentication Routes ---
  router.post("/auth/login", loginLimiter, smallJson, auth.login);
  router.post("/auth/logout", auth.logout);
  router.get("/auth/session", auth.session);
  router.post(
    "/auth/change-password",
    adminLimiter,
    smallJson,
    requireAdmin,
    auth.changePassword
  );

  // --- Protected Admin Portfolio Routes ---
  router.get("/admin/portfolio", adminLimiter, requireAdmin, portfolio.getAdmin);
  router.put("/admin/portfolio", adminLimiter, portfolioJson, requireAdmin, portfolio.saveFull);
  router.put("/admin/hero", adminLimiter, portfolioJson, requireAdmin, portfolio.updateHero);
  router.put("/admin/about", adminLimiter, smallJson, requireAdmin, portfolio.updateAbout);
  router.put("/admin/skills", adminLimiter, smallJson, requireAdmin, portfolio.updateSkills);
  router.put(
    "/admin/certifications",
    adminLimiter,
    portfolioJson,
    requireAdmin,
    portfolio.updateCertifications
  );
  router.put(
    "/admin/experience",
    adminLimiter,
    portfolioJson,
    requireAdmin,
    portfolio.updateExperience
  );
  router.put(
    "/admin/education",
    adminLimiter,
    smallJson,
    requireAdmin,
    portfolio.updateEducation
  );
  router.put(
    "/admin/achievements",
    adminLimiter,
    smallJson,
    requireAdmin,
    portfolio.updateAchievements
  );
  router.put("/admin/resume", adminLimiter, portfolioJson, requireAdmin, portfolio.updateResume);
  router.put("/admin/settings", adminLimiter, smallJson, requireAdmin, portfolio.updateSettings);
  router.patch(
    "/admin/visibility",
    adminLimiter,
    smallJson,
    requireAdmin,
    portfolio.updateVisibility
  );

  // Project CRUD
  router.post("/admin/projects", adminLimiter, portfolioJson, requireAdmin, portfolio.createProject);
  router.put(
    "/admin/projects/:id",
    adminLimiter,
    portfolioJson,
    requireAdmin,
    portfolio.updateProject
  );
  router.delete(
    "/admin/projects/:id",
    adminLimiter,
    requireAdmin,
    portfolio.deleteProject
  );

  // Private Contact Messages
  router.get("/admin/messages", adminLimiter, requireAdmin, contact.listMessages);
  router.delete("/admin/messages/:id", adminLimiter, requireAdmin, contact.deleteMessage);

  // Server-side JSON snapshot sync to GitHub
  router.post(
    "/admin/github/sync",
    adminLimiter,
    smallJson,
    requireAdmin,
    github.syncSnapshot
  );

  return router;
}
