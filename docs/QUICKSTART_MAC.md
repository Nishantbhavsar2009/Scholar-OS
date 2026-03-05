# Quickstart — Mac Development

Step-by-step guide to run Scholar OS locally on your Mac.

---

## Prerequisites

| Requirement | Version | Check |
|---|---|---|
| Node.js | 18+ | `node -v` |
| npm | 9+ | `npm -v` |
| macOS | 13+ | `sw_vers` |
| OpenClaw (optional) | latest | `which openclaw` |

---

## 1. Clone the Repository

```bash
git clone <repo-url>
cd scholar-os
```

## 2. Start the Backend Bridge

```bash
cd backend
cp bridge/.env.example bridge/.env   # Copy env template
npm install
npm run dev
```

You should see:
```
🎓 Scholar OS Bridge running on http://localhost:3001
   Test mode: ON
```

Verify it works:
```bash
curl http://localhost:3001/health
# → {"status":"ok","openclaw_available":false,"test_mode":true}
```

## 3. Start the Frontend

Open a **new terminal** tab:

```bash
cd frontend
cp .env.example .env                 # Copy env template
npm install
npm run dev
```

You should see:
```
VITE v6.x.x  ready in Xms
  ➜  Local:   http://localhost:5173/
```

## 4. Open in Browser

```bash
open http://localhost:5173
```

You should see the Scholar OS Dashboard with:
- SAT 2025 countdown (47 days)
- Focus timer ring
- Today's tasks (from IndexedDB)
- Quick capture input

---

## Access from iPhone

1. Make sure your Mac and iPhone are on the **same Wi-Fi network**
2. Find your Mac's local IP:
   ```bash
   ipconfig getifaddr en0
   # Example output: 192.168.1.42
   ```
3. On your iPhone, open Safari and navigate to:
   ```
   http://192.168.1.42:5173
   ```
4. To install as a PWA, see [PWA_INSTALL_IPHONE.md](PWA_INSTALL_IPHONE.md)

### Using Cloudflare Tunnel (remote access)

For access outside your local network:

```bash
# Install cloudflared
brew install cloudflared

# Create a quick tunnel (no account needed)
cloudflared tunnel --url http://localhost:5173
```

This gives you a `https://xxx.trycloudflare.com` URL that works on any device.

> ⚠️ **Security**: The quick tunnel is publicly accessible. For production use, set up Cloudflare Zero Trust authentication. See [docs/SECURITY.md](SECURITY.md).

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `npm install` fails | Delete `node_modules/` and `package-lock.json`, try again |
| Port 3001 in use | Change `PORT` in `backend/bridge/.env` |
| Port 5173 in use | Vite auto-picks next available port |
| OpenClaw not found | Install OpenClaw or leave `OPENCLAW_TEST_MODE=true` |
| CORS errors | Make sure the bridge is running on port 3001 |
| iPhone can't connect | Check same Wi-Fi + Mac firewall allows 5173 |
