# Vishnu V — Developer Portfolio

A modern, cinematic, dark-first developer portfolio for **Vishnu V** (Java Full-Stack Developer), paired with a hardened **Express + Turso/libSQL** backend API for secure Admin CMS management, contact message handling, and server-side GitHub synchronization.

**Live site:** https://mr-vishnu-145.github.io/Portfolio/

---

## Features

- **Cinematic Design System:** Obsidian dark mode (default) & Alabaster light mode with high-contrast tokens, fluid `clamp()` typography (`Space Grotesk`, `Inter`, `JetBrains Mono`), and restrained brushed-emerald accents.
- **Complete Portfolio Sections:** Hero, About, Featured Projects & Case Studies (search/filter/sort), Technical Skills, Work/Project Experience, Education, Achievements, Certifications (grid/timeline + document preview), Resume (PDF + ATS plain-text copy), and Contact.
- **Motion & Interactions:** Unified Framer Motion choreography respecting `prefers-reduced-motion`, desktop-only CSS 3D project card tilt, and a DPR-aware Canvas particle backdrop that pauses when hidden or offscreen.
- **Secure Admin CMS (`/admin`, `/admin/edit-project/:id`):** 12 management tabs backed by server-side `scrypt` authentication, SHA-256-hashed `HttpOnly` session cookies, Zod input validation, parameterized Turso/libSQL queries, and path-restricted GitHub sync.
- **Performance:** Static extracted media under `public/media/`, route-level `React.lazy` code splitting, and vendor chunking.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui / Radix UI, Framer Motion, React Router (`HashRouter`), Zustand, React Query, Zod, Lucide Icons, Sonner
- **Backend (`server/`):** Node.js, Express, TypeScript, `@libsql/client` (Turso/libSQL), `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `zod`
- **Testing:** Vitest, Testing Library

---

## Local Development

### 1. Frontend

```sh
npm ci
cp .env.example .env   # Set VITE_API_BASE_URL (optional for read-only static mode)
npm run dev
```

Useful scripts:
```sh
npx tsc --noEmit   # TypeScript check
npm run lint       # ESLint check
npm test           # Vitest suite
npm run build      # Production build to dist/
npm run preview    # Preview built site locally
```

### 2. Backend API (`server/`)

Because GitHub Pages serves static files only, privileged authentication, database access, and GitHub sync run inside `server/`.

```sh
cd server
npm install
npm run hash-password    # Generates ADMIN_PASSWORD_HASH (scrypt)
cp .env.example .env     # Fill in real server-side secrets
npm run dev
```

Backend scripts:
```sh
npm run build   # Compile TypeScript to server/dist/
npm start       # Run production server
npm test        # Run Express security & core unit tests
```

---

## Environment Variables (Placeholders Only)

**Frontend (`.env` / GitHub Actions Repository Variable):**
```env
VITE_API_BASE_URL=https://your-express-api.example.com
```

**Backend (`server/.env` / Hosting Provider Secrets):**
```env
PORT=4000
NODE_ENV=production
FRONTEND_ORIGIN=https://mr-vishnu-145.github.io
ADMIN_PASSWORD_HASH=scrypt$REPLACE_WITH_SALT_HEX$REPLACE_WITH_HASH_HEX
SESSION_TTL_HOURS=12
SESSION_COOKIE_NAME=portfolio_admin_session
TURSO_DATABASE_URL=libsql://YOUR-DATABASE-NAME.turso.io
TURSO_AUTH_TOKEN=REPLACE_WITH_TURSO_SERVER_TOKEN
GITHUB_TOKEN=REPLACE_WITH_FINE_GRAINED_GITHUB_PAT
GITHUB_OWNER=Mr-Vishnu-145
GITHUB_REPO=Portfolio
GITHUB_BRANCH=master
GITHUB_ALLOWED_PATH=src/lib/portfolioData.ts
```

---

## Security Notes

- **Never** expose Turso tokens, GitHub PATs, or password hashes through `VITE_*` variables or browser storage (`localStorage` / `sessionStorage`).
- **Rotate** any credentials that may have been exposed in earlier builds or browser storage.
- All admin endpoints (`/api/admin/*`, `/api/auth/change-password`) enforce active server-side sessions stored as SHA-256 hashes in `admin_sessions`.
- GitHub synchronization restricts commits exclusively to `GITHUB_ALLOWED_PATH`.

---

## Deployment

- **Frontend (GitHub Pages):** Pushes to `master` (or `main`) run [.github/workflows/deploy.yml](.github/workflows/deploy.yml), executing typecheck, tests, Vite build (`base: "/Portfolio/"`), and deploying `dist/`. Set `VITE_API_BASE_URL` under **Settings → Secrets and variables → Actions → Variables** to connect the live site to your deployed API.
- **Backend (Render / Railway / Fly.io):** Deploy `server/` as a Node.js service with build command `npm install && npm run build`, start command `npm start`, and all `server/.env.example` variables set as encrypted secrets.
