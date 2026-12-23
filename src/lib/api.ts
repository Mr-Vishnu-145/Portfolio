import type { PortfolioData, SectionVisibility } from "./portfolioData";

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface HealthStatus {
  status: "ok";
  dbConfigured: boolean;
  dbConnected?: boolean;
  githubConfigured: boolean;
  authConfigured: boolean;
}

export interface SessionStatus {
  authenticated: boolean;
  email?: string;
  expiresAt?: string;
  dbConfigured?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly issues?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    issues?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.issues = issues;
  }
}

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError(
      "Backend API is not configured. Set VITE_API_BASE_URL to connect to the server.",
      503
    );
  }

  const headers = new Headers(options.headers);
  headers.set("X-Requested-With", "XMLHttpRequest");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === "string" && payload.error) ||
      (payload && typeof payload.message === "string" && payload.message) ||
      `Request failed (${response.status})`;
    const issues =
      payload && Array.isArray(payload.issues) ? payload.issues : undefined;
    throw new ApiError(message, response.status, issues);
  }

  return payload as T;
}

export const apiClient = {
  health: () => request<HealthStatus>("/api/health"),

  getPortfolio: () =>
    request<{ data: PortfolioData | null; dbConfigured: boolean }>("/api/portfolio"),

  submitContact: (input: {
    name: string;
    email: string;
    subject?: string;
    message: string;
    website?: string;
  }) =>
    request<{ success: boolean; message: string }>("/api/contact", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getSession: () => request<SessionStatus>("/api/auth/session"),

  login: (email: string, password: string) =>
    request<{ authenticated: boolean; email: string; expiresAt: string }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }
    ),

  logout: () =>
    request<{ authenticated: boolean }>("/api/auth/logout", {
      method: "POST",
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string }>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getAdminPortfolio: () =>
    request<{ data: PortfolioData | null }>("/api/admin/portfolio"),

  savePortfolio: (data: PortfolioData) =>
    request<{ success: boolean; data: PortfolioData }>("/api/admin/portfolio", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  saveVisibility: (visibility: SectionVisibility) =>
    request<{ success: boolean; sectionVisibility: SectionVisibility }>(
      "/api/admin/visibility",
      {
        method: "PATCH",
        body: JSON.stringify(visibility),
      }
    ),

  listMessages: () =>
    request<{ messages: ContactMessage[] }>("/api/admin/messages"),

  deleteMessage: (id: number) =>
    request<{ success: boolean }>(`/api/admin/messages/${id}`, {
      method: "DELETE",
    }),

  syncGitHub: () =>
    request<{ success: boolean; message: string; commitSha?: string }>(
      "/api/admin/github/sync",
      {
        method: "POST",
        body: JSON.stringify({}),
      }
    ),
};
