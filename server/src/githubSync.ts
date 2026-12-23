import type { ServerConfig } from "./config.js";
import type { ValidatedPortfolioData } from "./validation.js";

const ALLOWED_STATIC_PATHS = new Set([
  "src/lib/portfolioData.ts",
  "src/data/portfolioData.json",
]);

export interface GitHubSyncResult {
  success: boolean;
  status: number;
  message: string;
  commitSha?: string;
}

const PORTFOLIO_TYPES_HEADER = `export interface HeroData { name: string; lastName: string; description: string; github: string; linkedin: string; email: string; phone: string; avatarUrl?: string; }
export interface AboutHighlight { iconType: "education" | "focus" | "lookingFor"; title: string; desc: string; }
export interface AboutData { bio: string; highlights: AboutHighlight[]; objective?: string; journey?: string; interests?: string[]; goals?: string; whatIEnjoyBuilding?: string; learningTimeline?: { date: string; title: string; desc: string }[]; }
export interface SkillItem { name: string; level: "Beginner" | "Intermediate" | "Advanced" | "Expert"; percentage: number; description: string; usedInProjects: string[]; }
export interface SkillCategory { title: string; skills: string[]; skillItems?: SkillItem[]; }
export interface ProjectData { id: string; title: string; subtitle: string; tech: string[]; desc: string; features: string[]; link: string; image?: string; status?: "Completed" | "In Progress" | "Planned"; duration?: string; role?: string; featured?: boolean; problemStatement?: string; businessGoal?: string; architectureDiagram?: string; folderStructure?: string; authenticationFlow?: string; securityFeatures?: string[]; performanceOptimizations?: string[]; challengesFaced?: string[]; solutionsImplemented?: string[]; lessonsLearned?: string[]; timeline?: string; teamSize?: string; keyAchievements?: string[]; testingStrategy?: string; seoOptimization?: string; futureEnhancements?: string[]; databaseSchema?: string; apiFlow?: string; }
export interface CertificationData { id: string; name: string; org: string; image?: string; issueDate?: string; credentialId?: string; skillsLearned?: string[]; verifyUrl?: string; downloadUrl?: string; category?: string; }
export interface ExperienceData { id: string; companyLogo?: string; companyName: string; role: string; duration: string; location: string; responsibilities: string[]; technologiesUsed: string[]; achievements: string[]; projectsWorkedOn: string[]; skillsGained: string[]; }
export interface EducationData { id: string; college: string; degree: string; department: string; duration: string; cgpa: string; relevantCoursework: string[]; projects: string[]; achievements: string[]; activities: string[]; certificates: string[]; }
export interface AchievementItem { id: string; category: "Award" | "Hackathon" | "Contest" | "Contribution" | "Volunteer" | "Leadership"; title: string; organization: string; date: string; description: string; badge?: string; link?: string; }
export interface ResumeData { resumeUrl: string; atsContent: string; }
export interface ContactExtraData { availability: string; responseTime: string; location: string; }
export interface SectionVisibility { about: boolean; skills: boolean; projects: boolean; certifications: boolean; experience: boolean; education: boolean; achievements: boolean; resume: boolean; contact: boolean; }
export interface PortfolioData { hero: HeroData; about: AboutData; skills: SkillCategory[]; projects: ProjectData[]; certifications: CertificationData[]; experience: ExperienceData[]; education: EducationData[]; achievements: AchievementItem[]; resume: ResumeData; contactExtra: ContactExtraData; sectionVisibility?: SectionVisibility; }

export const getSectionVisibility = (data: PortfolioData): SectionVisibility => {
  return data.sectionVisibility || {
    about: true,
    skills: true,
    projects: true,
    certifications: true,
    experience: true,
    education: true,
    achievements: true,
    resume: true,
    contact: true,
  };
};
`;

