# Frontend Basic Tests — Manual QA Checklist

## Prerequisites
1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd frontend && npm run dev`
3. Open http://localhost:5173

---

## 1. Dashboard
- [ ] Page loads with SAT countdown, focus widget, stats, tasks, habits, deadlines
- [ ] **Subject Tracker widget** shows progress bars (empty until focus sessions exist)
- [ ] **Weekly Review teaser** shows "0h, 0 sessions" and links to `/weekly-review`
- [ ] Quick Capture: type task → Enter → appears in task list

## 2. Command Palette (⌘K)
- [ ] Press ⌘K → palette opens
- [ ] Type "task" → "Create New Task" action appears
- [ ] Click "Create New Task" → inline form appears → type title → Create → toast confirms
- [ ] Type "weekly" → "Weekly Review" nav + "Run Weekly Reset" action appear
- [ ] Type "focus" → "Start Focus Session" action navigates to `/pomodoro`
- [ ] Press ESC → palette closes

## 3. Weekly Review Page
- [ ] Navigate to `/weekly-review`
- [ ] Stats row shows totals (0 if no sessions)
- [ ] Bar chart renders (empty state message if no data)
- [ ] Subject breakdown with progress bars
- [ ] Suggestions section shows at least 1 tip
- [ ] "Plan Next Week" button navigates to `/macros`

## 4. Study History Page
- [ ] Navigate to `/study-history`
- [ ] Date range filters (7d/30d/90d/All) work
- [ ] Subject filter pills shown
- [ ] Sessions grouped by date

## 5. Focus Timer + Session Logging
- [ ] Go to `/pomodoro` → start a session → stop → session saved to IndexedDB
- [ ] Return to Dashboard → Subject Tracker shows updated minutes
- [ ] Go to Study History → session appears in list

## 6. Sidebar Navigation
- [ ] "Review" group visible with "Weekly Review" and "Study History"
- [ ] Both links navigate correctly

## 7. Bridge Endpoints (curl tests)
```bash
curl http://localhost:3001/health
curl -s -X POST http://localhost:3001/api/v1/sessions \
  -H "Content-Type: application/json" \
  -d '{"subject":"Math","durationMinutes":45}'
curl http://localhost:3001/api/v1/subjects/weekly-summary
curl http://localhost:3001/api/v1/tasks/overdue
curl -s -X POST http://localhost:3001/api/v1/schedule \
  -H "Content-Type: application/json" \
  -d '{"title":"Study Math","startISO":"2026-03-07T18:00:00","endISO":"2026-03-07T19:30:00"}'
```
