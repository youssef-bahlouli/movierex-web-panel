# AGENTS.md

## What this is
A static marketing/download site for the MovieRex Android app. Its main job is serving an APK that the owner commits to the **repo root**.

## Layout
- `site/` — source files, copied verbatim to `dist/`: `index.html`, `styles.css`, `app.js`, `favicon.svg`, `img/` (AI-generated hero/phone art).
- `scripts/build.mjs` — the Netlify build command. Copies `site/` into `dist/`, picks the newest `*.apk` in the repo root, copies it to `dist/movierex.apk`, and writes `dist/apk.json` (`{available, originalName, sizeBytes, updatedAt}`).
- `netlify.toml` — publish dir `dist`, APK download headers, `/download` → `/movierex.apk` redirect.

## Conventions and decisions
- No framework on purpose. The site is one page, and the root-folder APK requirement is simplest with a copy-step build. Don't add a bundler unless the site grows.
- Every download link points at `/movierex.apk` and has the class `js-download`. Its label element has the class `js-download-label`. `app.js` updates or disables these based on `apk.json`.
- The titles in the "Trending" row (`app.js`) are made up for illustration. Never use real film names or artwork.
- Colors live in CSS variables in `styles.css` (`--red: #e50914`, `--bg: #141414`).
- Reference images through `/.netlify/images?url=/img/<file>&w=<w>&fm=webp`, not directly.
- `dist/` is build output and is git-ignored.
