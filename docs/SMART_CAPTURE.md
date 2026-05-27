# Smart Capture — Voice + NLU Task Input

## Overview
Smart Capture is a unified system for creating tasks from natural language input — typed or spoken. One shared parser powers all entry points.

## Entry Points
| Where | How | Voice? |
|---|---|---|
| Dashboard Quick Capture | Type + Enter | ✓ mic button |
| Dashboard "Full Form" button | Opens NewTaskModal | ✓ mic in modal |
| Tasks page "New Task" button | Opens NewTaskModal | ✓ mic in modal |

## Supported Syntax

**Subjects:** Physics, Chemistry, Math, Biology, English, Hindi, History, Geography, Economics, CS, Coding, SAT Prep, Psychology, Sociology, Political Science

**Chapters:** `ch-1`, `chapter 2`, `ch 2-3`

**Dates:** `today`, `tomorrow`, `tonight`, `this friday`, `next monday`, or plain weekday names

**Times:** `6pm`, `18:00`, `8 to 10pm`, `8-10pm`

**Priority:** `urgent`, `important`, `high priority`, `low priority`, `whenever`, `someday`

**Tags:** `#chapter3`, `@physics`

**Multi-task:** Separate with `,` `;` `and` `then` or newlines

### Examples
```
learn english ch-1 on tuesday
math numericals tomorrow 6pm
physics ch 2-3 friday 8 to 10pm
coding practice tonight
chemistry revision urgent
add tasks physics tomorrow, chemistry friday, coding saturday 9am
```

## Architecture

```
smartParser.js        — parseSmartTaskInput(text) → { tasks: [...] }
voiceHelper.js        — createVoiceSession({ onInterim, onFinal, onError })
SmartCapturePreview   — shared editable preview list component
NewTaskModal          — full modal with parser, voice, multi-task
QuickCaptureVoice     — inline mic + preview for Dashboard
```

## QA Checklist
1. [ ] Typed single task in Dashboard Quick Capture
2. [ ] Typed multi-task in Dashboard Quick Capture (comma-separated)
3. [ ] Voice single task via Dashboard mic
4. [ ] Voice multi-task via Dashboard mic
5. [ ] "Full Form" button opens NewTaskModal
6. [ ] NewTaskModal "Parse" auto-fills fields
7. [ ] NewTaskModal voice input works
8. [ ] Tasks page "New Task" opens modal
9. [ ] Time range `8 to 10pm` parsed correctly
10. [ ] Bridge offline → scheduling queued locally

## Known Limitations
- Web Speech API requires Chrome/Brave/Safari. Firefox is not supported.
- Speech recognition may require mic permission grant on first use.
- Ambiguous dates (e.g. "next week") default to medium confidence.
- Subject detection requires exact match against the known list.
