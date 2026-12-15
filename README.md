# SeriousPlayPro Tools

Live on the site: https://seriousplaypro.com/facilitators/tools/ · How to help: [CONTRIBUTING.md](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md)

Small browser tools for LEGO® SERIOUS PLAY® facilitators. Each tool is plain HTML, CSS and JavaScript in `tools/<name>/`, works on its own (`index.html`) and inside WordPress with `[spp_tool name="<name>"]`. No build step, no dependencies, no tracking, nothing sent to a server.

## Tools
Grouped on the site as Before / During / After the session (page meta `_spp_tool_stage`, set in the "Tool group" box).

| Stage | Tool | Shortcode | Data kept |
|---|---|---|---|
| Before | Is LEGO® SERIOUS PLAY® right for this? (fit check) | `[spp_tool name="fit"]` | nothing |
| Before | Workshop planner | `[spp_tool name="planner"]` | plan in localStorage; download/open plan file (.json) |
| Before | Question bank | `[spp_tool name="questions"]` | nothing |
| Before | Brick calculator | `[spp_tool name="bricks"]` | nothing |
| During | Build timer | `[spp_tool name="timer"]` | settings in localStorage |
| During | Sharing round helper | `[spp_tool name="sharing"]` | settings; names only if "remember" is ticked |
| During | Model capture | `[spp_tool name="capture"]` | photos + notes in IndexedDB on the device; capture file (.spp-capture.json) |
| After | Session report | `[spp_tool name="report"]` | report in IndexedDB; report data file (.spp-report.json); imports capture files |
| After | Kit check-in list | `[spp_tool name="kitcheck"]` | counts, ticks, notes in localStorage |

A live poll (participants voting from their phones) needs a small server part and is left for later.

## Build timer
- Presets 30 s – 10 min, custom time (minutes or mm:ss), ±15 s while running.
- Label above the time (Build / Share / Reflect / Break or your own words) and a round counter.
- Soft chime at the end, single tone at one minute left (sessions of 3 min or more); sound can be switched off.
- Counts on after zero (+0:12) so you can see overrun; can be switched off.
- Full-screen projector mode (dark, large digits, controls fade while running). Keeps the screen awake where the browser allows.
- Keyboard: Space start/pause, R reset, F full screen, ↑/↓ ±15 s, 1–6 presets.
- Timing uses the clock, not counted intervals, so it stays accurate in background tabs.
- Settings (last time, label, options) are remembered in this browser only.

## Question bank
89 build questions in 13 topics, typed as skills building, individual model or shared model / landscape. Filter by topic, type and words; random pick; copy; full-screen display (Space or → for the next random question). To add questions, edit `questions-data.js` — one line per question.

## Sharing round helper
Names (one per line) or just a number of people; shuffle or keep the order; 30 s – 3 min per person with a soft tone when time is up; next / back / later (move to the end) / pause; full screen. Names are only stored in the browser if "Remember names on this device" is ticked.

## Brick calculator
Participants + session type (taster, core process, shared models, systems) → personal kits (Window Exploration Bags in boxes of 100, or Starter Kits) + group kits (Identity and Landscape, Connections: one per group of up to 12), optional 10 % spares, notes, copy and print. Links go to the site's kit pages, which carry the shop links and disclosures.

Shared styles: `tools/common/common.css`. On-device storage and photo helpers for capture and report: `tools/common/store.js`.

## Add a tool
1. Create `tools/<name>/` with `<name>.js`, `<name>.css`, `index.html`.
2. Register it in `sppt_tools()` (or the `sppt_tools` filter) with its placeholder HTML.
3. Keep it accessible (keyboard, labels, 44 px touch targets), mobile-friendly and free of external requests.

## Licence
Code: MIT (`LICENSE`). Questions, tool texts and documentation: CC BY-SA 4.0 (`LICENSE-CONTENT.md`). LEGO and SERIOUS PLAY are trademarks of the LEGO Group, which does not sponsor, authorise or endorse these tools.
