# Scholar OS — Student Productivity Operating System (PWA)
## Product Requirements Document

**Last Updated:** March 2026

---

## Problem Statement
Design a premium, minimal, fast, and mobile-first Student Productivity Operating System (PWA) — a single product for planning, focused study, and life management that runs flawlessly on MacBook and iPhone.

## User Persona
- **Name:** Arjun Mehta
- **Age:** 16, Grade 11
- **Goal:** SAT prep + top CS program admission
- **Activities:** Basketball, coding evenings
- **Needs:** Serious study routines, project tracking, focus tools

## User Choices
- **Color Palette:** #F4F0E4 (cream bg), #44A194 (teal), #537D96 (steel blue), #EC8F8D (coral)
- **Design:** Curved rounded edges (16px on cards), design-only prototype
- **Scope:** All 13 screens equally important, design prototype only (no backend)

---

## Architecture
- **Frontend:** React SPA + React Router DOM
- **Styling:** Tailwind CSS + CSS custom properties (design tokens)
- **Charts:** Recharts (Analytics page)
- **Icons:** Lucide React
- **Data:** All mocked inline (design prototype)
- **Layout:** Fixed sidebar (248px) on desktop, bottom tab nav on mobile

---

## Core Design Tokens
```css
--c-bg: #F4F0E4        /* Warm cream background */
--c-card: #F9F7F2      /* Card surface */
--c-teal: #44A194      /* Primary accent */
--c-blue: #537D96      /* Secondary accent */
--c-coral: #EC8F8D     /* Alert / highlight accent */
--c-ink: #132A2F       /* Primary text */
--c-muted: #64748B     /* Secondary text */
--r-card: 16px         /* Card border radius */
--r-btn: 10px          /* Button border radius */
```

---

## Screens Implemented (13 total)

| # | Screen | Route | Status |
|---|--------|-------|--------|
| 1 | Dashboard | `/` | ✅ Complete |
| 2 | Tasks | `/tasks` | ✅ Complete |
| 3 | Kanban Board | `/kanban` | ✅ Complete |
| 4 | Calendar | `/calendar` | ✅ Complete |
| 5 | Timeline/Gantt | `/timeline` | ✅ Complete |
| 6 | Eisenhower Matrix | `/eisenhower` | ✅ Complete |
| 7 | Focus/Pomodoro | `/pomodoro` | ✅ Complete |
| 8 | Habits Tracker | `/habits` | ✅ Complete |
| 9 | Exam Planner | `/exams` | ✅ Complete |
| 10 | Macro Studio | `/macros` | ✅ Complete |
| 11 | Analytics/Stats | `/stats` | ✅ Complete |
| 12 | Settings/OpenClaw | `/settings` | ✅ Complete |
| 13 | Command Palette | Overlay (⌘K) | ✅ Complete |

---

## Features Implemented

### Layout System
- Fixed left sidebar (248px) with grouped navigation (Workspace / Planning / Study / Tools)
- Mobile: fixed bottom tab bar (5 items) + floating action button (FAB)
- Mobile header with page title + search button
- OpenClaw bridge status in sidebar footer with pulsing dot

### Command Palette (⌘K)
- Opens via ⌘K keyboard shortcut or search button
- Searchable navigation + actions
- Groups: Navigate, Actions
- Keyboard shortcuts displayed (N, F)
- Privacy note ("All data is local") in footer

### Dashboard
- Bento grid layout with 7 widgets
- SAT 2025 countdown (47 days) — hero teal card
- Today's Focus widget with SVG ring timer (32:14)
- Today's Tasks (4 tasks, toggleable)
- Habits Today (4 habits with flame streaks)
- This Week stats (18.5h, 24 tasks, 12 sessions, 82%)
- Upcoming Deadlines (Physics Test 8d, CS 14d, Math 22d, SAT 47d)
- Quick Macros widget

### Tasks
- Filter tabs: All / Active / Done
- Search input
- Expandable task rows with subtasks
- Priority dots (coral=high, blue=medium, teal=low)
- Subject tags with color coding

