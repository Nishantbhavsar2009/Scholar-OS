# Study Session History

## Overview
Reverse-chronological log of all focus sessions with subject and date range filters.

## Page: `/study-history`
- Date range filters: 7d, 30d, 90d, All
- Subject filter pills (auto-populated from unique subjects)
- Sessions grouped by date with per-day totals
- Per-session card shows subject, time, duration, quality

## Data
Reads from Dexie `focusSessions` table. Each session has:
`id, subject, duration, quality, startedAt`

## Acceptance Criteria
- [ ] Sessions listed in reverse chronological order
- [ ] Date range filter reduces list correctly
- [ ] Subject filter shows only matching sessions
- [ ] Empty state shown when no sessions exist
