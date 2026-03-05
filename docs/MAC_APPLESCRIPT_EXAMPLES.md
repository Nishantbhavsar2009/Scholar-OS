# AppleScript Examples for Scholar OS

These examples show how the Mac bridge interacts with macOS apps. All scripts run through the bridge's `openclaw.js` module with preview mode enabled by default.

> ⚠️ **Safety:** Always use preview mode first. The bridge enforces this by default.

---

## Apple Reminders

### Create a Simple Reminder
```applescript
tell application "Reminders"
  tell list "Reminders"
    make new reminder with properties {name:"Study SAT Math Chapter 5"}
  end tell
end tell
```

### Create a Reminder with Due Date
```applescript
tell application "Reminders"
  tell list "Study"
    make new reminder with properties {name:"Physics Lab Report", remind me date:date "March 15, 2025 9:00 AM"}
  end tell
end tell
```

### Delete a Reminder
```applescript
tell application "Reminders"
  tell list "Reminders"
    delete (reminders whose name is "Study SAT Math Chapter 5")
  end tell
end tell
```

---

## Apple Calendar

### Create a Calendar Event
```applescript
tell application "Calendar"
  tell calendar "Study"
    make new event with properties {summary:"Deep Work — Physics", start date:date "March 10, 2025 2:00 PM", end date:date "March 10, 2025 4:00 PM"}
  end tell
end tell
```

### Create an All-Day Event
```applescript
tell application "Calendar"
  tell calendar "Exams"
    make new event with properties {summary:"SAT Exam Day", start date:date "April 20, 2025", allday event:true}
  end tell
end tell
```

---

## System Notifications

### Display a Notification
```applescript
display notification "Time to start studying!" with title "Scholar OS" subtitle "Focus Session" sound name "Glass"
```

---

## Do Not Disturb

### Enable Focus Mode (macOS Sonoma+)
```applescript
-- Note: Requires System Events accessibility permissions
tell application "System Events"
  -- Toggle Do Not Disturb via Control Center
  -- This is approximate; macOS DND API is limited via AppleScript
end tell
```

---

## Usage via Bridge API

All scripts above can be executed through the bridge:

```bash
# Preview mode (safe — nothing happens)
curl -X POST http://localhost:3001/api/v1/create-reminder \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Reminder","preview":true}'

# Execute mode (creates real reminder)
curl -X POST http://localhost:3001/api/v1/create-reminder \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Reminder","preview":false}'
```

> 📖 For macro templates that combine multiple AppleScript actions, see `memory/macro_templates.json`.
