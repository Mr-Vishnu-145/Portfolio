import type { PortfolioRepository } from "../database/repository.js";

export interface LockoutStatus {
  locked: boolean;
  retryAfterSeconds: number;
  failedAttempts: number;
}

export function buildAttemptKey(ip: string, email: string): string {
  const normalizedIp = (ip || "unknown").trim().slice(0, 80);
  const normalizedEmail = (email || "").trim().toLowerCase().slice(0, 254);
  return `${normalizedIp}|${normalizedEmail}`;
}

/**
 * Checks whether a given IP+email key is currently locked out.
 */
export async function checkLoginLockout(
  repo: PortfolioRepository,
  key: string
): Promise<LockoutStatus> {
  const record = await repo.getLoginAttempt(key);
  if (!record || !record.locked_until) {
    return {
      locked: false,
      retryAfterSeconds: 0,
      failedAttempts: record?.failed_count ?? 0,
    };
  }

  const lockedUntilMs = Date.parse(record.locked_until);
  const now = Date.now();
  if (Number.isNaN(lockedUntilMs) || lockedUntilMs <= now) {
    await repo.clearLoginAttempt(key);
    return { locked: false, retryAfterSeconds: 0, failedAttempts: 0 };
  }

  return {
    locked: true,
    retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - now) / 1000)),
    failedAttempts: record.failed_count,
  };
}

/**
 * Records a failed login attempt and applies temporary lockout once threshold is reached.
 */
export async function recordFailedLogin(
  repo: PortfolioRepository,
  key: string,
  maxAttempts: number,
  lockoutMs: number
): Promise<LockoutStatus> {
  const existing = await repo.getLoginAttempt(key);
  const nextCount = (existing?.failed_count ?? 0) + 1;
  const shouldLock = nextCount >= maxAttempts;
  const lockedUntil = shouldLock
    ? new Date(Date.now() + lockoutMs).toISOString()
    : null;

  await repo.upsertLoginAttempt(key, nextCount, lockedUntil);

  return {
    locked: shouldLock,
    retryAfterSeconds: shouldLock ? Math.ceil(lockoutMs / 1000) : 0,
    failedAttempts: nextCount,
  };
}
