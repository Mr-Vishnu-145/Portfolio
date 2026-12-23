import type { PortfolioData } from "./portfolioData";
import { apiClient, isApiConfigured, type ContactMessage } from "./api";

export type { ContactMessage };

/**
 * All database access now executes strictly on the trusted Express backend.
 * Zero Turso credentials or database tokens are stored or sent from the browser.
 */
export const getIsTursoActive = (): boolean => isApiConfigured();
export const isTursoActive = getIsTursoActive();

export const checkBackendHealth = async () => {
  if (!isApiConfigured()) {
    return {
      connected: false,
      dbConfigured: false,
      githubConfigured: false,
      authConfigured: false,
      message: "VITE_API_BASE_URL is not configured.",
    };
  }
  try {
    const status = await apiClient.health();
    return {
      connected: true,
      dbConfigured: status.dbConfigured,
      dbConnected: status.dbConnected ?? status.dbConfigured,
      githubConfigured: status.githubConfigured,
      authConfigured: status.authConfigured,
      message: status.dbConnected ?? status.dbConfigured
        ? "Connected to backend API and database."
        : "Backend API reachable, but database is not connected.",
    };
  } catch (error) {
    return {
      connected: false,
      dbConfigured: false,
      dbConnected: false,
      githubConfigured: false,
      authConfigured: false,
      message:
        error instanceof Error ? error.message : "Unable to reach backend API.",
    };
  }
};

export const fetchPortfolioFromDb = async (): Promise<PortfolioData | null> => {
  if (!isApiConfigured()) return null;
  try {
    const result = await apiClient.getPortfolio();
    return result.data ?? null;
  } catch {
    return null;
  }
};

export const savePortfolioToDb = async (data: PortfolioData): Promise<boolean> => {
  if (!isApiConfigured()) return false;
  await apiClient.savePortfolio(data);
  return true;
};

export const saveContactMessage = async (
  name: string,
  email: string,
  subject: string,
  message: string,
  website = ""
): Promise<{ success: boolean; message: string }> => {
  if (!isApiConfigured()) {
    return {
      success: false,
      message:
        "Contact backend is not configured yet. Please use the email draft option instead.",
    };
  }
  try {
    const result = await apiClient.submitContact({
      name,
      email,
      subject,
      message,
      website,
    });
    return { success: result.success, message: result.message };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to send message. Please try again.",
    };
  }
};

export const fetchContactMessages = async (): Promise<ContactMessage[]> => {
  if (!isApiConfigured()) return [];
  const result = await apiClient.listMessages();
  return result.messages;
};

export const deleteContactMessage = async (id: number): Promise<boolean> => {
  if (!isApiConfigured()) return false;
  const result = await apiClient.deleteMessage(id);
  return result.success;
};
