# CityFix

CityFix is a civic issue reporting demo: visitors can select a map location, publish an issue, support reports, and see updates arrive live. It includes a Node.js API and SQLite database. Node.js 24 or newer is required; no npm packages are needed.

## Run locally

Double-click **Start CityFix.cmd**, or run `node server.cjs` from this folder and open `http://localhost:8787`. The launcher checks for Node.js and opens the page after the server responds. Keep the server running while presenting. Reports are stored in `data/cityfix.sqlite`; the server imports `data/issues.json` once when the new database is empty.

## Deploy with Docker

Use a host that supports Docker, persistent volumes, HTTPS, and long-lived Server-Sent Events. From this folder, run `docker compose up --build -d`, then open the host URL on port 8787. The `cityfix-data` volume persists reports across container restarts. Keep one app replica because SQLite is a local file database. Configure HTTPS at the hosting provider or its reverse proxy; browsers require a secure context before allowing location access. Confirm `/api/health` after deployment. Do not use an ephemeral filesystem for the database.

For an event host, allow inbound HTTPS and WebSocket/SSE-style long-lived HTTP responses; this app uses SSE at `/api/events`. The deployment files bind the server to `0.0.0.0` inside the container. A publicly reachable instance accepts public reports; review and moderate reports before presenting them as verified civic issues.

## Backend API

- `GET /api/health` — service status and report count
- `GET /api/docs` — machine-readable endpoint list
- `GET /api/issues` and `GET /api/issues/:id` — public reports
- `POST /api/issues` — publish a report
- `POST /api/issues/:id/support` — add one browser-scoped support
- `GET /api/events` — live report/support updates over Server-Sent Events

The database is created automatically at `data/cityfix.sqlite`. Keep the entire `data/` folder safe when backing up; it contains visitor-submitted reports. Never commit that folder to a public source repository.

## Location and map

The map is interactive and includes place search, clickable report locations, one-time location selection, and a live GPS marker. When someone starts Live location, CityFix gets the browser's permission, follows the device position on that device, and makes one reverse-geocoding request to OpenStreetMap Nominatim to display an area/road name. It does not send the moving GPS stream to the CityFix server. The report location is shared only after the visitor publishes a report. If place naming is unavailable, the UI shows coordinates instead. Users can stop the live watch at any time.

Location requires browser permission and a secure context (HTTPS, or localhost for local development). Map tiles, place search, and reverse geocoding need internet access. Nominatim's public service has a strict usage policy and rate limits; CityFix only looks up a place in response to a user action and does not perform periodic reverse lookups. For larger public events or sustained traffic, choose a geocoding provider whose terms and capacity suit the deployment. Attribute OpenStreetMap data in the map UI.

## Demo data and limits

Cards and map pins marked **SAMPLE** are fictional examples for the presentation. Static activity metrics and the leaderboard are illustrative, not measured impact. Reports published by visitors are separate live entries. CityFix is a community reporting prototype, not an official city service: it has no government connection, verified agency status updates, moderation console, accounts, or photo upload. Avoid putting sensitive personal information or private addresses in public reports.

## Event readiness

See `PROJECT-SUBMISSION.md` for the project summary and `SUBMISSION-CHECKLIST.md` for items that need event-specific links or media. This package contains the working website, server, database schema (created automatically), startup launcher, and Docker deployment setup. A public URL, event accounts, and video assets depend on the organizer's chosen hosting/accounts and are not included as completed claims.
