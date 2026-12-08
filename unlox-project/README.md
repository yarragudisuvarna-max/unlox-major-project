# Unlox — Therapist Practice Management Platform

React (Vite) + Node/Express + MongoDB Atlas + Socket.IO. Educational demo.

## Run it (Windows, macOS, Linux)

Requires Node.js 18+. The MongoDB Atlas connection is already set in `unlox-backend/.env`.

```bash
npm run setup     # one time: installs all packages
npm run dev       # starts API (port 5000) and website (port 5173)
```

Open **http://localhost:5173** → click **Create account** → you land on the dashboard.
Stop the app with **Ctrl + C** (then **Y** on Windows).

In MongoDB Atlas, **Network Access** must allow your IP (use `0.0.0.0/0` while testing).

## Pages

| Page | Address | File |
|---|---|---|
| Sign in | `/login` | `unlox-frontend/src/pages/Auth.jsx` |
| Create account | `/signup` | `unlox-frontend/src/pages/Auth.jsx` |
| **Dashboard** | `/dashboard` | `unlox-frontend/src/pages/Dashboard.jsx` |
| Clients | `/clients` | `pages/Clients.jsx` |
| Schedule and bookings | `/schedule` | `pages/Schedule.jsx` |
| Clinical notes | `/notes` | `pages/Notes.jsx` |
| Payments (demo) | `/payments` | `pages/Payments.jsx` |
| Analytics | `/analytics` | `pages/Analytics.jsx` |
| Plan and profile | `/settings` | `pages/Settings.jsx` |
| Chat demo | `/chat` | `pages/Chat.jsx` |
| Public therapist page and booking form | `/your-name` | `pages/PublicProfile.jsx` |

Page routing lives in `unlox-frontend/src/App.jsx`. Visiting a private page while logged out redirects to `/login`.

## Project structure
```
unlox-project/
├─ package.json            root scripts: setup, dev
├─ scripts/setup.mjs       creates .env files if missing
├─ unlox-backend/
│  ├─ server.js            starts HTTP + Socket.IO + database
│  ├─ .env                 PORT, MONGO_URI, JWT_SECRET, CLIENT_URL
│  └─ src/
│     ├─ app.js            all REST API routes
│     ├─ models/index.js   MongoDB models
│     ├─ middleware/auth.js  JWT check
│     ├─ services/         plan limits, notifications
│     ├─ sockets/          chat
│     └─ config/db.js      database connection
└─ unlox-frontend/
   ├─ .env                 API address
   └─ src/
      ├─ App.jsx           routes
      ├─ main.jsx
      ├─ context/AuthContext.jsx   login state
      ├─ components/Layout.jsx     sidebar
      ├─ pages/            all pages
      └─ api/axiosInstance.js      API client with token
```

## Demo workflow
1. Create an account, then you are on the dashboard.
2. **Clients** → add a client.
3. **Schedule** → add availability (e.g. Monday 09:00–17:00).
4. **Plan and profile** shows your public address. Open it and request a session inside your availability.
5. **Clinical notes** → private and shared notes.
6. **Payments** → record a demo payment.
7. **Analytics** and **Chat demo** (open in two windows, same room).

## Security
- `unlox-backend/.env` contains your database password. Never upload it to GitHub or share this zip publicly. It is already listed in `.gitignore`.
- Change the Atlas password and `JWT_SECRET` before any real use.

## Troubleshooting
| Symptom | Fix |
|---|---|
| `Startup failed: Server selection timed out` | Atlas Network Access → allow your IP (`0.0.0.0/0`) |
| `Startup failed: bad auth` | Password in `MONGO_URI` is wrong (reset it in Atlas → Database Access) |
| `querySrv ECONNREFUSED` | Network blocks DNS; `server.js` already uses public DNS. Try another network or hotspot |
| `EADDRINUSE :::5000` | Old server still running: close all terminals and run `npm run dev` again |
| Page says "Cannot reach the server" | Backend is not running; check the terminal for `Unlox API running` |

## Limitations
Payments are simulated, chat messages are not saved, notifications print to the console, booking times use the server time zone. Do not enter real patient data.
