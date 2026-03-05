# Frontend QA Tests — Scholar OS

Step-by-step manual acceptance tests for validating the Scholar OS PWA.

---

## Prerequisites

- Frontend running: `cd frontend && npm run dev` (port 5173)
- Backend bridge running: `cd backend && npm run dev` (port 3001)
- Chrome or Safari browser

---

## Test 1: Dashboard Loads with Mock Data

**Steps:**
1. Open `http://localhost:5173`
2. Wait for page load

**Expected:**
- [  ] SAT 2025 countdown card shows "47 days remaining"
- [  ] Focus timer ring shows "32:14"
- [  ] "Today's Tasks" widget shows 4 mock tasks
- [  ] "Habits Today" shows 4 habits with streaks
- [  ] "This Week" stats show 18.5h, 24, 12, 82%
- [  ] "Deadlines" shows 4 items (Physics 8d, CS 14d, Math 22d, SAT 47d)
- [  ] Quick Capture input is visible at the top

---

## Test 2: Quick Capture Creates a Task

**Steps:**
1. Type "Test task for QA" in the Quick Capture input
2. Press Enter

**Expected:**
- [  ] New task appears at the top of "Today's Tasks"
- [  ] Task shows medium priority dot (blue)
- [  ] Reload page → task still appears (persisted in IndexedDB)

---

## Test 3: Bridge Health Check

**Steps:**
1. Open a terminal
2. Run: `curl http://localhost:3001/health`

**Expected:**
- [  ] Response: `{"status":"ok","version":"0.1.0","openclaw_available":false,"test_mode":true,...}`
- [  ] HTTP status: 200

---

## Test 4: Bridge Create Reminder (Preview Mode)

**Steps:**
1. Run:
```bash
curl -X POST http://localhost:3001/api/v1/create-reminder \
  -H "Content-Type: application/json" \
  -d '{"title":"QA Test Reminder","dueDate":"2025-03-20","preview":true}'
```

**Expected:**
- [  ] Response contains `"status":"preview"`
- [  ] Response contains `"applescript_preview"` with the AppleScript that would run
- [  ] Response contains `"message"` about preview mode
- [  ] No actual Reminder was created in Apple Reminders app

---

## Test 5: Bridge Run Macro (Preview Mode)

**Steps:**
1. Run:
```bash
curl -X POST http://localhost:3001/api/v1/run-macro \
  -H "Content-Type: application/json" \
  -d '{"macroId":"deep-work-start","params":{"topic":"Physics Review"},"preview":true}'
```

**Expected:**
- [  ] Response contains `"mode":"preview"`
- [  ] Response contains `"macroName":"Deep Work Start"`
- [  ] Response `"steps"` array has 3 items (create_task, run_applescript, start_pomodoro)
- [  ] Each step shows `"status":"preview"`
- [  ] No real tasks created, no AppleScript executed

---

## Test 6: Bridge Create Task

**Steps:**
1. Run:
```bash
curl -X POST http://localhost:3001/api/v1/task \
  -H "Content-Type: application/json" \
  -d '{"title":"QA Bridge Task","priority":"high","subject":"Testing"}'
```

**Expected:**
- [  ] Response contains the created task with UUID `id`
- [  ] Response contains `"status":"active"`, `"priority":"high"`
- [  ] HTTP status: 201

---

## Test 7: Command Palette (⌘K)

**Steps:**
1. On the Dashboard page, press ⌘K (or Ctrl+K on non-Mac)

**Expected:**
- [  ] Modal overlay appears with search input
- [  ] "Navigate" group shows 10 items (Dashboard, Tasks, etc.)
- [  ] "Actions" group shows 2 items (New Task, Start Focus)
- [  ] Typing "kan" filters to show only "Kanban Board"
- [  ] Press ESC → modal closes

---

## Test 8: PWA Install (Desktop Chrome)

**Steps:**
1. Open `http://localhost:5173` in Chrome
2. Open DevTools → Application tab

**Expected:**
- [  ] Manifest section shows "Scholar OS" with correct theme color (#44A194)
- [  ] Service Worker section shows registered worker
- [  ] Icons section shows 192px and 512px SVG icons

---

## Test 9: PWA Install on iPhone

**Steps:**
1. Find Mac IP: `ipconfig getifaddr en0`
2. On iPhone Safari, open `http://<mac-ip>:5173`
3. Tap Share → "Add to Home Screen"
4. Tap "Add"
5. Launch from home screen

**Expected:**
- [  ] App opens in full-screen (no Safari chrome)
- [  ] Dashboard renders correctly
- [  ] Quick Capture input works

---

## Test 10: Offline Behavior

**Steps:**
1. Install PWA (Test 8 or 9)
2. Stop the Vite dev server (Ctrl+C)
3. Open the installed PWA

**Expected:**
- [  ] App shell loads (cached by service worker)
- [  ] Previously created tasks still appear (from IndexedDB)
- [  ] Bridge-dependent features show offline state
- [  ] Note: This test is most meaningful after a production build (`npm run build`) and serving from the `dist/` folder

---

## Test Summary

| # | Test | Priority | Status |
|---|---|---|---|
| 1 | Dashboard loads | Critical | [  ] |
| 2 | Quick Capture | Critical | [  ] |
| 3 | Bridge health | Critical | [  ] |
| 4 | Create reminder (preview) | High | [  ] |
| 5 | Run macro (preview) | High | [  ] |
| 6 | Bridge create task | High | [  ] |
| 7 | Command palette ⌘K | Medium | [  ] |
| 8 | PWA install desktop | Medium | [  ] |
| 9 | PWA install iPhone | Medium | [  ] |
| 10 | Offline behavior | Low | [  ] |
