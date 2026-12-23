import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";
import type { PortfolioRepository } from "../database/repository.js";
import {
  aboutSchema,
  achievementsListSchema,
  certificationsListSchema,
  contactExtraSchema,
  educationListSchema,
  experienceListSchema,
  heroSchema,
  portfolioDataSchema,
  projectSchema,
  resumeSchema,
  sectionVisibilitySchema,
  skillsListSchema,
  type ValidatedPortfolioData,
} from "../validation/schemas.js";

function requireDb(repo: PortfolioRepository | null, res: Response): PortfolioRepository | null {
  if (!repo) {
    res.status(503).json({ error: "Database is not configured on the server." });
    return null;
  }
  return repo;
}

function makeSectionUpdater<T>(
  repo: PortfolioRepository | null,
  sectionKey: keyof ValidatedPortfolioData,
  schema: z.ZodType<T>
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const db = requireDb(repo, res);
      if (!db) return;

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: `Invalid ${String(sectionKey)} payload.`,
          issues: parsed.error.issues.slice(0, 10).map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        });
        return;
      }

      const current = await db.getPortfolio();
      if (!current) {
        res.status(404).json({ error: "Portfolio record is not initialized yet." });
        return;
      }

      const updated: ValidatedPortfolioData = {
        ...current,
        [sectionKey]: parsed.data,
      };
      await db.savePortfolio(updated);
      res.json({ success: true, [sectionKey]: parsed.data, data: updated });
    } catch (err) {
      next(err);
    }
  };
}

export function createPortfolioController(repo: PortfolioRepository | null) {
  return {
    getPublic: async (_req: Request, res: Response, next: NextFunction) => {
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
    },

    getAdmin: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(repo, res);
        if (!db) return;
        const data = await db.getPortfolio();
        res.json({ data });
      } catch (err) {
        next(err);
      }
    },

    saveFull: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(repo, res);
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
    },

    updateHero: makeSectionUpdater(repo, "hero", heroSchema),
    updateAbout: makeSectionUpdater(repo, "about", aboutSchema),
    updateSkills: makeSectionUpdater(repo, "skills", skillsListSchema),
    updateCertifications: makeSectionUpdater(repo, "certifications", certificationsListSchema),
    updateExperience: makeSectionUpdater(repo, "experience", experienceListSchema),
    updateEducation: makeSectionUpdater(repo, "education", educationListSchema),
    updateAchievements: makeSectionUpdater(repo, "achievements", achievementsListSchema),
    updateResume: makeSectionUpdater(repo, "resume", resumeSchema),
    updateSettings: makeSectionUpdater(repo, "contactExtra", contactExtraSchema),
    updateVisibility: makeSectionUpdater(repo, "sectionVisibility", sectionVisibilitySchema),

    createProject: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(repo, res);
        if (!db) return;

        const parsed = projectSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: "Invalid project payload.",
            issues: parsed.error.issues.slice(0, 10).map((i) => ({
              field: i.path.join("."),
              message: i.message,
            })),
          });
          return;
        }

        const current = await db.getPortfolio();
        if (!current) {
          res.status(404).json({ error: "Portfolio record is not initialized yet." });
          return;
        }

        if (current.projects.some((p) => p.id === parsed.data.id)) {
          res.status(409).json({ error: "A project with this ID already exists." });
          return;
        }

        const updated: ValidatedPortfolioData = {
          ...current,
          projects: [...current.projects, parsed.data],
        };
        await db.savePortfolio(updated);
        res.status(201).json({ success: true, project: parsed.data, data: updated });
      } catch (err) {
        next(err);
      }
    },

    updateProject: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(repo, res);
        if (!db) return;

        const id = req.params.id;
        const parsed = projectSchema.safeParse({ ...req.body, id });
        if (!parsed.success) {
          res.status(400).json({
            error: "Invalid project payload.",
            issues: parsed.error.issues.slice(0, 10).map((i) => ({
              field: i.path.join("."),
              message: i.message,
            })),
          });
          return;
        }

        const current = await db.getPortfolio();
        if (!current) {
          res.status(404).json({ error: "Portfolio record is not initialized yet." });
          return;
        }

        const idx = current.projects.findIndex((p) => p.id === id);
        if (idx === -1) {
          res.status(404).json({ error: "Project not found." });
          return;
        }

        const nextProjects = [...current.projects];
        nextProjects[idx] = parsed.data;
        const updated: ValidatedPortfolioData = { ...current, projects: nextProjects };
        await db.savePortfolio(updated);
        res.json({ success: true, project: parsed.data, data: updated });
      } catch (err) {
        next(err);
      }
    },

    deleteProject: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const db = requireDb(repo, res);
        if (!db) return;

        const id = req.params.id;
        const current = await db.getPortfolio();
        if (!current) {
          res.status(404).json({ error: "Portfolio record is not initialized yet." });
          return;
        }

        const nextProjects = current.projects.filter((p) => p.id !== id);
        if (nextProjects.length === current.projects.length) {
          res.status(404).json({ error: "Project not found." });
          return;
        }

        const updated: ValidatedPortfolioData = { ...current, projects: nextProjects };
        await db.savePortfolio(updated);
        res.json({ success: true, data: updated });
      } catch (err) {
        next(err);
      }
    },
  };
}
