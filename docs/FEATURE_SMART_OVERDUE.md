# Smart Overdue Handling

## Overview
Detects overdue tasks, suggests reschedule windows, and optionally syncs with Apple Reminders.

## Flow
1. `GET /api/v1/tasks/overdue` — returns overdue tasks
2. User clicks "Resolve Overdue" → macro runs in preview mode
3. Preview shows suggestions: tomorrow evening, weekend block, split across days
4. User confirms → bridge executes: updates due dates, creates calendar events
5. If Apple Reminders sync enabled → creates reminders via AppleScript

## Macro Template
`smart-overdue-handler` in `macro_templates.json`

## Safety Rules
- Default mode is **preview-only** — no changes without confirmation
- All rescheduled dates stored as undo hints
- Apple Reminders sync only when `OPENCLAW_TEST_MODE=false`

## API Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/tasks/overdue` | GET | List overdue tasks |
| `/api/v1/run-macro` | POST | Run smart-overdue-handler (preview/execute) |
| `/api/v1/macro/:id/undo` | POST | Undo reschedule |

## Acceptance Criteria
- [ ] API returns tasks with `due_date < now` and `status = 'active'`
- [ ] Macro preview shows suggested reschedule options
- [ ] Execute updates task due dates in SQLite
- [ ] Undo reverts due dates to originals
