import { describe, it, expect } from "vitest";
import {
  defaultPortfolioData,
  generatePortfolioCodeFile,
  getSectionVisibility,
} from "@/lib/portfolioData";
import { isSafeHttpOrRelativeUrl, isSafeMediaUrl } from "@/lib/validation";

describe("Portfolio data integrity & URL validation", () => {
  it("keeps all existing required sections populated", () => {
    expect(defaultPortfolioData.hero.name).toBeTruthy();
    expect(defaultPortfolioData.projects.length).toBeGreaterThanOrEqual(3);
    expect(defaultPortfolioData.skills.length).toBeGreaterThanOrEqual(1);
    expect(defaultPortfolioData.certifications.length).toBeGreaterThanOrEqual(1);
    expect(defaultPortfolioData.education.length).toBeGreaterThanOrEqual(1);
  });

  it("ensures every dynamic link uses a safe URL scheme", () => {
    expect(isSafeHttpOrRelativeUrl(defaultPortfolioData.hero.github, true)).toBe(true);
    expect(isSafeHttpOrRelativeUrl(defaultPortfolioData.hero.linkedin, true)).toBe(true);

    for (const p of defaultPortfolioData.projects) {
      expect(isSafeHttpOrRelativeUrl(p.link, true)).toBe(true);
      if (p.image) expect(isSafeMediaUrl(p.image, false)).toBe(true);
    }

    for (const c of defaultPortfolioData.certifications) {
      if (c.verifyUrl) expect(isSafeMediaUrl(c.verifyUrl, true)).toBe(true);
      if (c.downloadUrl) expect(isSafeMediaUrl(c.downloadUrl, true)).toBe(true);
    }

    for (const a of defaultPortfolioData.achievements) {
      if (a.link) expect(isSafeHttpOrRelativeUrl(a.link, true)).toBe(true);
    }

    expect(isSafeMediaUrl(defaultPortfolioData.resume.resumeUrl, true)).toBe(true);
  });

  it("returns default section visibility flags cleanly", () => {
    const vis = getSectionVisibility(defaultPortfolioData);
    expect(vis.projects).toBe(true);
    expect(vis.skills).toBe(true);
    expect(vis.contact).toBe(true);
  });

  it("serializes portfolio data without infinite recursion", () => {
    const code = generatePortfolioCodeFile(defaultPortfolioData);
    expect(code).toContain("export const defaultPortfolioData");
    expect(code).toContain(defaultPortfolioData.hero.name);
  });
});
