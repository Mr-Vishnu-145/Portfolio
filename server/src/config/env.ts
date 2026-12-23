import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  FRONTEND_ORIGIN: z.string().default("http://localhost:8080"),
  ADMIN_EMAIL: z.string().default(""),
  ADMIN_PASSWORD_HASH: z.string().default(""),
  SESSION_SECRET: z.string().default(""),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(12),
  SESSION_COOKIE_NAME: z
    .string()
    .regex(/^[a-zA-Z0-9_-]+$/)
    .default("portfolio_admin_session"),
  TURSO_DATABASE_URL: z.string().default(""),
  TURSO_AUTH_TOKEN: z.string().default(""),
  GITHUB_TOKEN: z.string().default(""),
  GITHUB_OWNER: z.string().default("Mr-Vishnu-145"),
  GITHUB_REPO: z.string().default("Portfolio"),
  GITHUB_BRANCH: z.string().default("master"),
  GITHUB_ALLOWED_PATH: z.string().default("src/data/portfolioData.json"),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  LOGIN_LOCKOUT_MINUTES: z.coerce.number().int().min(1).max(120).default(15),
});

export interface ServerConfig {
  port: number;
  nodeEnv: "development" | "production" | "test";
  isProduction: boolean;
  allowedOrigins: string[];
  adminEmail: string;
  adminPasswordHash: string;
  sessionSecret: string;
  sessionTtlMs: number;
  sessionCookieName: string;
  tursoDatabaseUrl: string;
  tursoAuthToken: string;
  githubToken: string;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  githubAllowedPath: string;
  loginMaxAttempts: number;
  loginLockoutMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const parsed = envSchema.parse(env);
  const isProduction = parsed.NODE_ENV === "production";

  const allowedOrigins = parsed.FRONTEND_ORIGIN.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const sessionSecret = parsed.SESSION_SECRET.trim();
  if (isProduction && sessionSecret.length < 32) {
    throw new Error(
      "SESSION_SECRET must be set to at least 32 characters in production."
    );
  }

  return {
    port: parsed.PORT,
    nodeEnv: parsed.NODE_ENV,
    isProduction,
    allowedOrigins,
    adminEmail: parsed.ADMIN_EMAIL.trim().toLowerCase(),
    adminPasswordHash: parsed.ADMIN_PASSWORD_HASH.trim(),
    sessionSecret: sessionSecret || "dev-only-ephemeral-session-secret-change-me",
    sessionTtlMs: parsed.SESSION_TTL_HOURS * 60 * 60 * 1000,
    sessionCookieName: parsed.SESSION_COOKIE_NAME,
    tursoDatabaseUrl: parsed.TURSO_DATABASE_URL.trim(),
    tursoAuthToken: parsed.TURSO_AUTH_TOKEN.trim(),
    githubToken: parsed.GITHUB_TOKEN.trim(),
    githubOwner: parsed.GITHUB_OWNER.trim(),
    githubRepo: parsed.GITHUB_REPO.trim(),
    githubBranch: parsed.GITHUB_BRANCH.trim(),
    githubAllowedPath: parsed.GITHUB_ALLOWED_PATH.trim().replace(/^\/+/, ""),
    loginMaxAttempts: parsed.LOGIN_MAX_ATTEMPTS,
    loginLockoutMs: parsed.LOGIN_LOCKOUT_MINUTES * 60 * 1000,
  };
}
