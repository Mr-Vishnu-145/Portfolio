import type { Request, Response, NextFunction } from "express";

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "API endpoint not found." });
}

/**
 * Safe global error handler — never leaks stack traces, SQL details, or credentials.
 */
export function safeErrorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err.message === "CORS origin denied") {
    res.status(403).json({ error: "Forbidden origin." });
    return;
  }
  const typedErr = err as { type?: string };
  if (typedErr.type === "entity.parse.failed") {
    res.status(400).json({ error: "Malformed JSON payload." });
    return;
  }
  if (typedErr.type === "entity.too.large") {
    res.status(413).json({ error: "Request payload too large." });
    return;
  }
  console.error("Unhandled server error:", err.message);
  res.status(500).json({ error: "Internal server error." });
}
