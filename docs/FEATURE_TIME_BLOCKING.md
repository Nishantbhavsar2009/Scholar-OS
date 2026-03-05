# Time Blocking

## Overview
Drag a task to a calendar slot to schedule a study block. The bridge creates time-bounded events.

## Flow
1. On the Calendar page, tasks appear in a side panel
2. Drag a task to a time slot → confirmation modal opens
3. Modal shows start/end time → user confirms
4. Frontend calls `POST /api/v1/schedule` (preview) → shows actions
5. User clicks "Confirm" → calls `POST /api/v1/execute-schedule`
6. Event created in bridge SQLite, task due date updated

## API
- `POST /api/v1/schedule` — preview: `{ taskId, startISO, endISO }`
- `POST /api/v1/execute-schedule` — execute: returns `runId`, `undoHints`

## Acceptance Criteria
- [ ] Dragging task to calendar slot opens modal with times
- [ ] Preview returns actions without side effects
- [ ] Execute creates event in `scheduled_events` table
- [ ] Undo hints returned for rollback

## Status
🟡 Backend complete, frontend drag UX planned for Sprint 2
