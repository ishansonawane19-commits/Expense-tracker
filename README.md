# Budget Tracker PWA

A fully offline-capable Progressive Web App for personal expense tracking.

---

## Files
```
budget-tracker-pwa/
├── index.html        ← App shell + service worker registration
├── app.js            ← Full React app (transpiled by Babel in-browser)
├── sw.js             ← Service worker (cache-first, full offline support)
├── manifest.json     ← PWA manifest (name, icons, theme)
├── icons/
│   ├── icon-192.png  ← App icon (Android, Chrome)
│   └── icon-512.png  ← App icon (splash screen)
└── README.md
```

---

## How to Install on Your Phone

### Option A — Use GitHub Pages (FREE, easiest)
1. Create a free account at https://github.com
2. Create a new repository (e.g. `budget-tracker`)
3. Upload ALL files keeping the folder structure
4. Go to repo Settings → Pages → Source → Deploy from branch `main` / `/(root)`
5. Your app URL will be: `https://yourusername.github.io/budget-tracker/`
6. Open that URL on your phone browser
7. **Android (Chrome):** Tap the "Install" banner or ⋮ menu → "Add to Home screen"
8. **iPhone (Safari):** Tap Share → "Add to Home Screen"

### Option B — Use Netlify (drag & drop)
1. Go to https://netlify.com and sign up free
2. Drag the entire `budget-tracker-pwa` folder onto the Netlify dashboard
3. You get a live HTTPS URL instantly
4. Open on phone and install

### Option C — Local server (testing only, no install)
```bash
# Python
cd budget-tracker-pwa
python3 -m http.server 8080
# Then open http://localhost:8080 in browser
```

> ⚠️ PWA install requires HTTPS. GitHub Pages and Netlify both provide free HTTPS.

---

## Features
- 💰 Income buckets: Needs / Wants / Savings
- 💵 Cash & Bank balance tracking (tap to adjust)
- 🍽️ Food budget with daily surplus/deficit indicator
- 🥚 Buy Eggs → log purchase; Had Eggs → log daily consumption
- 🥣 Oats cost distributed across non-Sunday days
- 💪 Gym fee split across 3 months
- 📊 Category pie chart + analytics
- 📥 CSV export (opens in Excel)
- 📴 Works fully offline after first load

---

## Data Storage
All data is stored in your browser's **localStorage** — it stays on your device and is never sent anywhere. Clearing browser data or reinstalling will erase it, so export to CSV periodically as backup.
