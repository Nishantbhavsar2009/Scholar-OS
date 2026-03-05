# Architecture Overview — Scholar OS

## System Components

Scholar OS is a **three-layer local-first architecture**:

### Layer 1: PWA Frontend (React + Vite)
- **Runtime:** Browser (Chrome, Safari, any modern browser)
- **Data:** IndexedDB via Dexie — all task/habit/session data persists locally
- **Styling:** Tailwind CSS with custom Scholar OS design tokens
- **Offline:** Service worker caches app shell for offline launch

### Layer 2: Mac Bridge (Node + Express)
- **Runtime:** Node.js on the user's Mac
- **Data:** SQLite via better-sqlite3 — bridge-side task records and macro execution logs
- **Purpose:** Bridges the web app with macOS capabilities (Apple Reminders, Calendar, osascript)
- **Safety:** All OS commands preview-first, test mode by default

### Layer 3: macOS Integration
- **Apple Reminders:** Created via AppleScript through the bridge
- **Apple Calendar:** Events created via AppleScript through the bridge
- **OpenClaw:** Optional CLI tool for advanced automation
- **osascript:** Native macOS scripting runtime

## Data Flow

```
User → PWA (IndexedDB) → HTTP API → Bridge (SQLite) → osascript / OpenClaw → macOS
       ↑                                                                        ↓
       └────────────────────── Response / Preview ──────────────────────────────┘
```

## Key Design Decisions

1. **Dual storage:** IndexedDB in the browser for speed, SQLite in the bridge for durability. The bridge is the source of truth for OS interactions.
2. **Preview-first macros:** All OS-modifying commands return a preview before execution. Users must explicitly confirm.
3. **No cloud dependency:** Everything runs locally. Cloud features (AI, sync) are scaffolded for later but disabled by default.
4. **PWA-first mobile:** iPhone access is via PWA install, not a native app. This avoids App Store restrictions and keeps the codebase unified.
