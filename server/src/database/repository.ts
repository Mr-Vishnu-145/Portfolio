import { createClient, type Client } from "@libsql/client";
import type { ValidatedPortfolioData } from "../validation/schemas.js";

export interface ContactMessageRecord {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface LoginAttemptRecord {
  attempt_key: string;
  failed_count: number;
  locked_until: string | null;
}

export interface PortfolioRepository {
  init(): Promise<void>;
  ping(): Promise<boolean>;
  close(): void;
  getPortfolio(): Promise<ValidatedPortfolioData | null>;
  savePortfolio(data: ValidatedPortfolioData): Promise<void>;
  insertContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<void>;
  listContactMessages(): Promise<ContactMessageRecord[]>;
  deleteContactMessage(id: number): Promise<boolean>;
  getAdminPasswordHash(): Promise<string | null>;
  setAdminPasswordHash(hash: string): Promise<void>;
  createSession(tokenHash: string, email: string, expiresAtIso: string): Promise<void>;
  findActiveSession(tokenHash: string): Promise<{ email: string; expires_at: string } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteAllSessions(exceptTokenHash?: string): Promise<void>;
  purgeExpiredSessions(): Promise<void>;
  getLoginAttempt(key: string): Promise<LoginAttemptRecord | null>;
  upsertLoginAttempt(key: string, failedCount: number, lockedUntil: string | null): Promise<void>;
  clearLoginAttempt(key: string): Promise<void>;
}

export function createLibsqlClient(url: string, authToken?: string): Client {
  return createClient({
    url,
    authToken: authToken || undefined,
  });
}

export class LibsqlRepository implements PortfolioRepository {
  private readonly client: Client;
  private initialized = false;

  constructor(client: Client) {
    this.client = client;
  }

  async init(): Promise<void> {
    if (this.initialized) return;

    // Preserve existing portfolio_data and contact_messages schemas and records untouched
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS portfolio_data (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );
    `);

    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await this.client.execute(`
      CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
      ON contact_messages (created_at DESC, id DESC);
    `);

    // Server-side sessions table (stores HMAC-SHA256 digest of opaque cookie token only)
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        admin_email TEXT NOT NULL DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at TEXT NOT NULL
      );
    `);

    // Additive migration if an older admin_sessions table exists without admin_email
    const sessionCols = await this.client.execute("PRAGMA table_info(admin_sessions);");
    const hasEmailCol = sessionCols.rows.some((r) => String(r.name) === "admin_email");
    if (!hasEmailCol) {
      await this.client.execute(
        "ALTER TABLE admin_sessions ADD COLUMN admin_email TEXT NOT NULL DEFAULT '';"
      );
    }

    await this.client.execute(`
      CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
      ON admin_sessions (expires_at);
    `);

    // Single-admin password hash override table
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS admin_credentials (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        password_hash TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Persistent brute-force lockout tracking
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS admin_login_attempts (
        attempt_key TEXT PRIMARY KEY,
        failed_count INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    this.initialized = true;
  }

  async ping(): Promise<boolean> {
    try {
      await this.client.execute("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  close(): void {
    try {
      this.client.close();
    } catch {
      // ignore close errors during shutdown
    }
  }

  async getPortfolio(): Promise<ValidatedPortfolioData | null> {
    await this.init();
    const res = await this.client.execute(
      "SELECT data FROM portfolio_data WHERE id = 1 LIMIT 1"
    );
    if (res.rows.length === 0) return null;
    const raw = res.rows[0]?.data;
    if (typeof raw !== "string") return null;
    return JSON.parse(raw) as ValidatedPortfolioData;
  }

  async savePortfolio(data: ValidatedPortfolioData): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "INSERT OR REPLACE INTO portfolio_data (id, data) VALUES (1, ?)",
      args: [JSON.stringify(data)],
    });
  }

