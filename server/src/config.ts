import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  FRONTEND_ORIGIN: z.string().default("http://localhost:8080"),
  ADMIN_PASSWORD_HASH: z.string().default(""),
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
  GITHUB_ALLOWED_PATH: z.string().default("src/lib/portfolioData.ts"),
});

export interface ServerConfig {
  port: number;
  nodeEnv: "development" | "production" | "test";
  isProduction: boolean;
  allowedOrigins: string[];
  adminPasswordHash: string;
  sessionTtlMs: number;
  sessionCookieName: string;
  tursoDatabaseUrl: string;
  tursoAuthToken: string;
  githubToken: string;
  githubOwner: string;
  githubRepo: string;
  githubBranch: string;
  githubAllowedPath: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const parsed = envSchema.parse(env);
  const allowedOrigins = parsed.FRONTEND_ORIGIN.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return {
    port: parsed.PORT,
    nodeEnv: parsed.NODE_ENV,
    isProduction: parsed.NODE_ENV === "production",
    allowedOrigins,
    adminPasswordHash: parsed.ADMIN_PASSWORD_HASH.trim(),
    sessionTtlMs: parsed.SESSION_TTL_HOURS * 60 * 60 * 1000,
    sessionCookieName: parsed.SESSION_COOKIE_NAME,
    tursoDatabaseUrl: parsed.TURSO_DATABASE_URL.trim(),
    tursoAuthToken: parsed.TURSO_AUTH_TOKEN.trim(),
    githubToken: parsed.GITHUB_TOKEN.trim(),
    githubOwner: parsed.GITHUB_OWNER.trim(),
    githubRepo: parsed.GITHUB_REPO.trim(),
    githubBranch: parsed.GITHUB_BRANCH.trim(),
    githubAllowedPath: parsed.GITHUB_ALLOWED_PATH.trim().replace(/^\/+/, ""),
  };
}
