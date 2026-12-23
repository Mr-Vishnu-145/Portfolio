import { createClient, type Client } from "@libsql/client";
import type { ValidatedPortfolioData } from "./validation.js";

export interface ContactMessageRecord {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface PortfolioRepository {
  init(): Promise<void>;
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
  createSession(tokenHash: string, expiresAtIso: string): Promise<void>;
  findActiveSession(tokenHash: string): Promise<{ expires_at: string } | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteAllSessions(exceptTokenHash?: string): Promise<void>;
  purgeExpiredSessions(): Promise<void>;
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

    // Preserve existing portfolio_data and contact_messages schemas untouched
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

    // Server-side admin sessions (stores SHA-256 hash of cookie token only)
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at TEXT NOT NULL
      );
    `);

    // Optional password hash override table (created non-destructively)
    await this.client.execute(`
      CREATE TABLE IF NOT EXISTS admin_credentials (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        password_hash TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    this.initialized = true;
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

  async createSession(tokenHash: string, expiresAtIso: string): Promise<void> {
    await this.init();
    await this.client.execute({
      sql: "INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)",
      args: [tokenHash, expiresAtIso],
    });
  }

  async findActiveSession(
    tokenHash: string
  ): Promise<{ expires_at: string } | null> {
    await this.init();
    const res = await this.client.execute({
      sql: "SELECT expires_at FROM admin_sessions WHERE token_hash = ? LIMIT 1",
      args: [tokenHash],
    });
    if (res.rows.length === 0) return null;
    const expiresAt = String(res.rows[0]?.expires_at ?? "");
    if (!expiresAt || Date.parse(expiresAt) <= Date.now()) {
      await this.deleteSession(tokenHash);
      return null;
    }
    return { expires_at: expiresAt };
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
}
