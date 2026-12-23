# I Miss AIM (`imissaim.com`)

An independent, nostalgic **1990s-style retro instant messenger** built for real-time messaging with friends on the web — ready to deploy to `imissaim.com` and package as a desktop app.

> *Disclaimer: I Miss AIM (`imissaim.com`) is an independent fan tribute and is not affiliated with, endorsed by, or sponsored by AOL, Yahoo, Bending Spoons, or Microsoft.*

## Features
- **Classic Sign-On & Silly Screen Names** (3–16 chars, case- and space-insensitive uniqueness like real AIM, plus a silly Screen Name generator)
- **1-Click Invite Links (`imissaim.com/?add=YourScreenName`)** — friends see your invite banner on Sign-On and automatically add each other to their Buddy Lists on signup
- **Draggable Windows 98 Desktop & Taskbar** with flashing unread notifications, Start menu, and live tray clock
- **Buddy List & Groups** (`Online` + `List Setup` tabs, collapsible groups, sign-on/sign-off door flashes, Idle timers, Offline group)
- **Real-Time Instant Messaging** with classic rich text (fonts, colors, highlight, bold/italic/underline, auto-linked URLs, classic yellow smileys `:-)` `;-)` `:D` `<3`), typing indicators, timestamps, and persistent history
- **Away Messages** with saved presets, `%n` / `%t` / `%d` variable substitution, and automatic Away auto-responses
- **Buddy Info & Profiles** with rich-text Profile editor and 12 retro Buddy Icons (plus custom image upload/URL)
- **Classic Warn Button** (normal +10% or anonymous +5%, decays over time; from 50% up, senders must wait 2–10 seconds between messages; names in `PROTECTED_SCREEN_NAMES` cannot be warned) and **Block/Unblock**
- **Classic Chat Rooms** (`#IMissAIM`, `#90sKids`, `#LateNight`, `#Music`, `#Gaming`, plus custom rooms and Buddy Chat invitations)
- **Classic Sound Effects** (Door Open, Door Slam, Incoming/First/Outgoing IM, Warn Buzzer, Welcome Chime) with a soundboard tester in Preferences

## Run Locally (Web)

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend (Express + Socket.IO + SQLite): `http://localhost:3001`

## Desktop App (Electron)

**Download for macOS (Apple Silicon):** [latest `.dmg`](https://github.com/briandaviddavidson/imissaim/releases/latest/download/I-Miss-AIM-mac-arm64.dmg), or see [all releases](https://github.com/briandaviddavidson/imissaim/releases).

The macOS build names the Apple Silicon installer `I-Miss-AIM-mac-arm64.dmg`. Attach it to each release under that name, because the in-app download button depends on it.

Run the desktop app against your local dev server:
```bash
npm run desktop:dev
```

Run the desktop app pointing directly at live `imissaim.com`:
```bash
npm run desktop:live
```

Build a native macOS `.dmg` / Windows `.exe` installer into `release/`:
```bash
npm run desktop:package
```

## Deploying to `imissaim.com`

### Option A: Google Cloud Always Free `e2-micro` VM ($0/mo — Recommended on GCP)
Uses [docker-compose.yml](docker-compose.yml) + [Caddyfile](Caddyfile) (automatic free HTTPS + WebSockets + persistent SQLite on disk):

```bash
# 1. Authenticate and pick/create a GCP project (one-time)
gcloud auth login
gcloud config set project YOUR_GCP_PROJECT_ID

# 2. Provision the Always Free e2-micro VM (us-east1-b, 30GB disk, Docker installed)
./deploy/gcp-setup.sh

# 3. Point DNS A records for imissaim.com and www.imissaim.com to the printed External IP
# 4. Deploy (re-run anytime after committing changes!)
./deploy/gcp-deploy.sh
```

### Option B: Fly.io (~$2–$3/mo)
```bash
fly launch --no-deploy --copy-config
fly volumes create imissaim_data --size 1 --region iad
fly deploy
fly certs add imissaim.com
fly certs add www.imissaim.com
```
Then add the `A`/`AAAA` (or `CNAME`) records Fly prints to your domain registrar for `imissaim.com`.

### Option C: Railway (Zero-CLI web dashboard — ~$5/mo)
1. Push this repo to GitHub and create a new Railway project from the repo (Railway detects `Dockerfile` automatically).
2. Add a **Volume** mounted at `/data` and set environment variable `DATA_DIR=/data`.
3. Add `imissaim.com` under **Settings → Networking → Custom Domain** and point your DNS record to Railway.

## License

I Miss AIM is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only). If you run a modified version as a network service, you must offer its source to your users under the same license.

**Credit is required.** Under the additional terms in [NOTICE](NOTICE) (AGPL section 7(b)), copies and modified versions must keep the copyright notice and display "Based on I Miss AIM by briandaviddavidson" with a link to this repository in the About window.

Contributions are welcome under the same license, signed off per the [DCO](CONTRIBUTING.md).
