import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import type { ServerConfig } from "../config/env.js";
import type { PortfolioRepository } from "../database/repository.js";
import { syncPortfolioSnapshotToGitHub } from "../services/githubSync.js";

const syncRequestSchema = z.object({
  path: z.string().max(200).optional(),
});

export function createGitHubController(
  config: ServerConfig,
  repo: PortfolioRepository | null,
  fetchImpl: typeof fetch
) {
  return {
    syncSnapshot: async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }

        const parsed = syncRequestSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
          res.status(400).json({ error: "Invalid GitHub sync request." });
          return;
        }

        // Always read authoritative validated state from the database (never trust raw client code)
        const snapshot = await repo.getPortfolio();
        if (!snapshot) {
          res.status(404).json({
            error: "No portfolio data stored in database to synchronize.",
          });
          return;
        }

        const result = await syncPortfolioSnapshotToGitHub(
          config,
          snapshot,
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
    },
  };
}
