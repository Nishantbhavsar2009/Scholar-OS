# Weekly Review

## Overview
Summary page showing past 7 days of study performance with suggestions.

## Page: `/weekly-review`

### Stats Row
- Total study time (hours + minutes)
- Total sessions count
- Average focus length
- Active subjects count

### Charts
- Horizontal bar chart: hours per subject (Recharts)
- Subject breakdown with progress bars

### Suggestions
Heuristic-based (no AI required):
- If avg session < 20m → suggest longer blocks
- If one subject < 50% of top → suggest rebalancing
- If sessions < 5 → suggest more consistency
- If total < 5h → suggest increasing study time

### Actions
- "Plan Next Week" → navigates to Macro Studio
- "View All" sessions → navigates to Study History

## Acceptance Criteria
- [ ] Page loads with correct totals from `focusSessions`
- [ ] Bar chart renders per-subject data
- [ ] At least 1 suggestion always shown
- [ ] "Plan Next Week" links to macros page
