# Session Log

## Session 1 — 2026-12-06 23:10 — opc notebook, web app = mobile alternative, video player specs, backend play module

Plan (written 22:20, all steps done):
1. [x] `opc init` here; redflags #4 (follow specs literally) + #5 (backend lives in opc-remote).
2. [x] Backend in opc-remote (`opcremote.movierex.play`), tests.
3. [x] Vendored Artplayer 5.4.0 + WebTorrent 1.9.7 (MIT) in `site/browse/vendor/`; `player.js`.
4. [x] Redesign + every mobile use (see tasks.md Completed).
5. [x] CSP for /browse in netlify.toml; dev.mjs sends the same headers.
6. [x] Checks (below). 7. [x] Notes here, in opc-remote and in movierex.

Specs followed (user attachments 2026-12-06, movierex/.opencontext/attachments/20261206-2208…, -2209…):
- #1 player → **Artplayer.js** (row 1 of the table: .srt/.ass/.vtt natively, URL hot-swap, quality switcher).
- #2 torrents in HTML5 → **direct HTTP streams first** (the spec's "Recommended": Torrentio + debrid), **WebTorrent** as the browser P2P way; the spec's MKV/HEVC/AC3 note → per-source "plays in browser" badges.
- #3 OpenSubtitles → the backend converts SRT → WebVTT (commas → periods, `WEBVTT` header) and serves it same-origin; a local file goes in as a Blob URL.

Checks:
- opc-remote server: `mvnw test` 90 tests, 0 failures (6 new in PlayTest).
- Live, local stack (opc-remote server :48310 + `node scripts/dev.mjs`): Torrentio movie / series episode / anime (Kitsu id) answer; Internet Archive gives direct MP4s (Night of the Living Dead 1968); OpenSubtitles list + `.vtt` conversion OK; cold lookups 1–5 s.
- Headless Chrome screenshots: welcome, Movies home, title + episodes, search, discover, settings, watch page (Artplayer loaded under the production CSP, Archive video duration read, 1080p quality switch, English subtitle auto-picked "Best match"; series episode without debrid → clear message + P2P list + 5 English subtitles + Next S01E03).
- `node --check` on every JS file; production build writes `_redirects` → opc-remote.
- Not tested: a real debrid key (none here) → testing/web-app.md; video frames (headless has no GPU).

Fixed during the checks: "null" printed in views (replaceChildren of null → new `put()`), Archive returned ~20 copies per film (now ≥ 60 % of the largest, max 3, like the app), slow sources held the page (deadlines 15 s / 6 s, late answers fill the cache), hero waited for a cold Rex (shows trending first), uneven subtitle rows, Artplayer spinner over the "no source" message, broken poster images (title fallback).

## Decision Log

- 2026-12-12: task #6 solved without a user key: server-wide shared debrid account (env vars, never sent to clients; a user's own key wins) + Stremio's local streaming server (the spec's other "Recommended" path, auto-detected at 127.0.0.1:11470). Rejected: a torrent-to-HTTP relay on Railway (bandwidth, fair use, the server would distribute the content).
- 2026-12-12: Knaben not added (POST-only API, small gain over Torrentio + YTS + TPB).

- 2026-12-06: Artplayer.js chosen (spec table row 1: native .srt/.ass/.vtt, URL hot-swap, quality switcher). Vidstack / Plyr / Video.js not used (need a framework, an SRT script, or plugins).
- 2026-12-06: debrid key kept on the server (AES-GCM, key derived from the cookie secret) and never returned; the page plays `/api/v1/play/go/<ref>` (302 to the debrid file, ref bound to the session) — the key is never in the page, the DOM or the history.
- 2026-12-06: WebTorrent 1.9.7 (UMD + `renderTo`) instead of 2.x (needs a service worker); only MP4/WebM offered, honest notice when no WebRTC peer.
- 2026-12-06: no framework / bundler kept (AGENTS.md); vendored files lazy-loaded only on the watch page.

## Session 2 — 2026-12-06 23:55 — "Did you mean" + friendlier person error (from MovieRex Session 23)
- `site/browse/browse.js`: search shows "Did you mean X?" (Wikipedia `srinfo=suggestion`, same source as the mobile app, 5 s timeout, only when < 6 hits, silent on failure); router error box explains that Wikidata is slow when a person page fails with 502/503/504.
- `site/browse/browse.css`: `.did-you-mean` style (hidden when empty).
- Checks: `node --check` on browse/core/player OK; live Wikipedia call "intersteler" → "interstellar". Not browser-tested (testing/web-app.md: add a typo search).
- Not done: commit / push / Netlify deploy (user's).

## Session 3 — 2026-12-12 13:45 — no-setup playback (task #6) + the rest of the mobile features (task #3)

User (MovieRex run, same request as Session 1, attachments 20261206-2208…/2209…/2209…): notebook in the panel, web app = mobile alternative, good design, specs, good backend code, note the changes. Notebook / design / player were done (Session 1): passed. Done now:
- Playback with no setup: shared debrid account on the server, Stremio local server auto-detected (`core.js` `stremioServer` / `stremioUrl`, `player.js` plays torrents through it, auto-start order: direct likely → Stremio likely → any playable), Settings → "How videos play" + Advanced (own key), source note per state.
- Home / Movies rows Box office, Coming soon, Award winners; keyword page `#/keyword/<id>` (chips link there), Studio / Person / Keyword pickers in Browse & filter (AND), "Filter these" on studio and keyword pages.
- CSS: `[hidden]` now wins over `.btn` / `.grid` display (Load more under empty results), empty text spans the grid; picker + settings styles. CSP: `http://127.0.0.1:11470` in media-src / connect-src.
- Backend (opc-remote Session 8, task 38): rows / keywords / pickers / YTS + TPB / shared debrid; 97 server tests pass.
- Checks: `node --check`; live local stack (rows, keyword, pickers, TPB extra sources); headless Chrome screenshots (Movies, keyword page, pickers, Settings, watch page with Archive 1080p + subtitles). Not tested: real debrid key, Stremio (not installed here) → task #8.
- Full change list: reports/2026-12-12-web-app-no-setup-playback-and-mobile-parity.md. Not done: commit / push / deploys (user).
