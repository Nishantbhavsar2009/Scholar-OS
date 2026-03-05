# Development Backlog — Scholar OS

Prioritized task backlog with acceptance criteria and story points.

> **Labels:** `[critical]` must-do for MVP, `[high]` important, `[medium]` nice-to-have, `[low]` can wait.
> **Story points:** 1=trivial, 2=small, 3=medium, 5=large, 8=complex.

---

## Sprint 1 — Foundation

### 1. [critical] Repo skeleton & README — **3 SP**
Setup repo structure, frontend and backend scaffolding.
- **Acceptance:** `cd frontend && npm install && npm run dev` starts Vite on :5173. `cd backend && npm install && npm run dev` starts Express on :3001. `curl localhost:3001/health` returns `{"status":"ok"}`.
- **Status:** ✅ Done

### 2. [critical] IndexedDB task store with CRUD — **5 SP**
Implement full Dexie-based task persistence with create, read, update, delete.
- **Acceptance:** Create a task via Quick Capture → persists after page reload. Edit title/priority → changes persist. Delete task → removed from DB and UI. Filter active/done → correct results.
- **Status:** 🔲 To do

### 3. [high] Bridge create-reminder endpoint (test mode) — **3 SP**
Endpoint accepts reminder data, returns preview of AppleScript that would run.
- **Acceptance:** `POST /api/v1/create-reminder` with `{title, dueDate, preview:true}` → returns AppleScript preview JSON. With `OPENCLAW_TEST_MODE=false` and `preview:false` → executes real command. Record is logged in SQLite.
- **Status:** ✅ Scaffold done (needs real execution testing)

### 4. [high] PWA manifest + service worker caching — **3 SP**
PWA is installable and caches the app shell.
- **Acceptance:** Open Chrome DevTools → Application tab → manifest loads. Service worker registers. "Install" prompt appears. After install, app opens full-screen. Turn off Wi-Fi → cached UI shell still loads.
- **Status:** ✅ Scaffold done (needs browser testing)

### 5. [high] Working Pomodoro timer with intervals — **5 SP**
Implement actual countdown logic in Timer component.
- **Acceptance:** Start timer → counts down from 25:00. Pause/resume works. Skip moves to break. After 4 sessions → long break. Notification fires when session ends. Session is recorded in IndexedDB.
- **Status:** 🔲 To do

---

## Sprint 2 — Core Features

### 6. [medium] Command palette with real routing — **2 SP**
Wire up ⌘K palette to navigate between all 13 screens.
- **Acceptance:** ⌘K opens overlay. Typing filters items. Selecting a nav item navigates to correct route. ESC closes.
- **Status:** ✅ Scaffold done (routing wired, needs all pages)

### 7. [medium] Macro runner: preview + confirm + undo — **5 SP**
Full macro execution lifecycle with preview, confirmation, and undo support.
- **Acceptance:** `POST /api/v1/run-macro` with `preview:true` → returns step previews. With `preview:false` → executes steps, logs to SQLite and file. `POST /api/v1/macro/:id/undo` → rolls back created tasks. Non-undoable steps return manual instructions.
- **Status:** ✅ Scaffold done (needs integration testing)

### 8. [medium] Calendar view with events — **5 SP**
Calendar page with month/week/day views showing tasks with due dates.
- **Acceptance:** Tasks with dates render on correct days. Month/week/day view switcher works. Navigation (prev/next month) works. Events are color-coded by subject.
- **Status:** 🔲 To do

### 9. [medium] Kanban board with drag-and-drop — **5 SP**
Kanban page with 5 columns and draggable cards.
- **Acceptance:** Tasks appear in correct columns. Drag card between columns → status updates and persists. Board selector switches between boards.
- **Status:** 🔲 To do

### 10. [medium] Tasks page with filters and search — **3 SP**
Full tasks page with filter tabs, search, and expandable subtasks.
- **Acceptance:** All/Active/Done tabs filter correctly. Search filters by title. Task rows show priority dots and tags. Clicking a task expands subtasks.
- **Status:** 🔲 To do

---

## Sprint 3 — Polish & Advanced

### 11. [medium] Habits tracker (grid + list views) — **5 SP**
- **Acceptance:** Grid shows habits × days. Toggle cells mark completion. Streak counter updates. List view shows progress bars.

### 12. [medium] Exam planner with chapter progress — **5 SP**
- **Acceptance:** Exam countdown cards show days remaining. Chapter checklist tracks per-chapter completion. Overall progress indicator updates.

### 13. [medium] Analytics page with Recharts — **3 SP**
- **Acceptance:** Daily study hours bar chart renders. Subject time bars render. Activity heatmap shows 12 weeks. Stats row shows totals.

### 14. [medium] Settings page with bridge status — **3 SP**
- **Acceptance:** OpenClaw connection status displays (connected/offline). Test connection shows latency. Bridge token can be shown/hidden. General settings (focus duration, name) save to preferences.json.

### 15. [low] Eisenhower Matrix with drag zones — **5 SP**
- **Acceptance:** 4 quadrants render. Tasks can be dragged between quadrants. Unassigned pool at bottom.

### 16. [low] Timeline / Gantt chart — **5 SP**
- **Acceptance:** Subject rows with CSS Gantt bars. Bars colored by status. 10-week date header.

### 17. [low] Unit tests for macro runner — **3 SP**
- **Acceptance:** Tests for `create_task` step, `resolveStepData`, `undoMacroRun`. All pass with `npm test`.

### 18. [low] Export icons & assets from design — **2 SP**
- **Acceptance:** SVG icons for all subjects in `frontend/public/icons/`. Referenced in components.

### 19. [low] CI workflow skeleton — **2 SP**
- **Acceptance:** `.github/workflows/ci.yml` runs lint + build on PR. Workflow file present and valid YAML.

### 20. [low] Dark mode variant — **5 SP**
- **Acceptance:** Toggle in settings switches to dark palette. All screens render correctly. Preference persists.

---

## Velocity Estimates

| Sprint | Points | Duration (est.) |
|---|---|---|
| Sprint 1 | 19 SP | 1 week |
| Sprint 2 | 20 SP | 1.5 weeks |
| Sprint 3 | 38 SP | 3 weeks |
| **Total** | **77 SP** | **~5.5 weeks** |
