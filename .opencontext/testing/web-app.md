# MovieRex web app (/browse/) — browser test, after the 2026-12-06 deploy

Push the panel (Netlify) and opc-remote (Railway) first. Desktop Chrome / Edge, then a phone.

## First visit
- [ ] Open /browse/ in a private window → the welcome steps show (kinds, genres, like a few titles)
- [ ] Untick Anime, pick 2 genres, like 3 titles, Done → Home shows no anime rails; For you says "from 3 titles you liked"
- [ ] Home hero shows a title at once (trending), then a "% match" pick when For you loads

## Browse
- [ ] Movies / Series / Anime in the top bar → each shows its own rails and genre rows
- [ ] Search "nolan" → tabs All / Movies / Series / People; People → a person page with jobs and titles
- [ ] Browse: Sci-Fi included, Horror excluded (click twice), Best rated, From 2000 → results match; Load more adds titles
- [ ] A series page → season picker, episodes with pictures; ✓ marks an episode seen and stays after reload
- [ ] Studio / keyword chips: 👍 on one → it appears in Taste (gear → What Rex learned)

## Watch (no debrid)
- [ ] Night of the Living Dead (1968) → plays at once from Internet Archive ("Free" source); English subtitle loads by itself
- [ ] Sync +0.5 → subtitles shift; "Load a file…" with a local .srt → it shows
- [ ] Leave at 2 min, come back from Home → "Continue watching" card; Play resumes near 2:00
- [ ] A recent film → message "No direct source" and a list of P2P sources; an MP4 P2P source shows peers or the "no browser peer" notice after 30 s

## Watch (with a debrid account)
- [ ] Settings → Real-Debrid (or other) + API key → "Connected … key …abcd"; the key is not visible anywhere afterwards (reload Settings)
- [ ] A popular film → "Direct" sources first, the top one starts within a few seconds; seeking works
- [ ] Pick another source mid-film → it continues near the same time
- [ ] Quality button in the player (1080p / 720p…) switches
- [ ] A series episode → at the end the Up next card counts down from 8 and opens the next episode; the episode is marked seen
- [ ] Settings → Remove → sources are P2P / free again

## Phone
- [ ] Bottom tab bar (Home, Browse, My List, Taste, Settings); ⌕ opens the search field
- [ ] Title page and player fit the screen; fullscreen works

## Search & people (Session 2)
- [ ] Search a typo ("intersteler"): "Did you mean interstellar?" appears under the title and its link searches the fixed word.
- [ ] Person page while Wikidata is slow: the error says the people source is busy, Retry works.
