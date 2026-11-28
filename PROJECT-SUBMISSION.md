# CityFix — project submission summary

## Project
**CityFix: Small reports. Better streets.** A community issue tracker for making local infrastructure concerns easier for neighbours to report, locate, and support.

## Problem
Residents can notice everyday problems such as damaged pavements, broken streetlights, overflowing bins, and accessibility barriers, but often lack a simple shared place to describe and locate them. CityFix demonstrates a community-first reporting flow. This statement describes the project motivation; it does not claim that CityFix has independently validated prevalence or achieved municipal outcomes.

## Intended users
Residents and neighbourhood groups who want to share a public-space issue with a location and see community support. The current version is a prototype and is not an official municipal reporting channel.

## What works in this build
- Interactive OpenStreetMap-backed map, location search, and selectable report points.
- Optional browser GPS with a live device marker; the location name is resolved after the user taps Live location.
- Report creation, SQLite persistence, support counts, and live updates over Server-Sent Events.
- Responsive landing page, API health/docs endpoints, local launcher, and Docker deployment files with persistent storage.

## Data and privacy
Four map pins and six feed cards are fictional examples marked **SAMPLE**. Static activity and leaderboard figures are illustrative. Actual reports are visitor-submitted and visible to connected visitors. Browser GPS needs explicit permission; GPS movement stays on the device, while one reverse-geocoding request sends the initial coordinate to OpenStreetMap Nominatim to obtain a place label. Publishing a report shares its selected location. Do not submit private or sensitive information.

## Technical approach
The front end is a single responsive HTML page using Leaflet. The backend uses Node.js 24's built-in HTTP and SQLite modules. SQLite stores issues and supporter IDs; SSE broadcasts live changes. Map tiles and geocoding use OpenStreetMap services. Deploy with Docker Compose and a persistent volume, one server replica, and HTTPS for public use.

## Impact statement
CityFix is intended to help neighbours make local concerns visible and easier to discuss. No real-world impact, municipal response, or user adoption is claimed by this demo.

## Links and media
- Local demo: `http://localhost:8787` (available while the local server is running)
- API health: `/api/health`
- API docs: `/api/docs`
- Public deployment URL: add after the organizer/host deploys the project.
- Launch video, explainer video, brand assets, and social account links: add only after those assets/accounts exist.
