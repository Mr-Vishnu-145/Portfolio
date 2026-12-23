import { useCallback, useEffect, useState } from "react";
import { apiClient, ApiError, isApiConfigured } from "@/lib/api";
import { adminLoginSchema } from "@/lib/validation";

/**
 * Backend-controlled session hook. Never trusts localStorage/sessionStorage as proof of auth.
 */
export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>("");

  const refreshSession = useCallback(async () => {
    if (!isApiConfigured()) {
      setIsAuthenticated(false);
      setAdminEmail("");
      setIsChecking(false);
      return;
    }

    try {
      const session = await apiClient.getSession();
      setIsAuthenticated(Boolean(session.authenticated));
      setAdminEmail(session.email || "");
    } catch {
      setIsAuthenticated(false);
      setAdminEmail("");
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message || "Valid email and password are required.");
    }

    setIsLoggingIn(true);
    try {
      const result = await apiClient.login(parsed.data.email, parsed.data.password);
      if (result.authenticated) {
        setIsAuthenticated(true);
        setAdminEmail(result.email || parsed.data.email);
      }
      return result;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new Error("Authentication failed.");
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (isApiConfigured()) {
        await apiClient.logout();
      }
    } finally {
      setIsAuthenticated(false);
      setAdminEmail("");
    }
  }, []);

  return {
    isAuthenticated,
    setIsAuthenticated,
    isChecking,
    isLoggingIn,
    adminEmail,
    login,
    logout,
    refreshSession,
  };
}
