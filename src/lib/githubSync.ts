import type { PortfolioData } from "./portfolioData";
import { apiClient, isApiConfigured } from "./api";

/**
 * Triggers server-side JSON snapshot synchronization via the authenticated backend API.
 * GitHub credentials never leave the server; the server reads the validated DB record directly.
 */
export const pushPortfolioToGitHub = async (
  _data?: PortfolioData
): Promise<{ success: boolean; message: string; commitSha?: string }> => {
  if (!isApiConfigured()) {
    return {
      success: false,
      message:
        "GitHub snapshot synchronization requires the backend API (VITE_API_BASE_URL).",
    };
  }

  try {
    const result = await apiClient.syncGitHub();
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
          : "Failed to synchronize portfolio snapshot with GitHub.",
    };
  }
};