  async insertContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
      args: [input.name, input.email, input.subject, input.message],
    });
  }

  async listContactMessages(): Promise<ContactMessageRecord[]> {
    await this.init();
    const res = await this.client.execute(
      "SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY created_at DESC, id DESC"
    );
    return res.rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      subject: String(row.subject ?? ""),
      message: String(row.message ?? ""),
      created_at: String(row.created_at ?? ""),
    }));
  }

  async deleteContactMessage(id: number): Promise<boolean> {
    await this.init();
    const res = await this.client.execute({
      sql: "DELETE FROM contact_messages WHERE id = ?",
      args: [id],
    });
    return (res.rowsAffected ?? 0) > 0;
  }

  async getAdminPasswordHash(): Promise<string | null> {
    await this.init();
    const res = await this.client.execute(
      "SELECT password_hash FROM admin_credentials WHERE id = 1 LIMIT 1"
    );
    if (res.rows.length === 0) return null;
    const hash = res.rows[0]?.password_hash;
    return typeof hash === "string" && hash.trim() ? hash.trim() : null;
  }

  async setAdminPasswordHash(hash: string): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "INSERT OR REPLACE INTO admin_credentials (id, password_hash, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP)",
      args: [hash],
    });
  }

  async createSession(
    tokenHash: string,
    email: string,
    expiresAtIso: string
  ): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "INSERT INTO admin_sessions (token_hash, admin_email, expires_at) VALUES (?, ?, ?)",
      args: [tokenHash, email, expiresAtIso],
    });
  }

  async findActiveSession(
    tokenHash: string
  ): Promise<{ email: string; expires_at: string } | null> {
    await this.init();
    const res = await this.client.execute({
      sql: "SELECT admin_email, expires_at FROM admin_sessions WHERE token_hash = ? LIMIT 1",
      args: [tokenHash],
    });
    if (res.rows.length === 0) return null;
    const expiresAt = String(res.rows[0]?.expires_at ?? "");
    if (!expiresAt || Date.parse(expiresAt) <= Date.now()) {
      await this.deleteSession(tokenHash);
      return null;
    }
    return {
      email: String(res.rows[0]?.admin_email ?? ""),
      expires_at: expiresAt,
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "DELETE FROM admin_sessions WHERE token_hash = ?",
      args: [tokenHash],
    });
  }

  async deleteAllSessions(exceptTokenHash?: string): Promise<void> {
    await this.init();
    if (exceptTokenHash) {
      await this.client.execute({
        sql: "DELETE FROM admin_sessions WHERE token_hash != ?",
        args: [exceptTokenHash],
      });
    } else {
      await this.client.execute("DELETE FROM admin_sessions");
    }
  }

  async purgeExpiredSessions(): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "DELETE FROM admin_sessions WHERE expires_at <= ?",
      args: [new Date().toISOString()],
    });
  }

  async getLoginAttempt(key: string): Promise<LoginAttemptRecord | null> {
    await this.init();
    const res = await this.client.execute({
      sql: "SELECT attempt_key, failed_count, locked_until FROM admin_login_attempts WHERE attempt_key = ? LIMIT 1",
      args: [key],
    });
    if (res.rows.length === 0) return null;
    return {
      attempt_key: String(res.rows[0]?.attempt_key ?? key),
      failed_count: Number(res.rows[0]?.failed_count ?? 0),
      locked_until:
        typeof res.rows[0]?.locked_until === "string"
          ? res.rows[0].locked_until
          : null,
    };
  }

  async upsertLoginAttempt(
    key: string,
    failedCount: number,
    lockedUntil: string | null
  ): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: `
        INSERT OR REPLACE INTO admin_login_attempts (attempt_key, failed_count, locked_until, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `,
      args: [key, failedCount, lockedUntil],
    });
  }

  async clearLoginAttempt(key: string): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "DELETE FROM admin_login_attempts WHERE attempt_key = ?",
      args: [key],
    });
  }
}
