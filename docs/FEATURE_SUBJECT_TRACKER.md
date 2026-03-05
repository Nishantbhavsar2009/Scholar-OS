# Subject Tracker

## Overview
Tracks study time per subject on the Dashboard and Weekly Review page using focus session data.

## Data Source
- Dexie `focusSessions` table (frontend)
- Bridge `sessions` table (backend API)

## Dashboard Widget
Shows top 5 subjects with progress bars, colored by subject catalog.

## Weekly Summary API
`GET /api/v1/subjects/weekly-summary` returns:
```json
{
  "totalMinutes": 285,
  "totalSessions": 8,
  "avgSessionLength": 36,
  "subjects": [
    { "subject": "Math", "total_minutes": 120, "session_count": 3 }
  ]
}
```

## Acceptance Criteria
- [ ] Dashboard widget shows subject bars from `focusSessions`
- [ ] Progress bars are color-coded per subject catalog
- [ ] API returns correct weekly aggregation
