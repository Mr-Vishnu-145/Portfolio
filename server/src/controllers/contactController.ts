import type { Request, Response, NextFunction } from "express";
import type { PortfolioRepository } from "../database/repository.js";
import { contactMessageSchema } from "../validation/schemas.js";

export function createContactController(repo: PortfolioRepository | null) {
  return {
    submit: async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }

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

        // Honeypot check: silently accept bot spam without writing to DB
        if (parsed.data.website && parsed.data.website.trim().length > 0) {
          res.status(201).json({ success: true, message: "Message received." });
          return;
        }

        await repo.insertContactMessage({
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
    },

    listMessages: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }
        const messages = await repo.listContactMessages();
        res.json({ messages });
      } catch (err) {
        next(err);
      }
    },

    deleteMessage: async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!repo) {
          res.status(503).json({ error: "Database is not configured on the server." });
          return;
        }
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: "Invalid message ID." });
          return;
        }
        const deleted = await repo.deleteContactMessage(id);
        if (!deleted) {
          res.status(404).json({ error: "Message not found." });
          return;
        }
        res.json({ success: true });
      } catch (err) {
        next(err);
      }
    },
  };
}
