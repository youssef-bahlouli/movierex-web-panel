# MovieRex

The download site for **MovieRex**, an Android movie app. It's a single, Netflix-inspired landing page (black and red, cinematic hero, a "Trending" poster row, features, install steps, FAQ) whose main job is to hand visitors the app's APK.

## Publishing the APKs (two variants, not one)

MovieRex ships in **two formats**, both in the **root of this repository** under fixed names:

| File in the repo root | Who it is for | Published at |
|---|---|---|
| `MovieRex.apk` (or `MovieRex-arm64-v8a.apk`) | phones (arm64-v8a) | `/movierex.apk`, `/download` |
| `MovieRex-emulator.apk` (or `MovieRex-x86_64.apk`) | the Android emulator on a PC (x86_64) | `/movierex-emulator.apk`, `/download-emulator` |

They are normally sent by `first_app/movierex/apk_build.cmd --send-to-panel` (builds both, copies both, one push).
The build maps them **by file name**, never by date; any other `*.apk` is ignored (a lone phone APK under another
name is still published as the phone build, with a warning).

- `https://<your-site>/movierex.apk` — phone download (saved as `MovieRex.apk`); every main download button
- `https://<your-site>/movierex-emulator.apk` — emulator download (saved as `MovieRex-emulator.apk`); a small link under the hero, shown only when it was published

The download buttons show the phone APK's size and update date automatically. If there's no phone APK, they show "Coming soon".

> Tip: Git hosts often reject files over 100 MB. If your APK is larger, use Git LFS or shrink the build.

## Tech

- Plain HTML, CSS, and vanilla JS (`site/`). No framework, no build-time dependencies; the player files (Artplayer, WebTorrent, MIT) are vendored in `site/browse/vendor/`.
- `scripts/build.mjs` assembles `dist/`, copies the two root APKs in as `movierex.apk` + `movierex-emulator.apk`, and writes `apk.json` (`variants[]` + the phone APK's size/date) for the page.
- `netlify.toml` sets download headers (`Content-Disposition: attachment`, the APK MIME type) and the `/download` + `/download-emulator` redirects.
- Images are served through the Netlify Image CDN.

## Web app (`/browse/`)

The browser alternative to the MovieRex phone app: Home with "For you" picks, Continue watching, movies,
series and anime, search (titles + people), filters, title pages with seasons and episodes, people and
studios, likes / My List / watched, taste, and **watching in the browser** (Artplayer, direct HTTP streams
with no setup: the server's shared debrid account, Stremio's streaming server when it runs on the computer, public-domain files; P2P with WebTorrent last; online subtitles converted to WebVTT,
sync, resume, next episode).

It is a client of the MovieRex backend (module `opcremote.movierex` of the opc-remote server): set the
Netlify environment variable `MOVIEREX_API_URL=https://<opc-remote host>/movierex` and the build proxies
`/api/*` to it, so the backend's HttpOnly session cookie stays first-party.

Locally, with the opc-remote server on :48310: `node scripts/dev.mjs` → http://localhost:8888/browse/

## Run locally

```bash
netlify dev
```

Or run `node scripts/build.mjs` and serve the `dist/` folder with any static server.
