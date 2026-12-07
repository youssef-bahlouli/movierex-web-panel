# Tech Stack

The big technologies this project needs to install, run, build and deploy, with the versions it is known to work with.

## Runtimes & Languages

| Technology | Version | Role | Source |
|------------|---------|------|--------|
| HTML / CSS / JavaScript (ES modules, no bundler) | modern browsers | the site and the web app | `site/` |
| Node.js | >=18 (tested 24.19) | build script + local dev server only | `scripts/build.mjs`, `scripts/dev.mjs` |

## Frameworks & Libraries

| Technology | Version | Role | Source |
|------------|---------|------|--------|
| Artplayer.js | 5.4.0 (MIT) | video player of /browse (vendored UMD) | `site/browse/vendor/artplayer-5.4.0.js` |
| WebTorrent | 1.9.7 (MIT) | P2P playback in the browser (vendored UMD, lazy) | `site/browse/vendor/webtorrent-1.9.7.min.js` |

## Data & Services

| Technology | Version | Role | Source |
|------------|---------|------|--------|
| Netlify | — | hosting, build, `/api/*` proxy (`_redirects`), headers / CSP | `netlify.toml` |
| MovieRex backend (opc-remote server, module `opcremote.movierex`) | /movierex/v1 | all data, sessions, Rex, streams, subtitles | `C:\work\my_work\my-tools\opc-remote\server` (Railway) |
| Git LFS | — | the APK in the repo root | `.gitattributes` |

## Tooling

| Technology | Version | Role | Source |
|------------|---------|------|--------|
| Chrome / Edge headless | — | screenshots for checks (optional) | — |

## Environment

- **OS / platform:** Netlify (Linux build); dev on Windows 11
- **Environment variables / secrets:** `MOVIEREX_API_URL` (Netlify; `https://<opc-remote host>/movierex`)
- **Ports:** 8888 (dev.mjs), backend 48310 (local opc-remote)

## Upgrade Notes

- Updating a vendored file: `npm pack <pkg>@<version>` in an empty temp folder, copy the same dist file, rename with the version, update `player.js` and `vendor/LICENSES.md`.
