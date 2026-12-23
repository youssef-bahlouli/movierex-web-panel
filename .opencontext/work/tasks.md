# Tasks

## Open Tasks

| # | Title | Priority | Status | Date |
|---|-------|----------|--------|------|
| 1 | Verify in a real browser after deploy (testing/web-app.md): debrid key → direct stream plays, subtitles + sync, resume, next episode, phone layout. Not testable here: no debrid account on this machine | high | PLAN | 2026-12-06 |
| 2 | Check that Torrentio answers from Railway (datacenter IPs are sometimes blocked by Cloudflare): open a title's sources on the live site; if empty, the backend log says "streams from torrentio: …" — checked 2026-12-14 (Session 4): the live backend answers 60 sources for a movie, a series episode and an anime episode (Torrentio, TPB, Internet Archive) | high | DONE | 2026-12-06 |
| 3 | Mobile features not in the web app yet — done 2026-12-12 (Session 3): Home rows Box office / Coming soon / Award winners, keyword pages, studio / person / keyword filter pickers, YTS + The Pirate Bay sources. Knaben left out on purpose (POST-only API, adds little). "Did you mean" done 2026-12-06. Downloads: not possible in a browser | medium | DONE | 2026-12-12 |
| 4 | Person pages answer 502 when Wikidata is slow / rate-limited (existing backend behaviour, seen 2026-12-06): show a friendlier retry — done 2026-12-06 (MovieRex Session 23): error box explains Wikidata is slow + Retry | low | DONE | 2026-12-06 |
| 5 | (heads-up) CSP of /browse is wider for the player: style-src 'unsafe-inline' (Artplayer injects styles), media-src https:, connect-src https: wss: (WebTorrent). Narrow it if WebTorrent is dropped | low | PLAN | 2026-12-06 |
| 6 | (user, 2026-12-08) **debrid problem**: users should not need a debrid key — done 2026-12-12 (Session 3): server-wide shared debrid account (`MOVIEREX_DEBRID_SERVICE` / `_KEY` on Railway, never sent to clients; own key = Settings → Advanced, wins) + Stremio's local streaming server auto-detected (spec #2 "local torrent-to-HTTP server") + WebTorrent last. Heads-up on account sharing in reports/2026-12-12-web-app-no-setup-playback-and-mobile-parity.md | high | DONE | 2026-12-12 |
| 7 | (user action) Railway: redeploy opc-remote; to give everyone direct streams set `MOVIEREX_DEBRID_SERVICE` + `MOVIEREX_DEBRID_KEY` (read the heads-up in the 2026-12-12 report first: one-person accounts, ban risk). Then Netlify redeploy (new CSP) | high | PLAN | 2026-12-12 |
| 8 | Verify in a real browser: testing/web-app.md → "No-setup playback" (shared debrid, Stremio running / not running, Chrome's local-network permission prompt, MKV through Stremio, Firefox / Safari) | high | PLAN | 2026-12-12 |
| 9 | (idea) Stremio server's HLS transcoding (`/hlsv2/…` + hls.js) would also play HEVC / AC3 releases in any browser; not done (needs hls.js vendored + more testing) — not possible (Session 4, 2026-12-14): Stremio's server sends CORS headers only to Stremio's own sites, and hls.js loads playlists / segments with fetch, which needs CORS. Only a plain <video src> (no CORS) works from MovieRex | low | DONE (wontfix) | 2026-12-12 |
| 10 | Stremio path never worked (found 2026-12-14): the server gives CORS only to Stremio origins, so the `fetch('/settings')` probe always failed (Stremio never detected) and `POST /create` (file of YTS / TPB sources) was blocked. Fixed in Session 4: `no-cors` probe, `/<hash>/-1` (server picks the largest video), magnet trackers passed as `tr=tracker:…` + `dht:`, 45 s "no picture yet" notice, subtitle-before-player crash on torrent sources; backend plays-in-browser rule (opc-remote task 40). Needs Netlify + Railway redeploys | high | DONE | 2026-12-14 |
| 11 | TV-box download (2026-12-22, MovieRex Session 36 / #102): build.mjs 3rd variant armeabi-v7a (MovieRex-tv.apk, fallback MovieRex-armeabi-v7a.apk) -> /movierex-tv.apk, netlify.toml headers + /download-tv, small hidden .js-apk-tv link under the hero + FAQ 'Does it work on an Android TV box?'. Checked locally (temp copy: apk.json 3 variants with the TV APK, 2 without, legacy fields = phone). Left: browser check of the live page after the next apk_build.cmd --send-to-panel (user) — TV row visible with size, phone/emulator/Windows links unchanged | medium | TEST |  |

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