### Kanban
- 5 columns: Backlog, To Do, In Progress, Review, Done
- Board selector (SAT Prep, CS Projects, School Work)
- Cards with subject tags + priority dots + due dates

### Calendar
- Month / Week / Day view switcher
- Feb 2025 month grid with colored events
- Week view with event blocks
- Day view with time slots

### Timeline/Gantt
- 5 subject rows (Math, CS, Physics, English, SAT Prep)
- CSS-based Gantt bars (done/active/planned states)
- 10-week date range header

### Eisenhower Matrix
- 4 quadrant layout: Do First / Schedule / Delegate / Eliminate
- Task chips with drag indicator styling
- Unassigned tasks pool at bottom
- Color-coded by urgency/importance

### Focus/Pomodoro
- Large SVG ring timer (280px diameter) with progress arc
- Session indicator dots (4 sessions)
- Session log (today's focus sessions)
- Subject selector
- Play/Pause/Skip/Stop controls

### Habits
- Grid view: habits × 31 days (Jan 2025) table
- List view: habit card with mini progress bar
- Streak counters with flame icons
- Toggle cells

### Exam Planner
- 4 exam countdown cards (SAT, Physics, CS, Math)
- Chapter checklist with per-chapter progress bars
- Circular overall progress indicator
- Suggested study blocks sidebar

### Macro Studio
- 3-panel layout: Template List | Step Editor | Preview/Logs
- 5 templates (Exam Prep Booster, Deep Work Start, etc.)
- Step editor with editable input fields
- Preview Changes panel showing Apple Calendar/Reminder changes
- Run Macro → Success state + Undo button
- Recent macro run logs

### Analytics
- Top stats row (18.5h, 12 sessions, 82%, 15d streak)
- Daily study hours bar chart (Recharts)
- Time per subject horizontal bars
- 12-week activity heatmap (84 cells)
- Recent sessions list with quality dots

### Settings
- Privacy banner ("data never leaves your device")
- OpenClaw connection panel with status, port, heartbeat
- Bridge token (show/hide)
- Test Connection button with latency result
- Toggle connected/offline
- Recent macro runs via bridge
- General settings (focus duration, student name, etc.)

---

## Design System

### Typography
- Font: Inter (Google Fonts) + JetBrains Mono for code/numbers
- H1: 26-30px, weight 900, tracking -0.03em
- H2: 20-22px, weight 800
- Body: 13-15px, weight 400-500
- Caption: 10-12px, weight 600-700, uppercase + letter-spacing

### Animations
- Page entrance: `anim-fade-in` (0.3s fadeIn)
- Cards: `anim-slide-up` (0.3s slideUp)
- Timer ring: `anim-glow` (3s timerGlow)
- Status dot: `anim-pulse-dot` (1.8s pulseDot)

### Responsive Breakpoints
- Desktop: sidebar visible (md:flex), ml-248px main
- Mobile: sidebar hidden, top header + bottom nav
- FAB appears on mobile only

---

## What's Mocked (Design Prototype)
- ALL data is mocked inline in each page component
- No backend, no database, no API calls
- Tasks, habits, calendar events, macro runs = static mock arrays
- Timer display is static (not counting down)

---

## P0 Backlog (Next Phase — Functional Implementation)
- [ ] IndexedDB local persistence for tasks, habits, sessions
- [ ] Working Pomodoro timer (intervals, notifications)
- [ ] Actual habit streak tracking across sessions
- [ ] Drag-and-drop for Kanban cards (@hello-pangea/dnd)
- [ ] Calendar event drag-to-schedule
- [ ] ⌘K command palette with real routing actions
- [ ] OpenClaw Mac Bridge WebSocket connection
- [ ] PWA manifest + service worker for offline install

## P1 Backlog
- [ ] Task creation form/modal (with due date picker)
- [ ] Habit creation flow
- [ ] Exam creation + chapter management
- [ ] Macro record mode
- [ ] Export study stats as PDF/CSV
- [ ] Dark mode variant

## P2 Backlog
- [ ] AI study block suggestion (Gemini/Claude, off by default)
- [ ] Voice quick capture (mobile)
- [ ] Calendar sync preview (iCal format)
- [ ] Collaborative Kanban (local network)
