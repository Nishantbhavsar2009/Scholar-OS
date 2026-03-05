# Design-to-Component Mapping

> **Source note:** No image design files (.fig, .sketch, .svg, .png) were found in the project. All design direction comes from `PRD.md` and `design_guidelines.json` — both archived in `frontend/design/source/`. This mapping is derived from those authoritative specs.

---

## Design Source Files

| File | Location | Purpose | Maps To |
|---|---|---|---|
| `PRD.md` | `frontend/design/source/` | Product requirements, all 13 screens | All screens & components |
| `design_guidelines.json` | `frontend/design/source/` + `docs/design-system/` | Full design system (colors, type, spacing, motion) | Design tokens, CSS |
| `components.json` | `frontend/design/source/` | ShadCN UI component config | Component architecture |
| `iteration_1.json` | `frontend/design/source/` | Testing results for 13-screen prototype | QA reference |
| `index.html` | `frontend/design/source/` | Original CRA HTML template | `frontend/index.html` |
| `tailwind.config.js` | `frontend/design/source/` | Original Tailwind design tokens | `frontend/tailwind.config.js` |
| `package.json.original` | `frontend/design/source/` | Original dependencies reference | `frontend/package.json` |

### Assets Required (Not Yet Available)

| Asset | Recommended Size | Status |
|---|---|---|
| PWA Icon (192px) | 192×192 SVG/PNG | ✅ SVG placeholder created |
| PWA Icon (512px) | 512×512 SVG/PNG | ✅ SVG placeholder created |
| User avatar | 40×40, 80×80 | ❌ Use Unsplash URL from design_guidelines |
| Subject icons (Math, CS, Physics) | 24×24 SVG | ❌ Use Lucide icons |
| Empty state illustrations | 240×180 SVG | ❌ TODO: Generate or export |

---

## Screen → Component Mapping

### 1. Dashboard (`/`)
**File:** `frontend/src/pages/Dashboard.jsx` (✅ created)

| Component | File | Purpose |
|---|---|---|
| `Dashboard` | `pages/Dashboard.jsx` | Bento grid layout orchestrator |
| `TaskCard` | `components/TaskCard.jsx` | Individual task row |
| `Timer` | `components/Timer.jsx` | SVG ring focus timer |

**Widgets (inline in Dashboard for now):**
- SAT Countdown hero card
- Today's Focus (Timer variant)
- Today's Tasks (list of TaskCard)
- Habits Today (checkbox list with streaks)
- This Week Stats (grid of numbers)
- Upcoming Deadlines (labeled countdown list)
- Quick Macros (button group — TODO)

---

### 2. Tasks (`/tasks`)
**File:** `frontend/src/pages/Tasks.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `TaskList` | `tasks`, `filter`, `onToggle` | loading, empty, filtered |
| `TaskCard` | (see below) | normal, selected, overdue |
| `TaskFilterTabs` | `active`, `onChange` | `all`, `active`, `done` |
| `TaskSearch` | `query`, `onChange` | focused, typing |
| `SubtaskRow` | `title`, `done`, `onToggle` | normal, done |

---

### 3. Kanban Board (`/kanban`)
**File:** `frontend/src/pages/Kanban.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `KanbanBoard` | `columns`, `onDragEnd` | loading, empty |
| `KanbanColumn` | `title`, `cards`, `count` | normal, dragOver |
| `KanbanCard` | `task`, `onDrag` | normal, dragging |
| `BoardSelector` | `boards`, `active`, `onChange` | — |

---

### 4. Calendar (`/calendar`)
**File:** `frontend/src/pages/Calendar.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `CalendarView` | `events`, `view`, `date` | month, week, day |
| `CalendarHeader` | `date`, `view`, `onNavigate`, `onViewChange` | — |
| `EventBlock` | `event`, `color` | normal, hover |
| `DayCell` | `date`, `events`, `isToday` | normal, today, selected |

---

### 5. Timeline / Gantt (`/timeline`)
**File:** `frontend/src/pages/Timeline.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `GanttChart` | `subjects`, `dateRange` | — |
| `GanttRow` | `subject`, `bars` | — |
| `GanttBar` | `start`, `end`, `status` | done, active, planned |
| `DateHeader` | `weeks` | — |

---

### 6. Eisenhower Matrix (`/eisenhower`)
**File:** `frontend/src/pages/Eisenhower.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `MatrixGrid` | `quadrants`, `onDrop` | — |
| `MatrixQuadrant` | `title`, `tasks`, `color` | normal, dragOver |
| `TaskChip` | `task`, `onDrag` | normal, dragging |
| `UnassignedPool` | `tasks` | — |

---

### 7. Focus / Pomodoro (`/pomodoro`)
**File:** `frontend/src/pages/Pomodoro.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `Timer` | (see component spec) | idle, running, paused, break |
| `SessionLog` | `sessions` | — |
| `SubjectSelector` | `subjects`, `selected`, `onChange` | — |

