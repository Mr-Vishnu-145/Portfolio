import type { ServerConfig } from "../config/env.js";
import type { ValidatedPortfolioData } from "../validation/schemas.js";

/**
 * Only pure JSON snapshot paths are permitted.
 * Executable source-code writes (.ts/.js/.tsx) are explicitly disallowed.
 */
const ALLOWED_JSON_SNAPSHOT_PATHS = new Set(["src/data/portfolioData.json"]);

export interface GitHubSyncResult {
  success: boolean;
  status: number;
  message: string;
  commitSha?: string;
}

export function isAllowedSnapshotPath(
  filePath: string,
  configuredAllowedPath: string
): boolean {
  const normalized = filePath.trim().replace(/^\/+/, "");
  if (!normalized || normalized.includes("..") || normalized.includes("\\")) {
    return false;
  }
  if (!normalized.endsWith(".json")) return false;
  if (!ALLOWED_JSON_SNAPSHOT_PATHS.has(normalized)) return false;
  return normalized === configuredAllowedPath;
}

/**
 * Synchronizes a validated pure-JSON portfolio snapshot from the database
 * to the configured repository and branch using server-only GitHub credentials.
 */
export async function syncPortfolioSnapshotToGitHub(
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

  const targetPath = (requestedPath ?? config.githubAllowedPath)
    .trim()
    .replace(/^\/+/, "");

  if (!isAllowedSnapshotPath(targetPath, config.githubAllowedPath)) {
    return {
      success: false,
      status: 403,
      message: "Only the configured JSON snapshot path may be synchronized.",
    };
  }

  if (
    !/^[a-zA-Z0-9_.-]+$/.test(config.githubOwner) ||
    !/^[a-zA-Z0-9_.-]+$/.test(config.githubRepo)
  ) {
    return {
      success: false,
      status: 500,
      message: "Invalid GitHub repository configuration.",
    };
  }

  const jsonSnapshot = JSON.stringify(data, null, 2);
  const base64Content = Buffer.from(jsonSnapshot, "utf-8").toString("base64");
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    config.githubOwner
  )}/${encodeURIComponent(config.githubRepo)}/contents/${targetPath}`;

  try {
    const getRes = await fetchImpl(
      `${endpoint}?ref=${encodeURIComponent(config.githubBranch)}`,
      {
        headers: {
          Authorization: `Bearer ${config.githubToken}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      }
    );

    let currentSha: string | undefined;
    if (getRes.ok) {
      const json = (await getRes.json()) as { sha?: string };
      currentSha = json.sha;
    } else if (getRes.status !== 404) {
      console.error(`GitHub snapshot preflight failed (HTTP ${getRes.status})`);
      return {
        success: false,
        status: 502,
        message: "Failed to read snapshot file from GitHub.",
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
        message: "chore(data): update portfolio JSON snapshot via Admin CMS",
        content: base64Content,
        sha: currentSha,
        branch: config.githubBranch,
      }),
    });

    if (!putRes.ok) {
      console.error(`GitHub snapshot commit failed (HTTP ${putRes.status})`);
      return {
        success: false,
        status: putRes.status === 429 ? 429 : 502,
        message:
          putRes.status === 429
            ? "GitHub API rate limit reached. Please retry shortly."
            : "Failed to update portfolio JSON snapshot on GitHub.",
      };
    }

    const putJson = (await putRes.json()) as { commit?: { sha?: string } };
    console.info(
      `GitHub JSON snapshot synced: ${config.githubOwner}/${config.githubRepo}:${targetPath}`
    );
    return {
      success: true,
      status: 200,
      message: "Portfolio JSON snapshot synchronized to GitHub successfully.",
      commitSha: putJson.commit?.sha,
    };
  } catch {
    console.error("GitHub snapshot sync encountered a network error.");
    return {
      success: false,
      status: 502,
      message: "Network error while communicating with GitHub API.",
    };
  }
}
