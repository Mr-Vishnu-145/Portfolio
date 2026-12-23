import { describe, it, expect } from "vitest";
import { createClient } from "@libsql/client";
import {
  constantTimeStringEqual,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../src/security/crypto.js";
import {
  buildAttemptKey,
  checkLoginLockout,
  recordFailedLogin,
} from "../src/security/lockout.js";
import {
  contactMessageSchema,
  loginSchema,
  portfolioDataSchema,
  projectSchema,
} from "../src/validation/schemas.js";
import { LibsqlRepository } from "../src/database/repository.js";
import { loadConfig } from "../src/config/env.js";
import {
  isAllowedSnapshotPath,
  syncPortfolioSnapshotToGitHub,
} from "../src/services/githubSync.js";

const TEST_SECRET = "test-session-secret-that-is-at-least-32-chars-long";

describe("Server security core modules (offline)", () => {
  it("hashes and verifies passwords with scrypt and constant-time comparison", async () => {
    const hash = await hashPassword("MyStrongPassword!23");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("MyStrongPassword!23", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
    expect(await verifyPassword("MyStrongPassword!23", "invalid$hash")).toBe(false);
    expect(constantTimeStringEqual("admin@example.com", "admin@example.com")).toBe(true);
    expect(constantTimeStringEqual("admin@example.com", "other@example.com")).toBe(false);
  });

  it("generates opaque session tokens and hashes them with HMAC-SHA256 bound to SESSION_SECRET", () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(t1).not.toBe(t2);
    const h1 = hashSessionToken(t1, TEST_SECRET);
    const h2 = hashSessionToken(t1, "different-secret-that-is-at-least-32-chars");
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe(t1);
    expect(h1).not.toBe(h2);
  });

  it("fails fast in production when SESSION_SECRET is missing or too short", () => {
    expect(() =>
      loadConfig({ NODE_ENV: "production", SESSION_SECRET: "short" })
    ).toThrow(/SESSION_SECRET/);
  });

  it("persists sessions, detects expiry, revokes sessions, enforces lockout, and parameterizes SQL", async () => {
    const client = createClient({ url: ":memory:" });
    const repo = new LibsqlRepository(client);
    await repo.init();
    expect(await repo.ping()).toBe(true);

    // Session lifecycle
    const activeHash = hashSessionToken(generateSessionToken(), TEST_SECRET);
    await repo.createSession(
      activeHash,
      "admin@example.com",
      new Date(Date.now() + 60_000).toISOString()
    );
    const found = await repo.findActiveSession(activeHash);
    expect(found?.email).toBe("admin@example.com");

    const expiredHash = hashSessionToken(generateSessionToken(), TEST_SECRET);
    await repo.createSession(
      expiredHash,
      "admin@example.com",
      new Date(Date.now() - 10_000).toISOString()
    );
    expect(await repo.findActiveSession(expiredHash)).toBeNull();

    await repo.deleteSession(activeHash);
    expect(await repo.findActiveSession(activeHash)).toBeNull();

    // Brute-force lockout tracking
    const key = buildAttemptKey("127.0.0.1", "admin@example.com");
    expect((await checkLoginLockout(repo, key)).locked).toBe(false);
    await recordFailedLogin(repo, key, 3, 60_000);
    await recordFailedLogin(repo, key, 3, 60_000);
    expect((await checkLoginLockout(repo, key)).locked).toBe(false);
    const lockedStatus = await recordFailedLogin(repo, key, 3, 60_000);
    expect(lockedStatus.locked).toBe(true);
    expect((await checkLoginLockout(repo, key)).locked).toBe(true);
    await repo.clearLoginAttempt(key);
    expect((await checkLoginLockout(repo, key)).locked).toBe(false);

    // SQLi-like contact payload handled safely via parameterized query
    await repo.insertContactMessage({
      name: "Robert'); DROP TABLE contact_messages;--",
      email: "safe@example.com",
      subject: "Test",
      message: "Checking parameterized query safety.",
    });
    const list = await repo.listContactMessages();
    expect(list.length).toBe(1);
    expect(list[0].name).toContain("DROP TABLE");
    expect(await repo.deleteContactMessage(list[0].id)).toBe(true);
    expect((await repo.listContactMessages()).length).toBe(0);
  });

  it("validates email/password login, contact form, strict project IDs, and rejects malicious URLs", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "pw" }).success).toBe(false);
    expect(
      loginSchema.safeParse({ email: "admin@example.com", password: "pw" }).success
    ).toBe(true);

    expect(
      contactMessageSchema.safeParse({
        name: "Vishnu",
        email: "vishnu@example.com",
        message: "Hello from validation test",
      }).success
    ).toBe(true);

    expect(
      projectSchema.safeParse({
        id: "../evil",
        title: "Bad",
        subtitle: "Bad",
        tech: [],
        desc: "Bad",
        features: [],
        link: "https://example.com",
      }).success
    ).toBe(false);

    expect(
      portfolioDataSchema.safeParse({
        hero: {
          name: "A",
          lastName: "B",
          description: "Dev",
          github: "javascript:alert(1)",
          linkedin: "",
          email: "",
          phone: "",
        },
        about: { bio: "", highlights: [] },
        skills: [],
        projects: [],
        certifications: [],
        experience: [],
        education: [],
        achievements: [],
        resume: { resumeUrl: "/Portfolio/resume.pdf", atsContent: "" },
        contactExtra: { availability: "", responseTime: "", location: "" },
      }).success
    ).toBe(false);
  });

  it("restricts GitHub sync strictly to pure JSON snapshot path and hides tokens", async () => {
    expect(
      isAllowedSnapshotPath("src/data/portfolioData.json", "src/data/portfolioData.json")
    ).toBe(true);
    expect(
      isAllowedSnapshotPath("src/lib/portfolioData.ts", "src/data/portfolioData.json")
    ).toBe(false);
    expect(
      isAllowedSnapshotPath("../secret.json", "src/data/portfolioData.json")
    ).toBe(false);

    const cfg = loadConfig({
      GITHUB_TOKEN: "never-leak-this",
      GITHUB_OWNER: "Mr-Vishnu-145",
      GITHUB_REPO: "Portfolio",
      GITHUB_BRANCH: "master",
      GITHUB_ALLOWED_PATH: "src/data/portfolioData.json",
    });

    const sampleData = portfolioDataSchema.parse({
      hero: {
        name: "A",
        lastName: "B",
        description: "Dev",
        github: "",
        linkedin: "",
        email: "",
        phone: "",
      },
      about: { bio: "", highlights: [] },
      skills: [],
      projects: [],
      certifications: [],
      experience: [],
      education: [],
      achievements: [],
      resume: { resumeUrl: "/Portfolio/resume.pdf", atsContent: "" },
      contactExtra: { availability: "", responseTime: "", location: "" },
    });

    const denied = await syncPortfolioSnapshotToGitHub(
      cfg,
      sampleData,
      "src/lib/portfolioData.ts"
    );
    expect(denied.status).toBe(403);
    expect(denied.message).not.toContain("never-leak-this");

    let called = 0;
    const mockFetch: typeof fetch = async (_url, init) => {
      called++;
      if ((init?.method || "GET") === "GET") {
        return new Response(JSON.stringify({ sha: "123" }), { status: 200 });
      }
      return new Response(JSON.stringify({ commit: { sha: "456" } }), { status: 200 });
    };
    const ok = await syncPortfolioSnapshotToGitHub(cfg, sampleData, undefined, mockFetch);
    expect(ok.success).toBe(true);
    expect(called).toBe(2);
    expect(JSON.stringify(ok)).not.toContain("never-leak-this");
  });
});
