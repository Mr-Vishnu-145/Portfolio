import type { PortfolioData } from "./portfolioData";
import { apiClient, isApiConfigured } from "./api";

/**
 * Triggers server-side GitHub synchronization via the authenticated backend API.
 * GitHub Personal Access Tokens are never stored in or sent from the browser.
 */
export const pushPortfolioToGitHub = async (
  data: PortfolioData
): Promise<{ success: boolean; message: string; commitSha?: string }> => {
  if (!isApiConfigured()) {
    return {
      success: false,
      message:
        "GitHub synchronization requires the backend API (VITE_API_BASE_URL).",
    };
  }

  try {
    const result = await apiClient.syncGitHub(data);
    return {
      success: result.success,
      message: result.message,
      commitSha: result.commitSha,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to synchronize portfolio with GitHub.",
    };
  }
};
