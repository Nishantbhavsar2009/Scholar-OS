# Scholar OS — Student Productivity Operating System

A **premium, minimal, local-first PWA** for students to plan, focus, and manage their academic life. Runs on MacBook + iPhone with zero cloud dependencies by default.

> 🔒 **Privacy-first:** All data stays on your device. No accounts, no cloud sync, no telemetry.

---

## Architecture

```
┌───────────────────────────────────────────────────────┐
│  iPhone / Browser                                     │
│  ┌─────────────────────────────────────────────────┐  │
│  │  Scholar OS PWA (React + Vite + Tailwind)       │  │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌─────────┐  │  │
│  │  │ Dashbd │ │ Tasks  │ │ Kanban │ │ Focus   │  │  │
│  │  └────────┘ └────────┘ └────────┘ └─────────┘  │  │
│  │  IndexedDB (Dexie) — local persistence          │  │
│  └─────────────────────┬───────────────────────────┘  │
│                        │ HTTP (localhost / tunnel)     │
│  ┌─────────────────────▼───────────────────────────┐  │
│  │  Mac Bridge (Node + Express + SQLite)           │  │
│  │  ┌───────────────┐  ┌────────────────────────┐  │  │
│  │  │ OpenClaw API  │  │ Macro Runner           │  │  │
│  │  │ AppleScript   │  │ preview → confirm → do │  │  │
│  │  └───────────────┘  └────────────────────────┘  │  │
│  └─────────────────────────────────────────────────┘  │
│  macOS (Apple Reminders, Calendar, osascript)         │
└───────────────────────────────────────────────────────┘
```

**Frontend** — React 19 + Vite + Tailwind. 13 screens designed from a Scholar's Workbench aesthetic. Data persists in IndexedDB via Dexie.

**Backend (Bridge)** — Express server running locally on your Mac. Bridges the PWA with macOS capabilities (Apple Reminders, Calendar, OpenClaw). All OS commands use preview mode by default.

**Memory** — Local JSON/MD files for user preferences, macro templates. User-editable, never uploaded.

---

## Quick Start

### Prerequisites
- **Node.js 18+** and **npm** (or yarn)
- **macOS** (for the bridge — the PWA alone works on any OS)
- Optional: [OpenClaw](https://github.com/nichochar/openclaw) for advanced automation

### Run Locally

```bash
# 1. Clone and enter
git clone <repo-url> && cd scholar-os

# 2. Install + start backend bridge
cd backend && npm install && npm run dev
# Bridge runs on http://localhost:3001

# 3. In a new terminal — install + start frontend
cd frontend && npm install && npm run dev
# Frontend runs on http://localhost:5173

# 4. Open in browser
open http://localhost:5173
```

Or use the setup script:

```bash
chmod +x scripts/setup-dev.sh && ./scripts/setup-dev.sh
```

### Access from iPhone
See [docs/PWA_INSTALL_IPHONE.md](docs/PWA_INSTALL_IPHONE.md) for step-by-step instructions.

### Connect OpenClaw
See [docs/MAC_OPENCLAW_CONNECT.md](docs/MAC_OPENCLAW_CONNECT.md).

---

## Project Structure

```
frontend/          React PWA (Vite + Tailwind)
  src/components/  Reusable UI components
  src/pages/       Page-level components (13 screens)
  src/lib/         Utilities (DB, bridge client)
  public/          PWA manifest, service worker, icons
  design/source/   Original design specs (archived)

backend/           Mac Bridge (Express + SQLite)
  bridge/          Server, OpenClaw, macros, DB

memory/            Local user data (editable, never committed)
docs/              Developer documentation
tests/             QA checklists and test plans
scripts/           Dev convenience scripts
```

---

## Developer Conventions

- **JS:** ES Modules (`import`/`export`)
- **Format:** Prettier + ESLint (see `.eslintrc.json`, `prettier.config.js`)
- **Branching:** `main` = production, `dev` = active development, `feat/<desc>` for features
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/)
- **Tests:** Jest for backend units, Playwright for frontend E2E (planned)
- **Env vars:** dotenv — see `.env.example` files

---

## Privacy & Security

- All data is stored locally (IndexedDB + SQLite) — **nothing is uploaded by default**
- The Mac bridge runs on localhost only — see [docs/SECURITY.md](docs/SECURITY.md)
- To clear all personal data: `rm -rf memory/`
- No tracking, no analytics, no cloud AI services

---

## Links

- [Quickstart (Mac)](docs/QUICKSTART_MAC.md)
- [PWA Install on iPhone](docs/PWA_INSTALL_IPHONE.md)
- [OpenClaw Connect](docs/MAC_OPENCLAW_CONNECT.md)
- [Design Mapping](docs/DESIGN_MAPPING.md)
- [Dev Backlog](docs/BACKLOG.md)
- [Security Notes](docs/SECURITY.md)
- [Macro Schema](docs/MACRO_SCHEMA.md)
