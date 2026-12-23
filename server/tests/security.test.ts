import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createClient } from "@libsql/client";
import { createApp } from "../src/app.js";
import { LibsqlRepository } from "../src/db.js";
import { hashPassword, hashSessionToken } from "../src/security.js";
import { loadConfig } from "../src/config.js";
import type { ValidatedPortfolioData } from "../src/validation.js";

const TEST_ADMIN_PASS = "CorrectHorseBatteryStaple!";
const TEST_NEW_PASS = "AnotherSuperSecurePass99!";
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

describe("Express backend security suite", () => {
  let server: Server;
  let baseUrl: string;
  let repo: LibsqlRepository;
  let githubCalls: Array<{ url: string; method: string; body?: string }>;

  beforeEach(async () => {
    githubCalls = [];
    const client = createClient({ url: ":memory:" });
    repo = new LibsqlRepository(client);
    await repo.init();

    const adminHash = await hashPassword(TEST_ADMIN_PASS);
    const config = loadConfig({
      PORT: "0",
      NODE_ENV: "test",
      FRONTEND_ORIGIN: ALLOWED_ORIGIN,
      ADMIN_PASSWORD_HASH: adminHash,
      SESSION_TTL_HOURS: "1",
      SESSION_COOKIE_NAME: "portfolio_admin_session",
      GITHUB_TOKEN: "test-placeholder-token-not-real",
      GITHUB_OWNER: "Mr-Vishnu-145",
      GITHUB_REPO: "Portfolio",
      GITHUB_BRANCH: "master",
      GITHUB_ALLOWED_PATH: "src/lib/portfolioData.ts",
    });

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      githubCalls.push({
        url,
        method: init?.method || "GET",
        body: typeof init?.body === "string" ? init.body : undefined,
      });
      if ((init?.method || "GET") === "GET") {
        return new Response(JSON.stringify({ sha: "abc123" }), { status: 200 });
      }
      return new Response(JSON.stringify({ commit: { sha: "def456" } }), {
        status: 200,
      });
    };

    const app = createApp({
      config,
      repo,
      fetchImpl: mockFetch,
      contactRateLimitMax: 3,
      loginRateLimitMax: 5,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it("blocks unauthenticated access to all protected admin endpoints", async () => {
    const checks = [
      fetch(`${baseUrl}/api/admin/messages`),
      fetch(`${baseUrl}/api/admin/messages/1`, { method: "DELETE" }),
      fetch(`${baseUrl}/api/admin/portfolio`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(samplePortfolio),
      }),
      fetch(`${baseUrl}/api/admin/github/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: samplePortfolio }),
      }),
      fetch(`${baseUrl}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: TEST_ADMIN_PASS,
          newPassword: TEST_NEW_PASS,
        }),
      }),
    ];

    const responses = await Promise.all(checks);
    for (const res of responses) {
      expect(res.status).toBe(401);
    }
    expect(githubCalls.length).toBe(0);
  });

  it("rejects invalid login credentials and sets HttpOnly cookie on valid login", async () => {
    const bad = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "wrong-password" }),
    });
    expect(bad.status).toBe(401);

    const good = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    expect(good.status).toBe(200);
    const setCookie = good.headers.get("set-cookie") || "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("portfolio_admin_session=");
  });

  it("revokes session server-side on logout", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    const cookie = extractCookie(login);

    const beforeLogout = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: cookie },
    });
    expect(beforeLogout.status).toBe(200);

    await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookie },
    });

    const afterLogout = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: cookie },
    });
    expect(afterLogout.status).toBe(401);
  });

  it("rejects expired sessions", async () => {
    const rawToken = "expired-test-token";
    await repo.createSession(
      hashSessionToken(rawToken),
      new Date(Date.now() - 10_000).toISOString()
    );

    const res = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: `portfolio_admin_session=${rawToken}` },
    });
    expect(res.status).toBe(401);
  });

  it("validates contact form, handles honeypot spam, and enforces rate limits", async () => {
    const invalid = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", email: "not-an-email", message: "hi" }),
    });
    expect(invalid.status).toBe(400);

    // Honeypot submission silently succeeds without persisting
    const spam = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Bot",
        email: "bot@example.com",
        message: "Buy cheap links now",
        website: "https://spam.example",
      }),
    });
    expect(spam.status).toBe(201);
    expect((await repo.listContactMessages()).length).toBe(0);

    // Valid submission stored
    const valid = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        subject: "Role Inquiry",
        message: "Hello, interested in discussing a role.",
      }),
    });
    expect(valid.status).toBe(201);
    expect((await repo.listContactMessages()).length).toBe(1);

    // Fourth request within window exceeds limit of 3
    const rateLimited = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        message: "Rate limit check message.",
      }),
    });
    expect(rateLimited.status).toBe(429);
  });

  it("rejects malicious javascript: URLs in portfolio updates", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    const cookie = extractCookie(login);

    const malicious: ValidatedPortfolioData = {
      ...samplePortfolio,
      projects: [
        {
          ...samplePortfolio.projects[0],
          link: "javascript:alert(1)",
        },
      ],
    };

    const res = await fetch(`${baseUrl}/api/admin/portfolio`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify(malicious),
    });
    expect(res.status).toBe(400);
  });

  it("enforces path allowlist on GitHub sync and never leaks tokens", async () => {
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    const cookie = extractCookie(login);

    const denied = await fetch(`${baseUrl}/api/admin/github/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        data: samplePortfolio,
        path: "../../etc/passwd",
      }),
    });
    expect(denied.status).toBe(403);
    expect(githubCalls.length).toBe(0);

    const allowed = await fetch(`${baseUrl}/api/admin/github/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ data: samplePortfolio }),
    });
    expect(allowed.status).toBe(200);
    const bodyText = await allowed.text();
    expect(bodyText).not.toContain("test-placeholder-token-not-real");
    expect(githubCalls.length).toBe(2);
  });

  it("blocks state-changing requests from disallowed origins", async () => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({
        name: "Mallory",
        email: "mallory@example.com",
        message: "Cross-origin test",
      }),
    });
    expect(res.status).toBe(403);
  });

  it("updates admin password and revokes other sessions", async () => {
    const login1 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    const cookie1 = extractCookie(login1);

    const login2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: TEST_ADMIN_PASS }),
    });
    const cookie2 = extractCookie(login2);

    const changeRes = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie1,
      },
      body: JSON.stringify({
        currentPassword: TEST_ADMIN_PASS,
        newPassword: TEST_NEW_PASS,
      }),
    });
    expect(changeRes.status).toBe(200);

    // Other session revoked
    const revoked = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: cookie2 },
    });
    expect(revoked.status).toBe(401);

    // Current session stays valid
    const stillValid = await fetch(`${baseUrl}/api/admin/messages`, {
      headers: { Cookie: cookie1 },
    });
    expect(stillValid.status).toBe(200);
  });
});