---

### 8. Habits Tracker (`/habits`)
**File:** `frontend/src/pages/Habits.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `HabitGrid` | `habits`, `days`, `entries` | grid, list |
| `HabitRow` | `habit`, `dayEntries` | — |
| `HabitCell` | `completed`, `onToggle` | done, undone |
| `HabitCard` | `habit`, `streak` | — |

---

### 9. Exam Planner (`/exams`)
**File:** `frontend/src/pages/Exams.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `ExamCountdownCard` | `exam`, `daysLeft`, `progress` | — |
| `ChapterChecklist` | `chapters`, `onToggle` | — |
| `StudyBlockSuggestions` | `blocks` | — |

---

### 10. Macro Studio (`/macros`)
**File:** `frontend/src/pages/MacroStudio.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `MacroTemplateList` | `templates`, `selected`, `onSelect` | — |
| `MacroStepEditor` | `steps`, `params`, `onChange` | — |
| `MacroPreviewPanel` | `preview`, `onConfirm`, `onUndo` | preview, success, undone |
| `MacroRunLog` | `runs` | — |

---

### 11. Analytics / Stats (`/stats`)
**File:** `frontend/src/pages/Stats.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `StatsTopRow` | `hours`, `sessions`, `completion`, `streak` | — |
| `DailyStudyChart` | `data` | — (Recharts BarChart) |
| `SubjectBars` | `subjects` | — (horizontal bars) |
| `ActivityHeatmap` | `data`, `weeks` | — (84 cells) |
| `RecentSessions` | `sessions` | — |

---

### 12. Settings (`/settings`)
**File:** `frontend/src/pages/Settings.jsx` (TODO)

| Component | Props | States |
|---|---|---|
| `PrivacyBanner` | — | — |
| `OpenClawPanel` | `status`, `port`, `latency` | connected, offline |
| `BridgeTokenField` | `token`, `onReveal` | hidden, visible |
| `SettingsForm` | `preferences`, `onSave` | — |

---

### 13. Command Palette (Overlay, ⌘K)
**File:** `frontend/src/components/CommandPalette.jsx` (✅ created)

| Component | Props | States |
|---|---|---|
| `CommandPalette` | — (self-managed state) | open, closed |

---

## Core Component Specs

### TaskCard
```
File: frontend/src/components/TaskCard.jsx ✅
Props:
  - id: string
  - title: string
  - due: ISODate | null
  - priority: 'low' | 'medium' | 'high'
  - tags: string[]
  - onToggleComplete(taskId: string): void
States: normal, selected, dragging, overdue
Accessibility: role="listitem", aria-label, keyboard activatable
```

### Timer
```
File: frontend/src/components/Timer.jsx ✅
Props:
  - minutes: number
  - seconds: number
  - progress: 0..1
  - isRunning: boolean
  - subject: string
  - currentSession: 1..4
  - onPlay, onPause, onSkip, onStop: () => void
States: idle, running, paused, break, completed
Accessibility: aria-labels on all controls
```

### CommandPalette
```
File: frontend/src/components/CommandPalette.jsx ✅
Props: none (self-managed)
Trigger: ⌘K / Ctrl+K, search button on mobile
Groups: Navigate (10 items), Actions (2 items)
Accessibility: role="dialog", focus trap, ESC to close
```

---

## Recommended CSS Tokens

All design tokens are defined in:
- `frontend/tailwind.config.js` — Tailwind theme extension
- `frontend/src/design/tokens.js` — JS object for programmatic use
- `frontend/src/styles/index.css` — CSS custom properties

| Token | Value | Usage |
|---|---|---|
| `cream` | `#F4F0E4` | Main background |
| `cream-light` | `#F9F7F2` | Card surfaces |
| `teal` | `#44A194` | Primary accent, CTAs |
| `steel` | `#537D96` | Secondary accent, headers |
| `coral` | `#EC8F8D` | Alerts, high priority |
| `ink` | `#132A2F` | Primary text (never #000) |
| `muted` | `#64748B` | Secondary text |

---

## Uncertainty Notes

1. **No image assets found** — The original prototype was built on Emergent.sh. SVG/PNG exports of screens are not available. Recommend using the existing Tailwind + Lucide icon approach.
2. **Avatar image** — The design references an Unsplash URL. Recommend downloading and storing locally in `frontend/assets/images/` for offline support.
3. **Chart library** — PRD specifies Recharts. The original prototype used it successfully.
4. **Drag-and-drop** — PRD suggests `@hello-pangea/dnd`. Not included in initial scaffold — add when implementing Kanban/Eisenhower.
