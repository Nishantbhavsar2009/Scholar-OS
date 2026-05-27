# Macro Schema Specification

Macros are reusable automation templates that combine multiple steps (task creation, calendar events, AppleScript, OpenClaw skills, Pomodoro sessions) into a single executable workflow.

---

## JSON Structure

```json
{
  "id": "string (kebab-case, unique)",
  "name": "string (human-readable)",
  "description": "string (what this macro does)",
  "params": {
    "paramName": {
      "type": "string | number | date | boolean",
      "default": "any (fallback value)",
      "description": "string (shown to user)"
    }
  },
  "steps": [
    {
      "type": "string (step type)",
      "data": { "key": "value or {{paramName}}" }
    }
  ],
  "undoHints": ["string (human-readable undo instructions)"]
}
```

---

## Required Fields

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | ✅ | Unique identifier (kebab-case) |
| `name` | string | ✅ | Display name |
| `description` | string | ✅ | What the macro does |
| `params` | object | ❌ | User-configurable parameters with defaults |
| `steps` | array | ✅ | Ordered list of steps to execute |
| `undoHints` | string[] | ❌ | Human-readable undo instructions |

---

## Permitted Step Types

### `create_task`
Creates a task in the local SQLite database.

```json
{
  "type": "create_task",
  "data": {
    "title": "string (required)",
    "priority": "'low' | 'medium' | 'high' (default: 'medium')",
    "dueDate": "ISO date string | null",
    "subject": "string (default: 'General')",
    "tags": "string[]"
  }
}
```

**Undo:** Delete the created task by ID.

### `create_calendar_event`
Creates an Apple Calendar event via AppleScript.

```json
{
  "type": "create_calendar_event",
  "data": {
    "title": "string (required)",
    "startDate": "date string (required)",
    "endDate": "date string (required)",
    "calendar": "string (default: 'Calendar')"
  }
}
```

**Undo:** Delete the calendar event (manual — AppleScript deletion required).

### `run_applescript`
Runs an arbitrary AppleScript command.

```json
{
  "type": "run_applescript",
  "data": {
    "script": "string (AppleScript source code)"
  }
}
```

**Undo:** Depends on the script. Often not auto-undoable.

> ⚠️ **Safety:** Always runs in preview mode first. User must confirm before execution.

### `openclaw.runSkill`
Runs an OpenClaw skill with parameters.

```json
{
  "type": "openclaw.runSkill",
  "data": {
    "skillName": "string (required)",
    "params": { "key": "value" }
  }
}
```

**Undo:** Depends on the skill.

### `start_pomodoro`
Starts a Pomodoro timer session.

```json
{
  "type": "start_pomodoro",
  "data": {
    "duration": "number (minutes, default: 25)",
    "subject": "string (default: 'Study')"
  }
}
```

**Undo:** Not possible (time-based).

---

## Parameter Resolution

Step data values can reference macro parameters using `{{paramName}}` syntax:

```json
{
  "type": "create_task",
  "data": {
    "title": "Review {{examName}} — Chapter summaries",
    "subject": "{{examName}}"
  }
}
```

**Resolution order:**
1. User-provided `params` override
2. Template `params[key].default`
3. Raw string (if no match)

---

## Date Handling

- Dates should be ISO 8601 strings: `"2025-03-15"` or `"2025-03-15T14:00:00"`
- Relative dates are NOT supported in v1 (TODO: add `today+3d` syntax)
- AppleScript dates are formatted as `"March 15, 2025"` by the bridge

---

## Error Handling

| Scenario | Behavior |
|---|---|
| Unknown step type | Step skipped, logged as `"skipped"` |
| Missing required data | Step fails, error logged |
| AppleScript execution error | Error returned, other steps continue |
| OpenClaw not available | Step fails with `"openclaw not found"` |

**Steps execute sequentially.** A failing step does NOT halt subsequent steps (fail-forward design). All results are collected and returned.

---

## Execution Logging

Every macro run is logged in two places:

1. **SQLite `macro_runs` table:** Full run metadata, step results, undo hints
2. **File `backend/bridge/logs/macro_runs.log`:** Append-only text log with timestamps

Log entries include:
- `runId` (UUID)
- `macroId` (template ID)
- `mode` (preview or execute)
- `timestamp`
- Step count and results

---

## Example: Complete Macro

```json
{
  "id": "exam-prep-booster",
  "name": "Exam Prep Booster",
  "description": "Sets up study tasks and a focus session for exam preparation.",
  "params": {
    "examName": { "type": "string", "default": "SAT Math", "description": "Name of the exam" },
    "studyDuration": { "type": "number", "default": 45, "description": "Focus session duration" }
  },
  "steps": [
    {
      "type": "create_task",
      "data": { "title": "Review {{examName}}", "priority": "high", "tags": ["exam-prep"] }
    },
    {
      "type": "start_pomodoro",
      "data": { "duration": "{{studyDuration}}", "subject": "{{examName}}" }
    }
  ],
  "undoHints": ["Delete tasks with 'exam-prep' tag"]
}
```
