import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createClient } from "@libsql/client";
import { createApp } from "../src/app.js";
import { LibsqlRepository } from "../src/database/repository.js";
import { hashPassword, hashSessionToken } from "../src/security/crypto.js";
import { loadConfig } from "../src/config/env.js";
import type { ValidatedPortfolioData } from "../src/validation/schemas.js";

const TEST_ADMIN_EMAIL = "admin@example.com";
const TEST_ADMIN_PASS = "CorrectHorseBatteryStaple!";
const TEST_NEW_PASS = "AnotherSuperSecurePass99!";
const TEST_SESSION_SECRET = "test-session-secret-that-is-at-least-32-chars-long";
const ALLOWED_ORIGIN = "http://localhost:8080";

const samplePortfolio: ValidatedPortfolioData = {
  hero: {
    name: "Test",
    lastName: "User",
    description: "Java Full-Stack Developer",
    github: "https://github.com/example",
    linkedin: "https://linkedin.com/in/example",
    email: "test@example.com",
    phone: "+91 9999999999",
  },
  about: {
    bio: "Test bio",
    highlights: [{ iconType: "focus", title: "Backend", desc: "Spring Boot" }],
  },
  skills: [{ title: "Languages", skills: ["Java"] }],
  projects: [
    {
      id: "erp",
      title: "ERP System",
      subtitle: "Enterprise",
      tech: ["Java", "React"],
      desc: "ERP description",
      features: ["RBAC"],
      link: "https://github.com/example/erp",
    },
  ],
  certifications: [],
  experience: [],
  education: [],
  achievements: [],
  resume: { resumeUrl: "/Portfolio/resume.pdf", atsContent: "Resume summary" },
  contactExtra: {
    availability: "Open",
    responseTime: "24h",
    location: "India",
  },
};

const extractCookie = (res: Response): string => {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
};

const jsonHeaders = (extra: Record<string, string> = {}) => ({
  "Content-Type": "application/json",
  Origin: ALLOWED_ORIGIN,
  ...extra,
});

