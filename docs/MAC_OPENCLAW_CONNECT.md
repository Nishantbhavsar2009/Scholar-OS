# Connecting to OpenClaw

OpenClaw is a Mac automation tool that lets Scholar OS interact with Apple apps (Reminders, Calendar, etc.) and run custom AppleScript commands.

---

## What OpenClaw Does

- Creates Apple Reminders and Calendar events
- Runs AppleScript for custom automation
- Provides a gateway API for the Scholar OS bridge

**Important:** OpenClaw runs only on your Mac. The PWA/frontend never executes OS-level commands directly — everything goes through the local bridge server.

---

## Setup

### 1. Install OpenClaw

```bash
# Install via Homebrew (if available)
brew install openclaw

# Or install manually
# See: https://github.com/nichochar/openclaw
```

### 2. Verify Installation

```bash
which openclaw
# Should output: /usr/local/bin/openclaw (or similar)

openclaw --version
# Should output version number
```

### 3. Start the OpenClaw Gateway (Optional)

If OpenClaw has a gateway mode:
```bash
openclaw gateway --port 8765
```

The bridge will auto-detect this at `http://localhost:8765`.

### 4. Configure the Bridge

Edit `backend/bridge/.env`:
```bash
OPENCLAW_TEST_MODE=false        # Disable test mode to allow real commands
# OPENCLAW_GATEWAY_URL=http://localhost:8765  # If using gateway mode
```

### 5. Verify Bridge Detection

```bash
curl http://localhost:3001/health
# → {"status":"ok","openclaw_available":true,"test_mode":false}
```

---

## Safe Sample Commands

### Create a Reminder (preview mode)

```bash
curl -X POST http://localhost:3001/api/v1/create-reminder \
  -H "Content-Type: application/json" \
  -d '{"title":"Study Math Chapter 5","dueDate":"2025-03-15","preview":true}'
```

This returns what **would** happen without actually creating the reminder.

### Run a Macro (preview mode)

```bash
curl -X POST http://localhost:3001/api/v1/run-macro \
  -H "Content-Type: application/json" \
  -d '{"macroId":"deep-work-start","params":{"topic":"Physics Review"},"preview":true}'
```

---

## AppleScript Examples

See [MAC_APPLESCRIPT_EXAMPLES.md](MAC_APPLESCRIPT_EXAMPLES.md) for complete examples.

### Quick Example: Create a Reminder

```applescript
tell application "Reminders"
  tell list "Reminders"
    make new reminder with properties {name:"Study for SAT Math"}
  end tell
end tell
```

Run via bridge (test mode):
```bash
OPENCLAW_TEST_MODE=false node -e "
  import('./openclaw.js').then(m =>
    console.log(m.runAppleScript('tell application \"Reminders\" to tell list \"Reminders\" to make new reminder with properties {name:\"Test\"}', {preview: false}))
  )
"
```

---

## Security Notes

- OpenClaw commands run **only on your Mac** — never remotely
- The bridge enforces **preview mode** by default for all OS-modifying commands
- Always review the preview output before confirming execution
- See [SECURITY.md](SECURITY.md) for full security documentation
