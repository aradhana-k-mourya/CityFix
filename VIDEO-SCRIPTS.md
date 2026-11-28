# CityFix video scripts

These scripts are ready to record using the working local site. Replace `[PUBLIC URL]` only after a public HTTPS deployment exists. Do not show a real visitor's location or personal report without their permission. The on-screen sample cards are labeled **SAMPLE**; leave those labels visible.

## Launch video — target 75 seconds

**0:00–0:08 | Street-level opening**  
Visual: A walkable neighbourhood; cut to a pothole, dark streetlight, overflowing bin, and curb ramp.  
Voiceover: “A broken light. A rough crossing. A full public bin. Small problems can make a daily route harder.”

**0:08–0:20 | The idea**  
Visual: CityFix homepage and map.  
Voiceover: “CityFix is a community prototype that gives neighbours one clear place to locate and describe what they notice.”

**0:20–0:40 | Demonstration**  
Visual: Search the map, select a point, open the report form, enter a fictional issue, and show the place name.  
Voiceover: “Choose a place on the map, add a short description, and publish a report. If you choose Live location, CityFix asks permission and shows a nearby place name. Your moving GPS stays on your device.”

**0:40–0:55 | Shared updates**  
Visual: Submit the fictional report and show it appear in the feed; another browser supports it if available.  
Voiceover: “Reports are saved by the CityFix demo server and appear live for connected visitors. Neighbours can add support to show what matters to them.”

**0:55–1:08 | Honest boundaries**  
Visual: Zoom in on the SAMPLE label and demo notice.  
Voiceover: “Sample cards are fictional. CityFix is not connected to a city agency, and the demo does not claim verified repairs or real-world impact.”

**1:08–1:15 | Close**  
Visual: CityFix mark and tagline.  
Voiceover: “CityFix. Small reports. Better streets. Explore the prototype at [PUBLIC URL].”

## Explainer and product demo — target 2 minutes 20 seconds

**0:00–0:18 | Context**  
Visual: Homepage headline and map.  
Narration: “CityFix is a community issue-tracking prototype. It is designed around a simple flow: locate a public-space concern, describe it clearly, and let neighbours see and support the report.”

**0:18–0:42 | Map and place search**  
Visual: Search for a public neighbourhood; zoom to a point; click to select it.  
Narration: “The map supports place search and direct point selection. The selected location is attached to the report, so a short description has geographic context.”

**0:42–1:08 | Live location**  
Visual: Show the Live location control without displaying a personal address. For the recording, use a controlled test device or a simulated screen capture.  
Narration: “Live location is optional and begins only after browser permission. The device marker follows GPS on this device. CityFix sends one coordinate to OpenStreetMap's Nominatim service to look up an area name. It does not stream your moving location to the CityFix server. If the lookup cannot find a name, the interface falls back to coordinates.”

**1:08–1:38 | Create a report**  
Visual: Open the form; fill in a clearly fictional example, category, neighbourhood, and details; publish.  
Narration: “A visitor adds a title, category, location, and optional context. The report is saved in SQLite on the server. Only publishing shares that report and its chosen location with other visitors.”

**1:38–1:58 | Live tracker and community support**  
Visual: Show the connected badge, report feed, and support count. If possible, use two browser windows to show a new report arriving.  
Narration: “Connected pages receive new reports and support totals through a live event stream. Visitors can support a report once per browser profile.”

**1:58–2:13 | Sample data and boundaries**  
Visual: Show SAMPLE badges, demo note, and project summary.  
Narration: “The SAMPLE pins and cards are fictional examples. Static activity figures are illustrative. This build is not an official city service and has no agency workflow or verified repair updates.”

**2:13–2:20 | Close**  
Visual: CityFix mark and link.  
Narration: “CityFix: small reports, better streets. Try the prototype at [PUBLIC URL].”

## Recording checks
- Capture at 1080p landscape and add captions.
- Use a clean browser profile with test content only.
- Confirm the tracker badge says connected before recording live updates.
- Do not grant location access on a device with a private home location; use a controlled test device/simulator.
- Keep OpenStreetMap attribution and SAMPLE labels visible.
- Replace the placeholder URL only after testing the public HTTPS deployment.
