# I Miss AIM (`imissaim.com`)

A classic **AOL Instant Messenger (AIM 4.x–5.x / Windows 98)** recreation built for real-time messaging with friends on the web — ready to deploy to `imissaim.com` and wrap as a desktop app.

## Features
- **Classic Sign-On & Silly Screen Names** (3–16 chars, case- and space-insensitive uniqueness like real AIM, plus a silly Screen Name generator)
- **Draggable Windows 98 Desktop & Taskbar** with flashing unread notifications, Start menu, and live tray clock
- **Buddy List & Groups** (`Online` + `List Setup` tabs, collapsible groups, sign-on/sign-off door flashes, Idle timers, Offline group)
- **Real-Time Instant Messaging** with classic rich text (fonts, colors, highlight, bold/italic/underline, auto-linked URLs, classic yellow smileys `:-)` `;-)` `:D` `<3`), typing indicators, timestamps, and persistent history
- **Away Messages** with saved presets, `%n` / `%t` / `%d` variable substitution, and automatic Away auto-responses
- **Buddy Info & Profiles** with rich-text Profile editor and 12 retro Buddy Icons (plus custom image upload/URL)
- **Classic Warn Button** (normal +10% or anonymous +5%, decays over time) and **Block/Unblock**
- **Classic Chat Rooms** (`#IMissAIM`, `#90sKids`, `#LateNight`, `#Music`, `#Gaming`, plus custom rooms and Buddy Chat invitations)
- **Classic Sound Effects** (Door Open, Door Slam, Incoming/First/Outgoing IM, Warn Buzzer, Welcome Chime) with a soundboard tester in Preferences

## Run Locally

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend (Express + Socket.IO + SQLite): `http://localhost:3001`

To test real-time IMs solo, open two browser tabs (or one normal + one incognito window), register two different Screen Names, add each other from **Find Buddies**, and start chatting!

## Production Build (`imissaim.com`)

```bash
npm run build
npm start
```

The production server listens on `PORT` (default `3001`), stores the SQLite database in `DATA_DIR/imissaim.db` (default `./data/imissaim.db`), and serves the built frontend directly from `dist/`.