const PORTFOLIO_FOOTER = `
let memoryPortfolioData: PortfolioData = defaultPortfolioData;

export const getPortfolioData = (): PortfolioData => memoryPortfolioData;

export const savePortfolioData = (data: PortfolioData): void => {
  memoryPortfolioData = {
    ...defaultPortfolioData,
    ...data,
    about: { ...defaultPortfolioData.about, ...(data?.about || {}) },
    hero: { ...defaultPortfolioData.hero, ...(data?.hero || {}) },
    skills: data?.skills || defaultPortfolioData.skills,
    projects: data?.projects || defaultPortfolioData.projects,
    certifications: data?.certifications || defaultPortfolioData.certifications,
    experience: data?.experience || defaultPortfolioData.experience,
    education: data?.education || defaultPortfolioData.education,
    achievements: data?.achievements || defaultPortfolioData.achievements,
    resume: data?.resume || defaultPortfolioData.resume,
    contactExtra: data?.contactExtra || defaultPortfolioData.contactExtra,
    sectionVisibility: data?.sectionVisibility || defaultPortfolioData.sectionVisibility,
  };
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("portfolioDataUpdate"));
  }
};
`;

export function serializePortfolioModule(data: ValidatedPortfolioData): string {
  return `${PORTFOLIO_TYPES_HEADER}\nexport const defaultPortfolioData: PortfolioData = ${JSON.stringify(data, null, 2)};\n${PORTFOLIO_FOOTER}`;
}

export function isAllowedRepoPath(filePath: string, configuredAllowedPath: string): boolean {
  const normalized = filePath.trim().replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.includes("\\")) return false;
  if (!ALLOWED_STATIC_PATHS.has(normalized)) return false;
  return normalized === configuredAllowedPath;
}

/**
 * Performs an authenticated, path-restricted commit to GitHub Contents API.
 * Credentials remain strictly server-side and are never logged or returned.
 */
export async function syncPortfolioToGitHub(
  config: ServerConfig,
  data: ValidatedPortfolioData,
  requestedPath?: string,
  fetchImpl: typeof fetch = fetch
): Promise<GitHubSyncResult> {
  if (!config.githubToken) {
    return {
      success: false,
      status: 503,
      message: "GitHub synchronization is not configured on the server.",
    };
  }

  const targetPath = (requestedPath ?? config.githubAllowedPath).trim().replace(/^\/+/, "");
  if (!isAllowedRepoPath(targetPath, config.githubAllowedPath)) {
    return {
      success: false,
      status: 403,
      message: "Requested file path is not allowed for synchronization.",
    };
  }

  if (!/^[a-zA-Z0-9_.-]+$/.test(config.githubOwner) || !/^[a-zA-Z0-9_.-]+$/.test(config.githubRepo)) {
    return {
      success: false,
      status: 500,
      message: "Invalid GitHub repository configuration.",
    };
  }

  const contentString = targetPath.endsWith(".json")
    ? JSON.stringify(data, null, 2)
    : serializePortfolioModule(data);
  const base64Content = Buffer.from(contentString, "utf-8").toString("base64");
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(config.githubOwner)}/${encodeURIComponent(config.githubRepo)}/contents/${targetPath}`;

  try {
    const getRes = await fetchImpl(`${endpoint}?ref=${encodeURIComponent(config.githubBranch)}`, {
      headers: {
        Authorization: `Bearer ${config.githubToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });

    let currentSha: string | undefined;
    if (getRes.ok) {
      const json = (await getRes.json()) as { sha?: string };
      currentSha = json.sha;
    } else if (getRes.status !== 404) {
      console.error(`GitHub sync preflight failed with HTTP ${getRes.status}`);
      return {
        success: false,
        status: 502,
        message: "Failed to read target file from GitHub repository.",
      };
    }

    const putRes = await fetchImpl(endpoint, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${config.githubToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        message: "chore: update portfolio content via Admin CMS",
        content: base64Content,
        sha: currentSha,
        branch: config.githubBranch,
      }),
    });

    if (!putRes.ok) {
      console.error(`GitHub sync commit failed with HTTP ${putRes.status}`);
      return {
        success: false,
        status: putRes.status === 429 ? 429 : 502,
        message:
          putRes.status === 429
            ? "GitHub API rate limit reached. Please retry shortly."
            : "Failed to commit portfolio updates to GitHub.",
      };
    }

    const putJson = (await putRes.json()) as { commit?: { sha?: string } };
    console.info(`GitHub sync succeeded for ${config.githubOwner}/${config.githubRepo}:${targetPath}`);
    return {
      success: true,
      status: 200,
      message: "Portfolio content synchronized to GitHub successfully.",
      commitSha: putJson.commit?.sha,
    };
  } catch {
    console.error("GitHub sync encountered a network error.");
    return {
      success: false,
      status: 502,
      message: "Network error while communicating with GitHub API.",
    };
  }
}
