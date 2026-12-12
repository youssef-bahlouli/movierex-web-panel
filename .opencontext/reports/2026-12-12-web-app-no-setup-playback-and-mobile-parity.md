# 2026-12-12 — Web app: playback with no setup + the rest of the mobile features

Kind: run summary · Session 3 (panel) · opc-remote Session 8 · MovieRex Session 24

## What you asked, and what was already there

| Ask | State |
|---|---|
| opc notebook in the web panel | Already initialized (Session 1). `opc check`: OK. Nothing to do. |
| Web app = alternative to the mobile app, good design | Done in Session 1 (design, every view). This run added the gaps left in task #3. |
| Video player per the specs (attachments 2026-12-06) | Done in Session 1: Artplayer, direct HTTP first, WebTorrent, SRT→VTT. This run added the spec's remaining path (see below). |
| Debrid key should not be the user's problem (task #6) | Done this run: see "Playback with no setup". |
| Good backend code, note every backend change | Backend changes listed below, also written in opc-remote's notebook (Session 8, task 38). |

## Playback with no setup (task #6)

Spec #2 lists two ways to turn a torrent into a direct HTTP stream: **debrid**, or **a local
torrent-to-HTTP server like Stremio's**. Both now work without the user typing anything:

1. **Shared debrid account (server side).** You set it once on Railway (opc-remote service):
   `MOVIEREX_DEBRID_SERVICE=realdebrid` (or alldebrid, premiumize, debridlink, torbox, offcloud) and
   `MOVIEREX_DEBRID_KEY=<key>`. After that, every session gets direct streams. The key stays on the
   server and is never sent to a browser. A user can still add their own key (Settings → Advanced),
   and theirs is used instead. If the variables are missing or wrong, the server logs a warning and
   runs without a shared account.
2. **Stremio's streaming server (client side).** When the Stremio app runs on the viewer's computer,
   the web app finds it (`127.0.0.1:11470`) and plays every torrent source through it, including MKV.
   Users never type anything. The CSP allows that one origin only.
3. WebTorrent (P2P in the browser) stays as the last resort.

Settings now opens with **How videos play** (direct streams ✓/•, Stremio ✓/• with "Get Stremio" and
"Check again", P2P). The debrid form moved into a collapsed **Advanced** section.

### ⚠ Heads-up on the shared account (your call)
- Debrid services sell **one account per person**. Real-Debrid and others watch for one account
  streaming to many IP addresses and can ban it. Use it for yourself and a few people, not for the public.
- With a shared account, your server resolves the links that strangers watch. If the site is
  public, the content they watch (often copyrighted) is tied to your account.
- **Not done on purpose:** streaming torrents through the Railway server itself (a server-side
  torrent-to-HTTP relay). It would send every video through your Railway bandwidth, may break
  Railway's fair-use policy, and would make your server the distributor of what users watch.
  Stremio's local server gives the same result on the viewer's own machine.

## Mobile features added to the web app (task #3)

- **Home / Movies rows** from Wikidata, same queries as the app: *Box office* (last 18 months, US $),
  *Coming soon*, *Award winners* (Best Picture + Palme d'Or). Cached 12 h on the server.
- **Keyword pages** "Titles with X" (`#/keyword/wd-Q…`). Keyword chips on title pages open them,
  with Like / Not for me and "Filter these".
- **Filter pickers** in Browse & filter: Studio, Person, Keyword typeahead fields. They combine with
  AND, plus genres / years / rating. Studio pages also got "Filter these".
- **More stream sources** for movies: **YTS** (by IMDb id) and **The Pirate Bay** (apibay, title + year,
  exact IMDb id when given), as in the app. Each torrent is listed once. Torrentio's copy is kept
  because it knows the file index. These also matter as a fallback if Torrentio blocks Railway's IPs.
  Knaben was not added: its API is POST-only and it rarely finds torrents the other three miss.
- Fixed: "Load more" showed under empty results, and the "Nothing matches" text was squeezed into one
  grid cell. Cause: `.btn` / `.grid` CSS overrode the `hidden` attribute.

## Backend changes (opc-remote, module `opcremote.movierex`)

| File | Change |
|---|---|
| `core/Upstream.java` | `getArray()` for JSON-array APIs (apibay); `send` checks object vs array |
| `core/MovieRexProperties.java` + `application.yaml` | `debrid-service` / `debrid-key` ← `MOVIEREX_DEBRID_SERVICE` / `MOVIEREX_DEBRID_KEY` |
| `play/DebridService.java` | shared account (validated at start, warning if wrong); own key wins; `Account.shared` |
| `play/PlayController.java` | `GET /me/debrid` also returns `shared` (service name only) |
| `play/StreamService.java` | YTS + TPB for movies; one row per info-hash; `Streams.shared` |
| `play/Stream.java` | `infoHash`, `fileIdx` (for the local server); `withSrc()` |
| `play/TorrentIndexes.java` (new) | YTS + apibay parsers (same rules as the app), 30 min cache |
| `catalog/WikidataSource.java` | box office / upcoming / award rows, keyword page, studio/keyword picker search; shared row→Title mapping; **fix**: a row without `?type` crashed (`Set.of().contains(null)`) |
| `catalog/CatalogService.java` + `CatalogController.java` | `/catalog/movie/{boxoffice,upcoming,awards}`, `GET /keywords/{id}`, `GET /pick?type=studio\|keyword&q=`, discover `keyword=` (studio / person / keyword AND-ed) |
| `catalog/TagPage.java`, `catalog/Pick.java` (new) | response records |
| tests | `CatalogRowsTest` (3), `SharedDebridTest` (3), `PlayTest` +1 → server **97 tests, 0 failures** |

No database migration this time.

## Web panel files

`site/browse/core.js` (Stremio probe + URL, `localServer` pref), `player.js` (local-server playback,
auto-start order, wording), `browse.js` (rows, keyword page + route, pickers, Settings), `browse.css`
(pickers, How videos play, `[hidden]` fix), `netlify.toml` (CSP: `http://127.0.0.1:11470` in media-src
and connect-src; `scripts/dev.mjs` reads the same).

## Checked

- `mvnw test`: 97 / 0 failures. `node --check` on the three JS files.
- Live, local stack (opc-remote :48310 + `scripts/dev.mjs`): the three rows return 30 / 30 / 40
  real titles; keyword "time travel" returns 60 titles; keyword + Pixar returns none (correct);
  studio picker "pixar" returns Pixar and Pixar Canada; Pirate Bay adds torrents Torrentio lacks
  (Night of the Living Dead: Archive 4 + Torrentio 55 + TPB 1); headless Chrome screenshots of
  Movies (Box office row), keyword page, filter pickers, Settings, and the watch page (Archive
  1080p auto-start, subtitles Best match).
- **Not tested here**: a real debrid key (none on this machine) and Stremio playback (Stremio is not
  installed here). See `testing/web-app.md` → "No-setup playback".

## Your actions

1. Railway (opc-remote): redeploy, and if you want direct streams for everyone, set
   `MOVIEREX_DEBRID_SERVICE` + `MOVIEREX_DEBRID_KEY` (read the heads-up first).
2. Netlify: redeploy the panel (new CSP + files).
3. Run `testing/web-app.md` → "No-setup playback" in a real browser.
4. Commit / push both repos (I did not).
