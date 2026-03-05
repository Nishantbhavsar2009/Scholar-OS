# Installing Scholar OS as a PWA on iPhone

Scholar OS is a Progressive Web App — you can install it on your iPhone's home screen for a native-like experience.

---

## Prerequisites

- Scholar OS running on your Mac (see [QUICKSTART_MAC.md](QUICKSTART_MAC.md))
- iPhone and Mac on the **same Wi-Fi network**
- Safari on iPhone (required for PWA install — Chrome on iOS doesn't support "Add to Home Screen" properly)

---

## Steps

### 1. Find Your Mac's IP Address

On your Mac, run:
```bash
ipconfig getifaddr en0
```
Note the IP (e.g., `192.168.1.42`).

### 2. Open Scholar OS in Safari on iPhone

Navigate to:
```
http://<your-mac-ip>:5173
```

Example: `http://192.168.1.42:5173`

### 3. Install the PWA

1. Tap the **Share** button (square with arrow) at the bottom of Safari
2. Scroll down and tap **"Add to Home Screen"**
3. You'll see the Scholar OS icon and name
4. Tap **"Add"** in the top right

### 4. Launch from Home Screen

- Find the **Scholar OS** icon on your home screen
- Tap to launch — it opens in full-screen mode without Safari's browser chrome
- The app caches its shell for offline access

---

## Offline Behavior

When you open Scholar OS without a network connection:
- The **app shell** (navigation, layout, styles) loads from cache
- **Locally stored data** (IndexedDB tasks, habits) is fully available
- **Bridge features** (Apple Reminders, macros) show an "offline" indicator
- New tasks can still be created locally and will sync when back online

---

## Remote Access (Outside Your Home Network)

If you want to access Scholar OS from anywhere (not just your local Wi-Fi):

### Option A: Cloudflare Tunnel (recommended, free)
```bash
# On your Mac
brew install cloudflared
cloudflared tunnel --url http://localhost:5173
```
Use the generated `https://xxx.trycloudflare.com` URL on your iPhone.

### Option B: ngrok
```bash
brew install ngrok
ngrok http 5173
```
Use the generated `https://xxx.ngrok.io` URL.

> ⚠️ **Security Warning**: These tunnel URLs are publicly accessible. See [SECURITY.md](SECURITY.md) for recommendations on securing remote access.

---

## Troubleshooting

| Issue | Fix |
|---|---|
| "Add to Home Screen" not available | Make sure you're using **Safari** (not Chrome/Firefox) |
| Can't reach Mac IP | Verify same Wi-Fi network, check Mac firewall |
| PWA looks broken | Clear Safari cache, reload, try re-adding |
| App doesn't open full-screen | Delete and re-add from home screen |
