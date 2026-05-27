# Command Palette

## Overview
Keyboard-first command interface accessible via ⌘K (Mac) or Ctrl+K (other).

## Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| ⌘K / Ctrl+K | Toggle palette |
| ESC | Close palette |
| ↑ / ↓ | Navigate items |
| Enter | Select item |

## Actions
| Action | What it does |
|--------|-------------|
| Create New Task | Opens inline form, creates task in IndexedDB |
| Start Focus Session | Navigates to `/pomodoro` |
| Run Weekly Reset | Navigates to `/macros` with toast hint |
| Open Weekly Review | Navigates to `/weekly-review` |

## Features
- **Search tasks**: Type 2+ chars to search task titles and tags via Dexie
- **Navigate**: Quick jump to any page in the app
- **Inline create**: Create tasks without leaving the palette

## Accessibility
- `role="dialog"` with `aria-label`
- Focus trap in palette
- All items keyboard-reachable
