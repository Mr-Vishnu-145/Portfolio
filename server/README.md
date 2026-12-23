# Portfolio Backend API (Express + Turso/libSQL)

Production-ready Express + TypeScript backend powering:
- Single-admin **email + password** authentication (`scrypt` + constant-time verify)
- Brute-force **IP rate limiting + persistent DB lockout** (`admin_login_attempts`)
- **HMAC-SHA256-bound** session token digests stored in `admin_sessions` with `HttpOnly`, `Secure`, `SameSite=None` cookies
- **Strict CSRF Origin/Referer protection**, Helmet headers, HTTPS-only enforcement in production, and explicit CORS allowlist
- Parameterized **Turso / libSQL** queries preserving existing `portfolio_data` and `contact_messages` tables
- Granular protected Admin CMS endpoints + project CRUD
- Contact form validation, honeypot spam trap, rate limiting, and private message access
- Optional **pure-JSON snapshot** GitHub sync (`src/data/portfolioData.json` only — no executable `.ts`/`.js` writes)
- Graceful `SIGTERM`/`SIGINT` shutdown for Render Web Services

---

## Deploying to Render

1. Push your repository to GitHub (after reviewing changes locally).
2. In Render Dashboard, click **New → Blueprint** (uses root [render.yaml](../render.yaml)) **or** **New → Web Service**:
   - **Repository:** `Mr-Vishnu-145/Portfolio`
   - **Branch:** `master`
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Generate secrets locally (never commit them!):
   ```sh
   cd server
   npm run hash-password
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```
4. Set required **Environment Variables** in Render:
   - `NODE_ENV=production`
   - `PORT=10000` (Render sets automatically)
   - `FRONTEND_ORIGIN=https://mr-vishnu-145.github.io`
   - `ADMIN_EMAIL=<your-admin-email>`
   - `ADMIN_PASSWORD_HASH=<scrypt$salt$hash from hash-password>`
   - `SESSION_SECRET=<at least 32 random chars>`
   - `TURSO_DATABASE_URL=libsql://<your-db>.turso.io`
   - `TURSO_AUTH_TOKEN=<your-turso-server-token>`
   - `GITHUB_TOKEN=<optional fine-grained PAT with Contents RW>`
5. Verify Render health endpoint:
   ```sh
   curl https://<your-render-service>.onrender.com/api/health
   ```
   Expected response:
   ```json
   {
     "status": "ok",
     "dbConfigured": true,
     "dbConnected": true,
     "authConfigured": true,
     "githubConfigured": true
   }
   ```
6. Connect the GitHub Pages frontend:
   - Go to **GitHub Repo → Settings → Secrets and variables → Actions → Variables**
   - Add `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` (no trailing slash)
   - Re-run the `Deploy Portfolio to GitHub Pages` GitHub Actions workflow.

---

## Running Tests

On a standard network/CI machine with npm TLS access:
```sh
cd server
npm install
npm run build
npm test
```
