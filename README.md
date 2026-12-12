# MovieRex

The download site for **MovieRex**, an Android movie app. It's a single, Netflix-inspired landing page (black and red, cinematic hero, a "Trending" poster row, features, install steps, FAQ) whose main job is to hand visitors the app's APK.

## Publishing the APK

1. Put the APK file in the **root of this repository** (any file name ending in `.apk`, e.g. `movierex-v1.2.apk`).
2. Commit and push. Netlify deploys automatically.

The deploy publishes it at a stable URL, so links never break between versions:

- `https://<your-site>/movierex.apk` — direct download (saved as `MovieRex.apk`)
- `https://<your-site>/download` — short link that redirects to the APK

The download buttons show the file size and update date automatically. If there's no APK in the repo, they show "Coming soon". If there's more than one, the newest one is used. Keep only one in the repo.

> Tip: Git hosts often reject files over 100 MB. If your APK is larger, use Git LFS or shrink the build.

## Tech

- Plain HTML, CSS, and vanilla JS (`site/`). No framework, no build-time dependencies; the player files (Artplayer, WebTorrent, MIT) are vendored in `site/browse/vendor/`.
- `scripts/build.mjs` assembles `dist/`, copies the root APK in as `movierex.apk`, and writes `apk.json` (size/date) for the page.
- `netlify.toml` sets download headers (`Content-Disposition: attachment`, the APK MIME type) and the `/download` redirect.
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
