# Feats backfill

Status: done (links waiting for review)
Date: 2026-12-15

## Summary

opc 1.0 migration: 21 feats created in 2 sections / 8 sub-sections, all `done` (the code exists; some
still wait for a real-browser check, see tasks #1 / #8). 69 links added (21 task, 18 checklist, 30 session), every one `inferred`
(by `claude`), to review in **opc ui → Feats** (`opc mapping --review`). No code changed,
`business-reqs.md` and `mapping.md` not edited by hand.

## Details

### Sections and feats

**Download site**
- Landing page: F-001 Download the Android app (APK) from the landing page
- Build & publishing: F-002 Newest APK published automatically on every build (apk.json)

**Web app** (`/browse/`)
- Discover: F-003 Home and Movies / Series / Anime pages with rows · F-004 Search with tabs and "Did you mean" ·
  F-005 Browse & filter (incl. studio / person / keyword pickers)
- Titles & people: F-006 Title page · F-007 Person pages · F-008 Studio and keyword pages
- Personal taste: F-009 Welcome steps · F-010 My List, likes, not for me, watched · F-011 What Rex learned ·
  F-012 Settings
- Design: F-013 Phone layout
- Platform: F-014 Secure same-origin backend access (API proxy, first-party cookie, CSRF header, CSP)
- Watching: F-015 In-browser player (Artplayer) · F-016 Sources list with plays-in-browser badges ·
  F-017 Direct streams (debrid, own key / Internet Archive) · F-018 Playback with no setup (shared debrid) ·
  F-019 Torrents through Stremio's local server · F-020 P2P with WebTorrent · F-021 Subtitles

### Links (all inferred)

| Item | Feats (relation) |
|---|---|
| Task 1 (browser check after deploy) | F-015, F-017, F-021, F-013 (tests) |
| Task 2 (Torrentio from Railway) | F-016 (tests) |
| Task 3 (mobile features not in the web app) | F-003, F-005, F-008, F-016 (implements) |
| Task 4 (person page 502 → retry) | F-007 (implements) |
| Task 5 (CSP heads-up) | F-014, F-020 (touches) |
| Task 6 (no debrid key needed) | F-018, F-019 (implements) |
| Task 7 (Railway / Netlify redeploys) | F-018, F-014 (touches) |
| Task 8 (no-setup playback check) | F-018, F-019 (tests) |
| Task 9 (Stremio HLS, wontfix) | F-019 (touches) |
| Task 10 (Stremio path never worked) | F-019 (fixes), F-016 (touches) |
| testing/web-app.md | F-003 … F-013, F-015 … F-021 (tests) |
| Session 1 | F-003 … F-017, F-020, F-021 (touches) |
| Session 2 | F-004, F-007 |
| Session 3 | F-003, F-005, F-008, F-012, F-016, F-018, F-019 |
| Session 4 | F-012, F-015, F-016, F-019 |

### Not mapped, and why

- **Bugs:** none to map. `work/bugs.md` holds only the template placeholders (`{{BUG_TITLE}}`); the bugs
  found so far were recorded as tasks (#10) or inside sessions.
- **Business requirements:** none. `business-reqs.md` has no `BR-NN` block yet (written by the user).
- **"Completed Tasks" blocks in tasks.md** (Web app = alternative to the mobile app; Video player per the
  2026-12-06 specs; Backend for the player): they have no task number, so `opc link … task` cannot address
  them. Their work is covered through Session 1, which is linked to the same feats. The "Backend for the
  player" block is opc-remote work (redflag #5) and belongs in that notebook.
- **User input tasks:** the table is empty.
- **Archived sessions:** `opc archive --find` finds nothing; there are no older sessions than 1–4.
- **F-001, F-002 (Download site):** no task, bug, checklist or session touches them; they predate the
  notebook. Left without links.
- **F-014** is not linked to `web-app.md`: no check in the list tests the proxy / cookie / CSP directly.

## Next steps

- Review the 69 inferred links in opc ui → Feats (confirm, change or remove).
- Add business requirements (`opc add-req`) if wanted, then link them to the feats.
- Optional: a small checklist for the download site (APK link, size label, disabled state without APK).
