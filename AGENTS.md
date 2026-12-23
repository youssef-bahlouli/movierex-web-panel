# AGENTS.md

## What this is
A static marketing/download site for the MovieRex Android app (serving an APK that the owner commits to the **repo root**), plus the **web client** at `/browse/`: a client of the MovieRex backend (`first_app/movierex/backend`).

## Layout
- `site/` — source files, copied verbatim to `dist/`: `index.html`, `styles.css`, `app.js`, `favicon.svg`, `img/` (AI-generated hero/phone art).
- `scripts/build.mjs` — the Netlify build command. Copies `site/` into `dist/`, publishes **up to three APK variants, not one**, mapped by file name in the repo root (never by date): `MovieRex.apk` (fallback `MovieRex-arm64-v8a.apk`, phones) → `dist/movierex.apk`, `MovieRex-emulator.apk` (fallback `MovieRex-x86_64.apk`, Android emulator) → `dist/movierex-emulator.apk`, optional since 2026-12-22 `MovieRex-tv.apk` (fallback `MovieRex-armeabi-v7a.apk`, 32-bit Android TV boxes, abi `armeabi-v7a`) → `dist/movierex-tv.apk`; writes `dist/apk.json` = `{available, originalName, sizeBytes, updatedAt, variants: [{abi, label, url, sizeBytes, updatedAt, originalName}]}` (the legacy fields describe the phone APK).
  Optional third artifact (2026-12-21): the Windows desktop build `MovieRex-windows.zip` (exact name, root, Git LFS) → `dist/movierex-windows.zip` + `dist/desktop.json` = `{available, platform, format, url, sizeBytes, updatedAt, originalName}` (`{available:false}` when absent or only an LFS pointer). Never put it into `apk.json`.
- `netlify.toml` — publish dir `dist`, APK download headers (all three variants), `/download` → `/movierex.apk`, `/download-emulator` → `/movierex-emulator.apk` and `/download-tv` → `/movierex-tv.apk` redirects, zip headers + `/download-windows` → `/movierex-windows.zip`, CSP for `/browse/*`.
- `site/browse/` — the **web app**, the browser alternative to the mobile app: `index.html`, `browse.css`, `core.js` (API client, session state, prefs, DOM helpers), `browse.js` (views + hash router), `player.js` (watch page), `vendor/` (Artplayer 5.4.0, WebTorrent 1.9.7, MIT, see `vendor/LICENSES.md`). Routes: `#/`, `#/movies|series|anime`, `#/search/<q>`, `#/discover?…`, `#/title/<id>`, `#/watch/<id>[/<season>/<episode>]`, `#/person/<name>`, `#/studio/<id>`, `#/keyword/<id>`, `#/list`, `#/taste`, `#/welcome`, `#/settings`.
- `scripts/dev.mjs` — local preview on :8888 with `/api/*` proxied to the backend (default `http://localhost:48310/movierex`, the opc-remote server); sends the `/browse/*` headers of `netlify.toml` (same CSP as production). It copies `site/` at start: restart it after edits.
- `.opencontext/` — the opc notebook of this repo (redflags, tasks, sessions, testing). The backend is **not** here: it is `opcremote.movierex` in `C:\work\my_work\my-tools\opc-remote\server`.

## Web client rules
- It calls only `/api/v1/...` (same origin). `build.mjs` writes `dist/_redirects` (`/api/*` → `MOVIEREX_API_URL`, a Netlify env var, `https://` only), so the backend's HttpOnly session cookie is first-party. Never call the backend cross-origin from the page.
- Writes send `X-MovieRex: 1` (the backend's CSRF check). The page never sees or stores the cookie.
- No API keys, no recommendation logic in the page: the backend does it.
- Build DOM with `textContent` / attributes only (no `innerHTML` with API data). Use `put(node, …)` (core.js) instead of `replaceChildren` when a part may be null. Artplayer takes HTML strings in `html` / `tooltip`: pass them through `esc()`.
- Video: direct HTTP first (debrid via `/api/v1/play/go/<ref>` — the server's shared account or the user's own — and Internet Archive), then torrents through Stremio's local streaming server when it answers at `http://127.0.0.1:11470` (`core.js` `stremioServer` / `stremioUrl`; only the info-hash and the magnet's trackers go there; CSP allows that origin only; that server sends **no CORS headers to this site**, so never read its answers: `no-cors` probe, plain `<video src>`, `/<hash>/-1` when there is no file index, no hls.js), WebTorrent last and only for MP4/WebM. Users never need a key; an own debrid key goes to `PUT /api/v1/me/debrid` once and is never read back or stored in the page.
- Subtitles come as WebVTT from `/api/v1/subs/file/<ref>.vtt` (the backend converts SRT); local files go in as Blob URLs.
- Keep it light: rails load when scrolled near, images are lazy.

## Conventions and decisions
- No framework on purpose. The site is one page, and the root-folder APK requirement is simplest with a copy-step build. Don't add a bundler unless the site grows.
- Every download link points at `/movierex.apk` and has the class `js-download`. Its label element has the class `js-download-label`. `app.js` updates or disables these based on `apk.json`. The emulator APK only gets the small `.js-apk-emulator` link under the hero (hidden unless `apk.json` `variants` has `x86_64`); never point a main button at it. The TV-box APK likewise only gets the small `.js-apk-tv` link (`.js-tv-link`, hidden unless `variants` has `armeabi-v7a`). The Windows build likewise only gets the small `.js-desktop` link (hidden unless `desktop.json` `available`).
- The titles in the "Trending" row (`app.js`) are made up for illustration. Never use real film names or artwork.
- Colors live in CSS variables in `styles.css` (`--red: #e50914`, `--bg: #141414`).
- Reference images through `/.netlify/images?url=/img/<file>&w=<w>&fm=webp`, not directly.
- `dist/` is build output and is git-ignored.
