# Weekly Reset

## Overview
A macro template that resets weekly habits, clears temporary tasks, and creates a fresh weekly plan.

## Template Parameters
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `week_start` | date | next Monday | Start of new week |
| `reset_habits` | bool | true | Reset habit streaks |
| `subjects_to_focus` | array | Math, Physics, SAT | Priority subjects |

## Steps
1. Create "Weekly Plan" task group
2. Create focus block tasks for top subjects
3. Send macOS notification

## Usage
- Go to Macros → Select "Weekly Reset" → Configure params → Preview → Execute
- Or via Command Palette: ⌘K → "Run Weekly Reset"

## Acceptance Criteria
- [ ] Template appears in Macro Studio
- [ ] Preview shows tasks that will be created
- [ ] Execute creates tasks with `weekly-plan` tag
- [ ] Undo deletes created tasks
