# MovieRex web panel — Install & Usage

> This file belongs to the project: opc adds it once and never rewrites it.
> AI agents keep it current whenever install steps, configuration or usage change.

## What it is

The MovieRex download site (`/`, the Android APK) and the MovieRex **web app** (`/browse/`): discover,
like and watch movies, series and anime in a browser — the same features as the phone app.

## Requirements

- A modern browser (Chrome / Edge play the most video formats; Firefox / Safari do not play MKV).
- To watch torrent sources in a browser: a **debrid account** (Real-Debrid, AllDebrid, Premiumize,
  Debrid-Link, TorBox or Offcloud). Without one: public-domain films and P2P (WebTorrent) sources only.

## Install (owner)

```bash
git push            # Netlify builds and publishes
```

## Configure

| Setting | Where | Default | Meaning |
|---------|-------|---------|---------|
| `MOVIEREX_API_URL` | Netlify → Site settings → Environment | — | `https://<opc-remote host>/movierex`; the build proxies `/api/*` to it. Redeploy after changing it |
| Debrid service + API key | web app → ⚙ Settings | none | direct HTTP streams; stored encrypted on the server, never shown again |
| Subtitle language, auto subtitles, auto next episode, P2P sources | ⚙ Settings | English, on, on, on | this browser only |

## Use

- `/browse/` → welcome steps the first time, then Home (For you, Continue watching, rails).
- A title → ▶ Play / Resume, ＋ My List, 👍 / 👎, ✓ Watched; series: pick a season, click an episode.
- Player: Sources panel (Direct / Free / P2P, "plays in browser" badges), Subtitles panel (language, Best match, Load a file…, Sync ±).
- `/` key focuses the search.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "No direct source" | Connect a debrid account in Settings, or try an MP4 P2P source |
| Video plays without sound / does not start | The source has AC3/DTS audio or HEVC video (badge says so): pick a "Plays in browser" source |
| "The MovieRex service is not reachable" | `MOVIEREX_API_URL` missing or the site was not redeployed after setting it |
| "This link expired" | Sources are valid 6 h: reopen the watch page |