describe("Express backend full HTTP security suite", () => {
  let server: Server;
  let baseUrl: string;
  let repo: LibsqlRepository;
  let githubCalls: Array<{ url: string; method: string }>;

  beforeEach(async () => {
    githubCalls = [];
    const client = createClient({ url: ":memory:" });
    repo = new LibsqlRepository(client);
    await repo.init();
    await repo.savePortfolio(samplePortfolio);

    const adminHash = await hashPassword(TEST_ADMIN_PASS);
    const config = loadConfig({
      PORT: "0",
      NODE_ENV: "test",
      FRONTEND_ORIGIN: ALLOWED_ORIGIN,
      ADMIN_EMAIL: TEST_ADMIN_EMAIL,
      ADMIN_PASSWORD_HASH: adminHash,
      SESSION_SECRET: TEST_SESSION_SECRET,
      SESSION_TTL_HOURS: "1",
      SESSION_COOKIE_NAME: "portfolio_admin_session",
      LOGIN_MAX_ATTEMPTS: "3",
      LOGIN_LOCKOUT_MINUTES: "5",
      GITHUB_TOKEN: "test-placeholder-token-not-real",
      GITHUB_OWNER: "Mr-Vishnu-145",
      GITHUB_REPO: "Portfolio",
      GITHUB_BRANCH: "master",
      GITHUB_ALLOWED_PATH: "src/data/portfolioData.json",
    });

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      githubCalls.push({ url, method: init?.method || "GET" });
      if ((init?.method || "GET") === "GET") {
        return new Response(JSON.stringify({ sha: "abc123" }), { status: 200 });
      }
      return new Response(JSON.stringify({ commit: { sha: "def456" } }), { status: 200 });
    };

    const app = createApp({
      config,
      repo,
      fetchImpl: mockFetch,
      contactRateLimitMax: 3,
      loginRateLimitMax: 20,
      requireOriginOnMutations: true,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => resolve());
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    repo.close();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("allows health check without Origin and rejects missing/disallowed Origin on mutations", async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    const healthBody = (await health.json()) as {
      dbConnected: boolean;
      authConfigured: boolean;
    };
    expect(healthBody.dbConnected).toBe(true);
    expect(healthBody.authConfigured).toBe(true);

    const missingOrigin = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "A",
        email: "a@example.com",
        message: "Missing origin test",
      }),
    });
    expect(missingOrigin.status).toBe(403);

    const evilOrigin = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({
        name: "A",
        email: "a@example.com",
        message: "Disallowed origin test",
      }),
    });
    expect(evilOrigin.status).toBe(403);
  });

  it("blocks unauthenticated access to all protected admin routes", async () => {
    const responses = await Promise.all([
      fetch(`${baseUrl}/api/admin/portfolio`),
      fetch(`${baseUrl}/api/admin/messages`),
      fetch(`${baseUrl}/api/admin/messages/1`, { method: "DELETE", headers: jsonHeaders() }),
      fetch(`${baseUrl}/api/admin/portfolio`, {
        method: "PUT",
        headers: jsonHeaders(),
        body: JSON.stringify(samplePortfolio),
      }),
      fetch(`${baseUrl}/api/admin/projects`, {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({ ...samplePortfolio.projects[0], id: "new-proj" }),
      }),
      fetch(`${baseUrl}/api/admin/github/sync`, {
        method: "POST",
        headers: jsonHeaders(),
      }),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(401);
    }
    expect(githubCalls.length).toBe(0);
  });

  it("enforces email/password authentication and temporary lockout after repeated failures", async () => {
    const wrongEmail = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: "wrong@example.com", password: TEST_ADMIN_PASS }),
    });
    expect(wrongEmail.status).toBe(401);

    for (let i = 0; i < 2; i++) {
      const bad = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: "wrong-password" }),
      });
      expect(bad.status).toBe(401);
    }

    const locked = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: "wrong-password" }),
    });
    expect(locked.status).toBe(429);
    expect(locked.headers.get("retry-after")).toBeTruthy();

    // Still locked even with right credentials during lockout window
    const blockedValid = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS }),
    });
    expect(blockedValid.status).toBe(429);
  });

  it("sets HttpOnly session cookie, supports CRUD, revokes on logout, and rejects expired sessions", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS }),
    });
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toContain("HttpOnly");
    const cookie = extractCookie(login);

    // Create, update, delete project
    const created = await fetch(`${baseUrl}/api/admin/projects`, {
      method: "POST",
      headers: jsonHeaders({ Cookie: cookie }),
      body: JSON.stringify({
        ...samplePortfolio.projects[0],
        id: "new-proj",
        title: "New Project",
      }),
    });
    expect(created.status).toBe(201);

    const updated = await fetch(`${baseUrl}/api/admin/projects/new-proj`, {
      method: "PUT",
      headers: jsonHeaders({ Cookie: cookie }),
      body: JSON.stringify({
        ...samplePortfolio.projects[0],
        id: "new-proj",
        title: "Updated Project",
      }),
    });
    expect(updated.status).toBe(200);

    const deleted = await fetch(`${baseUrl}/api/admin/projects/new-proj`, {
      method: "DELETE",
      headers: jsonHeaders({ Cookie: cookie }),
    });
    expect(deleted.status).toBe(200);

    // Logout revokes session server-side
    await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: jsonHeaders({ Cookie: cookie }),
    });
    const afterLogout = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: cookie },
    });
    expect(afterLogout.status).toBe(401);

    // Expired session rejected
    const expiredRaw = "expired-session-token";
    await repo.createSession(
      hashSessionToken(expiredRaw, TEST_SESSION_SECRET),
      TEST_ADMIN_EMAIL,
      new Date(Date.now() - 10_000).toISOString()
    );
    const expiredRes = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: `portfolio_admin_session=${expiredRaw}` },
    });
    expect(expiredRes.status).toBe(401);
  });

  it("enforces JSON snapshot-only GitHub sync and contact rate limiting + honeypot", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS }),
    });
    const cookie = extractCookie(login);

    const deniedTs = await fetch(`${baseUrl}/api/admin/github/sync`, {
      method: "POST",
      headers: jsonHeaders({ Cookie: cookie }),
      body: JSON.stringify({ path: "src/lib/portfolioData.ts" }),
    });
    expect(deniedTs.status).toBe(403);
    expect(githubCalls.length).toBe(0);

    const okJson = await fetch(`${baseUrl}/api/admin/github/sync`, {
      method: "POST",
      headers: jsonHeaders({ Cookie: cookie }),
      body: JSON.stringify({}),
    });
    expect(okJson.status).toBe(200);
    expect(await okJson.text()).not.toContain("test-placeholder-token-not-real");
    expect(githubCalls.length).toBe(2);

    // Contact honeypot + rate limit
    const spam = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        name: "Bot",
        email: "bot@example.com",
        message: "Spam link",
        website: "https://spam.example",
      }),
    });
    expect(spam.status).toBe(201);
    expect((await repo.listContactMessages()).length).toBe(0);

    await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        message: "Hello from Alice 1",
      }),
    });
    await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        message: "Hello from Alice 2",
      }),
    });
    const limited = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        message: "Hello from Alice 3",
      }),
    });
    expect(limited.status).toBe(429);
  });

  it("changes password and revokes other active sessions", async () => {
    const login1 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS }),
    });
    const cookie1 = extractCookie(login1);

    const login2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS }),
    });
    const cookie2 = extractCookie(login2);

    const changed = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "POST",
      headers: jsonHeaders({ Cookie: cookie1 }),
      body: JSON.stringify({
        currentPassword: TEST_ADMIN_PASS,
        newPassword: TEST_NEW_PASS,
      }),
    });
    expect(changed.status).toBe(200);

    expect(
      (await fetch(`${baseUrl}/api/admin/messages`, { headers: { Cookie: cookie2 } })).status
    ).toBe(401);
    expect(
      (await fetch(`${baseUrl}/api/admin/messages`, { headers: { Cookie: cookie1 } })).status
    ).toBe(200);
  });
});
