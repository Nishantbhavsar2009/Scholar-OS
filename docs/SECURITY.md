# Security & Privacy — Scholar OS

## Core Principle: Local-First

Scholar OS is designed to run **entirely on your local machine**. No data is uploaded to any server by default. There are no accounts, no cloud sync, no analytics, and no telemetry.

---

## Data Storage

| Data Type | Storage | Location |
|---|---|---|
| Tasks, habits, sessions | IndexedDB (browser) | Browser profile |
| Tasks (bridge copy) | SQLite | `backend/bridge/scholar_os.sqlite` |
| User preferences | JSON file | `memory/preferences.json` |
| User profile | Markdown file | `memory/user_profile.md` |
| Macro templates | JSON file | `memory/macro_templates.json` |
| Macro execution logs | SQLite + log file | `backend/bridge/logs/macro_runs.log` |

### Clearing Personal Data

```bash
# Delete all memory (preferences, profile, macros)
rm -rf memory/

# Delete bridge database
rm backend/bridge/scholar_os.sqlite

# Delete macro logs
rm -rf backend/bridge/logs/

# Clear browser IndexedDB
# Open DevTools → Application → Storage → Clear site data
```

---

## Bridge Security

The Mac bridge (`backend/bridge/index.js`) runs on `localhost:3001`. It is **not exposed to the internet** by default.

### Rules

1. **Preview mode is the default.** All OS-modifying commands (AppleScript, OpenClaw) run in preview mode. Users must explicitly opt-in to execution.
2. **Test mode environment variable.** Set `OPENCLAW_TEST_MODE=true` (default in `.env.example`) to prevent any real OS commands from running.
3. **No secrets in code.** The `.env.example` file contains variable names but no secrets. Users create their own `.env`.
4. **Execution logging.** Every macro run is logged to SQLite and to `backend/bridge/logs/macro_runs.log` with timestamps and reversible metadata.
5. **Undo support.** Macro runs store undo hints. The `POST /api/v1/macro/:id/undo` endpoint rolls back what's possible and returns manual instructions for the rest.

### OpenClaw & AppleScript Safety

- OpenClaw and AppleScript commands run **only on the local Mac**.
- The PWA/frontend **never** executes OS-level commands directly.
- All OS interactions go through the bridge's `openclaw.js` module.
- Macros that modify the OS are previewed before execution.
- The bridge checks `OPENCLAW_TEST_MODE` before any real execution.

---

## Remote Access Security

If you use Cloudflare Tunnel or ngrok to access Scholar OS from outside your network:

### Recommendations

1. **Use Cloudflare Tunnel with authentication** (Cloudflare Zero Trust) rather than the quick `trycloudflare.com` URL.
2. **Set a bridge token.** Configure `BRIDGE_TOKEN` in `backend/bridge/.env` and validate it in bridge middleware.
3. **Never expose the bridge directly.** Only tunnel the frontend port (5173). The bridge (3001) should only be accessible from localhost.
4. **Use HTTPS.** Cloudflare Tunnel provides HTTPS by default. ngrok also provides HTTPS.

### Bridge Token Authentication (TODO)

Add this middleware to `backend/bridge/index.js`:

```javascript
// TODO: Implement bridge token auth
app.use('/api', (req, res, next) => {
  const token = req.headers['x-bridge-token'];
  if (process.env.BRIDGE_TOKEN && token !== process.env.BRIDGE_TOKEN) {
    return res.status(401).json({ error: 'Invalid bridge token' });
  }
  next();
});
```

---

## Token Revocation

If you suspect your bridge token has been compromised:

1. Stop the bridge server
2. Change `BRIDGE_TOKEN` in `backend/bridge/.env`
3. Restart the bridge
4. Update the token in the frontend (if configured)

---

## What Scholar OS Does NOT Do

- ❌ Upload data to any cloud service
- ❌ Track user behavior or analytics
- ❌ Store passwords or cloud API keys (by default)
- ❌ Access network resources beyond localhost
- ❌ Execute OS commands without preview and confirmation
- ❌ Send data to AI services (AI features are scaffolded for later but disabled)
