# Project: MovieRex web panel

**Remote:** GitHub (own repo, Netlify site movierex.netlify.app, Git LFS for the APK)
**Local:** C:\work\my_work\movierex-web-panel (also seen as the junction `first_app\movierex\movierex-web-panel`)
**Language:** plain HTML / CSS / vanilla JS (ES modules), Node only for the build script
**Purpose:** 1) the download site of the MovieRex Android app (`/`), 2) the **web app** (`/browse/`): the
browser alternative to the mobile app — same features (home + For you, search, filters, title pages,
seasons/episodes, people, studios, likes / My List / watched, taste, continue watching) and **watching in
the browser** (Artplayer + direct HTTP streams + online subtitles).

## Entry Points

- `site/index.html` + `site/app.js` — download landing page (reads `apk.json`)
- `site/browse/index.html` + `site/browse/browse.js` — the web app (hash router, `#/...`)
- `site/browse/player.js` — the watch page (Artplayer, sources, subtitles, progress)
- `scripts/build.mjs` — Netlify build: `site/` → `dist/`, newest root `*.apk` → `dist/movierex.apk`,
  `dist/apk.json`, `dist/_redirects` (`/api/*` → `MOVIEREX_API_URL`)
- `scripts/dev.mjs` — local preview on :8888, `/api/*` proxied to the backend

## Setup & Run

- **Install:** nothing (no dependencies; vendored player files are in `site/browse/vendor/`)
- **Run/Dev:** opc-remote server on :48310 (in `my-tools/opc-remote/server`), then
  `node scripts/dev.mjs` → http://localhost:8888/browse/ (other backend: `MOVIEREX_API_URL=http://host:port/movierex`)
- **Test:** `node --check site/browse/*.js`; backend: `mvnw test` in opc-remote/server; manual checklist `testing/web-app.md`
- **Build:** `node scripts/build.mjs` (Netlify runs it on push)

## Architecture

```
browser ── /browse/* (static, Netlify)
        └─ /api/v1/* ──(Netlify proxy, same origin)──> opc-remote server /movierex/v1/*  (Railway)
                                                        module opcremote.movierex: catalog, rex, me/*, play/*
video:  browser <── direct HTTP (debrid CDN / archive.org) ; 302 from /api/v1/play/go/<ref>
        browser <── WebTorrent (WebRTC peers) for magnets, only when the user picks "P2P in browser"
subs:   /api/v1/subtitles/file/<ref>  (backend fetches OpenSubtitles .srt, converts to WebVTT)
```

## Key Design Decisions

- The backend lives in opc-remote (redflag #5). The page calls only `/api/v1/...` (first-party cookie).
- Player = Artplayer.js 5.4 (spec 2026-12-06: srt/ass/vtt natively, URL hot-swap, quality switch).
- Streams: direct HTTP first (spec: "Recommended") — Torrentio + the user's debrid key (kept server-side,
  never sent back to the page; the page gets an opaque `/play/go/<ref>` that 302s to the CDN link) and
  Internet Archive public-domain files; WebTorrent in the browser as the P2P fallback.
- Subtitles: backend converts SRT → WebVTT (spec #3) and serves them same-origin; offset in the player.
- No framework, no bundler (vendored UMD files, lazy-loaded).
