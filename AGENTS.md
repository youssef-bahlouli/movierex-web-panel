# AGENTS.md

## What this is
A static marketing/download site for the MovieRex Android app (serving an APK that the owner commits to the **repo root**), plus the **web client** at `/browse/`: a client of the MovieRex backend (`first_app/movierex/backend`).

## Layout
- `site/` — source files, copied verbatim to `dist/`: `index.html`, `styles.css`, `app.js`, `favicon.svg`, `img/` (AI-generated hero/phone art).
- `scripts/build.mjs` — the Netlify build command. Copies `site/` into `dist/`, picks the newest `*.apk` in the repo root, copies it to `dist/movierex.apk`, and writes `dist/apk.json` (`{available, originalName, sizeBytes, updatedAt}`).
- `netlify.toml` — publish dir `dist`, APK download headers, `/download` → `/movierex.apk` redirect, CSP for `/browse/*`.
- `site/browse/` — the web client (`index.html`, `browse.js`, `browse.css`): For you, rails, search, title pages with **studios**, studio pages, likes / My List. Hash routes `#/title/<id>`, `#/studio/<id>`, `#/search/<q>`, `#/list`.
- `scripts/dev.mjs` — local preview on :8888 with `/api/*` proxied to the backend (default `http://localhost:48310/movierex`, the opc-remote server).

## Web client rules
- It calls only `/api/v1/...` (same origin). `build.mjs` writes `dist/_redirects` (`/api/*` → `MOVIEREX_API_URL`, a Netlify env var, `https://` only), so the backend's HttpOnly session cookie is first-party. Never call the backend cross-origin from the page.
- Writes send `X-MovieRex: 1` (the backend's CSRF check). The page never sees or stores the cookie.
- No API keys, no recommendation logic in the page: the backend does it.
- Build DOM with `textContent` / attributes only (no `innerHTML` with API data).
- Keep it light: rails load when scrolled near, images are lazy.

## Conventions and decisions
- No framework on purpose. The site is one page, and the root-folder APK requirement is simplest with a copy-step build. Don't add a bundler unless the site grows.
- Every download link points at `/movierex.apk` and has the class `js-download`. Its label element has the class `js-download-label`. `app.js` updates or disables these based on `apk.json`.
- The titles in the "Trending" row (`app.js`) are made up for illustration. Never use real film names or artwork.
- Colors live in CSS variables in `styles.css` (`--red: #e50914`, `--bg: #141414`).
- Reference images through `/.netlify/images?url=/img/<file>&w=<w>&fm=webp`, not directly.
- `dist/` is build output and is git-ignored.
