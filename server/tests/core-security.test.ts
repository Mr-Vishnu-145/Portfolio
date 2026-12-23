import { describe, it, expect } from "vitest";
import { createClient } from "@libsql/client";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../src/security.js";
import {
  contactMessageSchema,
  portfolioDataSchema,
} from "../src/validation.js";
import { LibsqlRepository } from "../src/db.js";
import { loadConfig } from "../src/config.js";
import { isAllowedRepoPath, syncPortfolioToGitHub } from "../src/githubSync.js";

describe("Server security core modules (offline)", () => {
  it("hashes and verifies passwords with scrypt and timing-safe compare", async () => {
    const hash = await hashPassword("MyStrongPassword!23");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("MyStrongPassword!23", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
    expect(await verifyPassword("MyStrongPassword!23", "invalid$hash")).toBe(false);
  });

  it("generates opaque session tokens and hashes them deterministically with SHA-256", () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(t1).not.toBe(t2);
    expect(hashSessionToken(t1)).toHaveLength(64);
    expect(hashSessionToken(t1)).not.toBe(t1);
  });

  it("persists sessions, detects expiration, revokes sessions, and stores contact messages safely", async () => {
    const client = createClient({ url: ":memory:" });
    const repo = new LibsqlRepository(client);
    await repo.init();

    const activeHash = hashSessionToken(generateSessionToken());
    await repo.createSession(activeHash, new Date(Date.now() + 60_000).toISOString());
    expect(await repo.findActiveSession(activeHash)).not.toBeNull();

    const expiredHash = hashSessionToken(generateSessionToken());
    await repo.createSession(expiredHash, new Date(Date.now() - 10_000).toISOString());
    expect(await repo.findActiveSession(expiredHash)).toBeNull();

    await repo.deleteSession(activeHash);
    expect(await repo.findActiveSession(activeHash)).toBeNull();

    // Parameterized insert handles SQL-injection-like payloads safely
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

  it("validates contact messages and rejects malicious URLs", () => {
    expect(
      contactMessageSchema.safeParse({
        name: "Vishnu",
        email: "vishnu@example.com",
        message: "Hello from validation test",
      }).success
    ).toBe(true);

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

  it("enforces GitHub sync path allowlist and hides tokens", async () => {
    expect(isAllowedRepoPath("src/lib/portfolioData.ts", "src/lib/portfolioData.ts")).toBe(true);
    expect(isAllowedRepoPath("../secret.txt", "src/lib/portfolioData.ts")).toBe(false);
    expect(isAllowedRepoPath("package.json", "src/lib/portfolioData.ts")).toBe(false);

    const cfg = loadConfig({
      GITHUB_TOKEN: "never-leak-this",
      GITHUB_OWNER: "Mr-Vishnu-145",
      GITHUB_REPO: "Portfolio",
      GITHUB_BRANCH: "master",
      GITHUB_ALLOWED_PATH: "src/lib/portfolioData.ts",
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

    const denied = await syncPortfolioToGitHub(cfg, sampleData, "src/App.tsx");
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
    const ok = await syncPortfolioToGitHub(cfg, sampleData, undefined, mockFetch);
    expect(ok.success).toBe(true);
    expect(called).toBe(2);
    expect(JSON.stringify(ok)).not.toContain("never-leak-this");
  });
});
