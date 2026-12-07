# Tasks

## Open Tasks

| # | Title | Priority | Status | Date |
|---|-------|----------|--------|------|
| 1 | Verify in a real browser after deploy (testing/web-app.md): debrid key → direct stream plays, subtitles + sync, resume, next episode, phone layout. Not testable here: no debrid account on this machine | high | OPEN | 2026-12-06 |
| 2 | Check that Torrentio answers from Railway (datacenter IPs are sometimes blocked by Cloudflare): open a title's sources on the live site; if empty, the backend log says "streams from torrentio: …" | high | OPEN | 2026-12-06 |
| 3 | Mobile features not in the web app yet: Home rows Box office / Coming soon / Award winners (need backend Wikidata queries), filter pickers for keywords / studios / people (only reachable by links now), more stream providers (YTS, apibay, Knaben — Torrentio only). "Did you mean" done 2026-12-06 (MovieRex Session 23: Wikipedia suggestion when < 6 hits) | medium | OPEN | 2026-12-06 |
| 4 | Person pages answer 502 when Wikidata is slow / rate-limited (existing backend behaviour, seen 2026-12-06): show a friendlier retry — done 2026-12-06 (MovieRex Session 23): error box explains Wikidata is slow + Retry | low | DONE | 2026-12-06 |
| 5 | (heads-up) CSP of /browse is wider for the player: style-src 'unsafe-inline' (Artplayer injects styles), media-src https:, connect-src https: wss: (WebTorrent). Narrow it if WebTorrent is dropped | low | OPEN | 2026-12-06 |

## Completed Tasks

### Web app = alternative to the mobile app ✅ DONE (2026-12-06)
- New design (dark, poster-first, Netflix-like; desktop nav + phone tab bar) and the app's uses: Home (hero, Continue watching, For you with match % and "because", My List, trending / best rated / genre rails), Movies / Series / Anime pages, search with tabs (movies, series, anime, people), Browse & filter (kind, genres include/exclude, all/any, years, min rating, sort, studio / person), title page (play / resume, My List, like, not for me, watched, trailer, genres → filter, cast & directors → person pages, studios + keywords with like / avoid, seasons + episodes with seen marks, 50 per page, More like this), person page (jobs filter, like / avoid), studio page, My List (continue, to watch, liked, watched, not for me), What Rex learned (kinds, genres, liked/avoided attributes), welcome steps (kinds, "do you like anime", genres, like a few titles), Settings (debrid, subtitle language, auto subtitles, auto next, P2P, forget me).
- **Files:** site/browse/index.html, browse.css, browse.js (views + router), core.js (API, state, prefs, helpers), player.js

### Video player per the 2026-12-06 specs ✅ DONE (2026-12-06)
- Artplayer.js 5.4.0 (spec: native srt/ass/vtt, URL hot-swap, quality switcher) vendored + lazy-loaded; sources best first: direct HTTP (debrid via `/api/v1/play/go/<ref>`, Internet Archive public domain), then P2P with WebTorrent 1.9.7 (MP4/WebM only, 30 s no-peer notice); "plays in browser" badges (HEVC / AC3-DTS / MKV warnings); auto-try the next source on error; quality switcher; OpenSubtitles list per language with Best match (release-name fit), auto-load in the chosen language, local .srt/.vtt/.ass file (Blob URL), sync ±0.1/0.5/1 s; resume from the server, progress saved every 15 s / on pause / on leave; movie → Watched, episode → seen at 95 %; Next button, Up next card with 8 s countdown.
- **Files:** site/browse/player.js, site/browse/vendor/ (+ LICENSES.md), netlify.toml (CSP), scripts/dev.mjs (same CSP locally)

### Backend for the player ✅ DONE (2026-12-06) — in opc-remote, see its .opencontext
- `opcremote.movierex.play`: streams, debrid account (AES-GCM at rest), play redirect, subtitles (SRT → WebVTT); V8 migration; PlayTest (6 tests); 90/90 server tests pass.

## Remaining Work

- See Open Tasks.
