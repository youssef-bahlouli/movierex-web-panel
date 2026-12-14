// MovieRex web app — the browser alternative to the mobile app: views and router.
// Same features as the app: Home + For you + Continue watching, Movies / Series / Anime,
// search (titles + people), filters, title pages with seasons / episodes, people, studios,
// likes / My List / watched, taste ("What Rex learned"), onboarding, settings, and watching
// (player.js). Light on purpose: no framework, rails load when near, images are lazy.

import {
  api, ready, state, refreshMarks, setMark, setAttr, attrSign, saveTaste, prefs, savePrefs, forget,
  el, put, flash, KIND, card, rail, grid, empty, skeletons, toggle, setProgress, watchHref, epLabel, fmtTime,
  stremioServer,
} from './core.js'

const view = document.getElementById('view')

ready.catch((e) => flash(`The MovieRex service is not reachable (${e.message}).`, true))

// ------------------------------------------------------------- shared --

const list = (kind, name, genre) => async () =>
  (await api(`/catalog/${kind}/${name}${genre ? `?genre=${encodeURIComponent(genre)}` : ''}`)).results.map((t) => card(t))

function becauseText(b) {
  if (!b) return null
  if (b.type === 'studio') return `by ${b.label}`
  if (b.type === 'person') return `with ${b.label}`
  if (b.type === 'genre') return b.label
  return null
}

const shownKinds = () => (state.taste.kinds?.length ? state.taste.kinds : ['movie', 'series', 'anime'])

/** Studio / keyword id (`wd-Q…` / `al-…`) → the taste value (`wd:Q…` / `al:…`). */
const attrValue = (id) => id.replace(/^(wd|al)-/, '$1:')

/** Main job → taste attribute kind. */
function personKind(jobs) {
  const j = (jobs && jobs[0]) || ''
  return { Acting: 'actor', Directing: 'director', Writing: 'writer', Production: 'producer', Music: 'composer',
    Creator: 'creator', Camera: 'cinematographer', Editing: 'editor', Art: 'designer' }[j] || 'actor'
}

function likeButtons(k, v, l, { compact = false } = {}) {
  const up = toggle(compact ? '👍' : '👍 Like', () => attrSign(k, v) === 1, async () => {
    await setAttr(k, v, l, attrSign(k, v) === 1 ? 0 : 1)
    down.repaint()
  }, 'btn btn-dark btn-sm')
  const down = toggle(compact ? '👎' : '👎 Not for me', () => attrSign(k, v) === -1, async () => {
    await setAttr(k, v, l, attrSign(k, v) === -1 ? 0 : -1)
    up.repaint()
  }, 'btn btn-dark btn-sm')
  up.title = `Like ${l}`
  down.title = `Avoid ${l}`
  return el('span', { class: 'like-pair' }, up, down)
}

function setTitle(t) {
  document.title = t ? `${t} — MovieRex` : 'MovieRex — Watch & discover'
}

function header(title, sub) {
  return [el('h1', { class: 'view-title', text: title }), sub ? el('p', { class: 'view-sub', text: sub }) : null]
}

function progressCard(p) {
  const c = card(p.title, {
    href: watchHref(p.title.id, p.season, p.episode),
    because: p.episode ? epLabel(p.season, p.episode) : `${fmtTime(Math.max(0, p.duration - p.position))} left`,
    progress: true,
  })
  setProgress(c, p.duration ? p.position / p.duration : 0)
  return c
}

// --------------------------------------------------------------- home --

async function home(kindOnly) {
  setTitle(kindOnly ? { movie: 'Movies', series: 'Series', anime: 'Anime' }[kindOnly] : null)
  await ready.catch(() => {})
  if (!kindOnly && state.online && !state.taste.onboarded && !state.marks.like.size && !localStorage.getItem('mrx.welcome')) {
    location.hash = '#/welcome'
    return
  }
  const kinds = kindOnly ? [kindOnly] : shownKinds()
  const hero = el('section', { class: 'b-hero' }, el('div', { class: 'b-hero-inner' }, skeletons(2, 'skeleton skeleton-line')))
  const parts = [hero]

  if (!kindOnly) {
    parts.push(rail('Continue watching', async () =>
      (await api('/me/progress', { cache: false })).results.map(progressCard), { hideEmpty: true }))
  }

  // The hero shows the first trending title at once, then Rex's top pick when it is personal
  // (a cold Rex can take a few seconds).
  let heroFromRex = false
  api(`/catalog/${kinds[0]}/${kinds[0] === 'anime' ? 'trending' : 'top'}`)
    .then((r) => { if (!heroFromRex) fillHero(hero, r.results[0] && { title: r.results[0] }) })
    .catch(() => {})
  parts.push(rail(kindOnly ? `${{ movie: 'Movies', series: 'Series', anime: 'Anime' }[kindOnly]} for you` : 'For you', async (sec) => {
    const r = await api('/rex', { cache: false })
    const picks = r.results.filter((p) => kinds.includes(p.title.kind))
    if (r.personal && picks[0]) {
      heroFromRex = true
      fillHero(hero, picks[0])
    }
    sec.querySelector('h2 small').textContent = r.personal
      ? `from ${r.basedOn} title${r.basedOn > 1 ? 's' : ''} you liked`
      : 'like a few titles to make it yours'
    return picks.map((p) => card(p.title, { match: r.personal ? p.match : null, because: becauseText(p.because) }))
  }, { note: ' ' }))

  if (!kindOnly) {
    parts.push(rail('My List', async () => {
      await refreshMarks()
      return state.lists.watch.map((t) => card(t))
    }, { hideEmpty: true, href: '#/list' }))
  }

  const year = new Date().getFullYear()
  if (kinds.includes('movie')) {
    parts.push(rail('Trending movies', list('movie', 'top'), { href: '#/discover?kind=movie' }))
    // The mobile app's key-less Wikidata rows (the backend caches them half a day).
    parts.push(rail('Box office', list('movie', 'boxoffice'), { note: 'biggest earners of the last 18 months', hideEmpty: true }))
    if (kindOnly) parts.push(rail(`New in ${year}`, list('movie', 'year', String(year)), { hideEmpty: true }))
    parts.push(rail('Best rated movies', list('movie', 'imdbRating'), { href: '#/discover?kind=movie&sort=rating' }))
    parts.push(rail('Coming soon', list('movie', 'upcoming'), { hideEmpty: true }))
    parts.push(rail('Award winners', list('movie', 'awards'), { note: 'Best Picture · Palme d’Or', hideEmpty: true }))
  }
  if (kinds.includes('series')) {
    parts.push(rail('Popular series', list('series', 'top'), { href: '#/discover?kind=series' }))
    if (kindOnly) parts.push(rail(`New in ${year}`, list('series', 'year', String(year)), { hideEmpty: true }))
    parts.push(rail('Best rated series', list('series', 'imdbRating'), { href: '#/discover?kind=series&sort=rating' }))
  }
  if (kinds.includes('anime')) {
    parts.push(rail('Trending anime', list('anime', 'trending'), { href: '#/discover?kind=anime' }))
    parts.push(rail('Top anime', list('anime', 'top'), { href: '#/discover?kind=anime&sort=rating' }))
  }
  // Genre rails: the user's genres first, then a few popular ones.
  const g = await api('/catalog/genres').catch(() => ({}))
  for (const k of kinds) {
    const known = g[k] || []
    const mine = state.taste.genres.filter((x) => known.includes(x))
    const extra = (k === 'anime' ? ['Action', 'Romance', 'Comedy', 'Fantasy'] : ['Action', 'Comedy', 'Drama', 'Thriller', 'Sci-Fi', 'Animation'])
      .filter((x) => known.includes(x) && !mine.includes(x))
    for (const genre of [...mine, ...extra].slice(0, kindOnly ? 8 : 2)) {
      parts.push(rail(`${genre} ${k === 'series' ? 'series' : k === 'anime' ? 'anime' : 'movies'}`,
        list(k, k === 'anime' ? 'popular' : 'top', genre), { href: `#/discover?kind=${k}&genre=${encodeURIComponent(genre)}`, hideEmpty: true }))
    }
  }
  put(view, ...parts)
}

function fillHero(hero, pick) {
  if (!pick) return
  hero.classList.add('filled')
  const t = pick.title
  if (t.backdrop || t.poster) hero.style.backgroundImage = `url("${encodeURI(t.backdrop || t.poster)}")`
  const play = t.kind === 'movie' ? watchHref(t.id) : `#/title/${t.id}`
  hero.replaceChildren(el('div', { class: 'b-hero-inner' },
    el('p', { class: 'hero-tag', text: pick.match ? `${pick.match}% match for you` : 'Popular now' }),
    el('h1', { text: t.name }),
    el('p', { class: 'hero-facts', text: [KIND[t.kind], t.year, t.rating ? `★ ${t.rating}` : null, ...(t.genres || []).slice(0, 3)].filter(Boolean).join(' · ') }),
    el('div', { class: 'actions' },
      el('a', { class: 'btn btn-white', href: play, text: t.kind === 'movie' ? '▶ Play' : '▶ Episodes' }),
      el('a', { class: 'btn btn-ghost', href: `#/title/${t.id}`, text: 'ⓘ More info' }),
      toggle('＋ My List', () => state.marks.watch.has(t.id), () => setMark('watch', t.id, !state.marks.watch.has(t.id)), 'btn btn-ghost'))))
}

// --------------------------------------------------------------- title --

async function titlePage(id) {
  put(view, el('section', { class: 't-hero' }, el('div', { class: 't-inner' }, el('div', { class: 't-text' }, skeletons(3, 'skeleton skeleton-line')))))
  const [t] = await Promise.all([api(`/titles/${encodeURIComponent(id)}`), ready.catch(() => {})])
  setTitle(t.name)
  const isShow = t.kind !== 'movie'

  const markBtn = (kind, label) => {
    const b = toggle(label, () => state.marks[kind].has(t.id), async () => {
      const on = !state.marks[kind].has(t.id)
      await setMark(kind, t.id, on)
      actions.querySelectorAll('button[data-k]').forEach((x) => x.repaint())
      const what = label.replace(/^\S+\s/, '')
      flash(on ? `${what}: saved` : `${what}: removed`)
    })
    b.dataset.k = kind
    return b
  }

  // Resume point of this title (movie, or the last episode of a show).
  const progress = await api('/me/progress', { cache: false })
    .then((r) => r.results.find((p) => p.title.id === t.id)).catch(() => null)
  const playHref = progress ? watchHref(t.id, progress.season, progress.episode) : isShow ? null : watchHref(t.id)
  const playBtn = playHref
    ? el('a', { class: 'btn btn-white btn-lg', href: playHref,
      text: progress ? `▶ Resume${progress.episode ? ` ${epLabel(progress.season, progress.episode)}` : ''} · ${fmtTime(progress.position)}` : '▶ Play' })
    : el('a', { class: 'btn btn-white btn-lg', href: `#/title/${t.id}`, text: '▶ Episodes', onclick: (e) => {
      e.preventDefault()
      document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })
    } })

  const actions = el('div', { class: 'actions' }, playBtn, markBtn('watch', '＋ My List'), markBtn('like', '👍 Like'),
    markBtn('dislike', '👎 Not for me'), markBtn('seen', '✓ Watched'),
    t.trailer ? el('a', { class: 'btn btn-ghost', href: `https://www.youtube.com/watch?v=${encodeURIComponent(t.trailer)}`, target: '_blank', rel: 'noopener', text: '🎞 Trailer' }) : null)

  const hero = el('section', { class: 't-hero' },
    el('div', { class: 't-inner' },
      t.poster ? el('img', { class: 'poster', src: t.poster, alt: '' }) : null,
      el('div', { class: 't-text' },
        el('h1', { text: t.name }),
        el('div', { class: 'facts' },
          el('span', { class: 'pill', text: KIND[t.kind] }), t.year ? el('span', { text: String(t.year) }) : null,
          t.rating ? el('span', { class: 'rating', text: `★ ${t.rating}` }) : null,
          t.runtime ? el('span', { text: t.runtime }) : null,
          t.episodes ? el('span', { text: `${t.episodes} episodes` }) : null,
          t.status ? el('span', { text: t.status }) : null),
        t.genres?.length ? el('div', { class: 'chips' }, t.genres.map((g) =>
          el('a', { class: 'chip', href: `#/discover?kind=${t.kind}&genre=${encodeURIComponent(g)}`, text: g }))) : null,
        t.overview ? el('p', { class: 'overview', text: t.overview }) : null,
        actions)))
  if (t.backdrop || t.poster) hero.style.backgroundImage = `url("${encodeURI(t.backdrop || t.poster)}")`

  const people = (label, names) => names?.length
    ? el('div', { class: 'credit' }, el('p', { class: 'label', text: label }),
      el('div', { class: 'chips' }, names.slice(0, 20).map((n) => el('a', { class: 'chip person', href: `#/person/${encodeURIComponent(n)}`, text: n }))))
    : null

  const studios = t.studios?.length
    ? el('div', { class: 'credit' }, el('p', { class: 'label', text: 'Studios' }),
      el('div', { class: 'chips' }, t.studios.map((s) => el('span', { class: 'chip-group' },
        el('a', { class: 'chip studio', href: `#/studio/${s.id}`, text: s.name }),
        likeButtons('studio', attrValue(s.id), s.name, { compact: true })))))
    : null

  const keywords = el('div', { class: 'credit', hidden: true })
  api(`/titles/${encodeURIComponent(t.id)}/keywords`).then((r) => {
    if (!r.keywords?.length) return
    keywords.hidden = false
    keywords.replaceChildren(el('p', { class: 'label', text: 'Keywords' }),
      el('div', { class: 'chips' }, r.keywords.slice(0, 24).map((k) => el('span', { class: 'chip-group' },
        el('a', { class: 'chip', href: `#/keyword/${encodeURIComponent(k.id)}`, text: k.name, title: `Titles with “${k.name}”` }),
        likeButtons('keyword', attrValue(k.id), k.name, { compact: true })))))
  }).catch(() => {})

  const body = el('div', { class: 't-body' },
    isShow ? el('section', { id: 'episodes', class: 'episodes' }, el('h2', { text: 'Episodes' }), el('div', { class: 'ep-list' }, skeletons(4, 'skeleton skeleton-ep'))) : null,
    el('div', { class: 'credits' }, people('Directed by', t.directors), people('Cast', t.cast), studios, keywords),
    rail('More like this', async () => (await api(`/titles/${encodeURIComponent(t.id)}/similar`)).results.map((x) => card(x)), { hideEmpty: true }))

  put(view, hero, body)
  if (isShow) episodes(t, body.querySelector('#episodes'), progress).catch((e) =>
    body.querySelector('.ep-list').replaceChildren(empty(`Could not load the episodes (${e.message}).`)))
}

/** Seasons + episodes of a series / anime, with "seen" marks and play links. */
async function episodes(t, box, progress) {
  const [{ seasons }, seenR] = await Promise.all([
    api(`/titles/${encodeURIComponent(t.id)}/seasons`),
    api(`/me/episodes/${encodeURIComponent(t.id)}`, { cache: false }).catch(() => ({ seen: [] })),
  ])
  const seen = new Set(seenR.seen.map((x) => `${x.season}:${x.episode}`))
  const listBox = box.querySelector('.ep-list')
  if (!seasons.length) {
    listBox.replaceChildren(t.kind === 'anime'
      ? episodeRows(t, { number: 1, titleId: t.id, episodeCount: t.episodes || 12 }, seen)
      : empty('No episode list for this title.'))
    return
  }
  const startSeason = progress?.season ?? seasons.find((s) => s.number > 0)?.number ?? seasons[0].number
  const select = el('select', { class: 'select', 'aria-label': 'Season' },
    seasons.map((s) => el('option', { value: String(s.number), text: s.name || (s.number === 0 ? 'Specials' : `Season ${s.number}`) })))
  select.value = String(startSeason)
  const show = () => {
    const s = seasons.find((x) => String(x.number) === select.value) || seasons[0]
    listBox.replaceChildren(episodeRows(t, s, seen))
  }
  select.addEventListener('change', show)
  box.querySelector('h2').after(el('div', { class: 'ep-head' }, select,
    el('span', { class: 'muted', text: `${seasons.length} season${seasons.length > 1 ? 's' : ''}` })))
  show()
}

function episodeRows(t, s, seen) {
  const eps = s.episodes?.length
    ? s.episodes
    : Array.from({ length: Math.min(s.episodeCount || 0, 2000) }, (_, i) => ({ number: i + 1 }))
  if (!eps.length) return empty('Episodes are not out yet.')
  const PAGE = 50
  let shown = 0
  const wrap = el('div', { class: 'ep-rows' })
  const more = el('button', { class: 'btn btn-dark btn-sm', type: 'button', text: 'More episodes' })
  const add = () => {
    for (const e of eps.slice(shown, shown + PAGE)) {
      const key = `${s.number}:${e.number}`
      let row
      const seenBtn = toggle('✓', () => seen.has(key), async () => {
        const on = !seen.has(key)
        await api(`/me/episodes/${encodeURIComponent(t.id)}/${s.number}/${e.number}`, { method: on ? 'PUT' : 'DELETE', cache: false })
        on ? seen.add(key) : seen.delete(key)
        row.classList.toggle('seen', on)
      }, 'ep-seen')
      seenBtn.title = 'Mark as watched'
      const href = watchHref(t.id, s.number, e.number)
      row = el('div', { class: `ep${seen.has(key) ? ' seen' : ''}` },
        el('a', { class: 'ep-thumb', href, 'aria-label': `Play episode ${e.number}` },
          e.thumbnail ? el('img', { src: e.thumbnail, alt: '', loading: 'lazy' }) : el('span', { text: String(e.number) }),
          el('i', { class: 'ep-play', text: '▶' })),
        el('a', { class: 'ep-text', href },
          el('strong', { text: `${e.number}. ${e.name || `Episode ${e.number}`}` }),
          el('small', { text: [epLabel(s.number, e.number), e.aired].filter(Boolean).join(' · ') }),
          e.overview ? el('p', { text: e.overview }) : null),
        seenBtn)
      wrap.append(row)
    }
    shown += PAGE
    more.hidden = shown >= eps.length
  }
  more.addEventListener('click', add)
  add()
  return el('div', {}, wrap, more)
}

// ------------------------------------------------------------- person --

async function personPage(name) {
  setTitle(name)
  put(view, ...header(name), grid(skeletons(12)))
  const p = await api(`/person?name=${encodeURIComponent(name)}`)
  setTitle(p.name)
  const kind = personKind(p.jobs)
  let job = ''
  const box = el('div')
  const paint = () => box.replaceChildren(grid(p.titles.filter((c) => !job || (c.jobs || '').includes(job))
    .map((c) => card(c.title, { because: c.jobs }))))
  let jobs = null
  if (p.jobs?.length > 1) {
    jobs = el('div', { class: 'chips' }, ['', ...p.jobs].map((j) => el('button', { class: `chip${j === job ? ' on' : ''}`, type: 'button', text: j || 'All',
      onclick: (e) => {
        job = j
        jobs.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === e.currentTarget))
        paint()
      } })))
  }
  paint()
  put(view, 
    el('section', { class: 'person' },
      p.photo ? el('img', { class: 'person-photo', src: p.photo, alt: '' }) : el('div', { class: 'person-photo none', text: p.name.slice(0, 1) }),
      el('div', {},
        el('h1', { class: 'view-title', text: p.name }),
        el('p', { class: 'muted', text: [p.description, p.birth && `born ${p.birth}${p.birthPlace ? ` in ${p.birthPlace}` : ''}`, p.death && `died ${p.death}`].filter(Boolean).join(' · ') }),
        p.jobs?.length ? el('p', { class: 'muted', text: p.jobs.join(' · ') }) : null,
        p.bio ? el('p', { class: 'overview', text: p.bio }) : null,
        el('div', { class: 'actions' }, likeButtons(kind, p.id || p.name, p.name)))),
    el('h2', { class: 'section-title', text: `${p.titles.length} titles` }), jobs, box)
}

// ------------------------------------------------------------- studio --

async function studioPage(id) {
  put(view, ...header('Studio'), grid(skeletons(12)))
  const p = await api(`/studios/${encodeURIComponent(id)}`)
  setTitle(p.studio.name)
  const kind = p.titles[0]?.kind || 'movie'
  put(view,
    ...header(p.studio.name, `${p.titles.length} titles, best known first`),
    el('div', { class: 'actions' }, likeButtons('studio', attrValue(p.studio.id), p.studio.name),
      el('a', { class: 'btn btn-ghost btn-sm', href: `#/discover?${new URLSearchParams({ kind, studio: p.studio.id, sn: p.studio.name })}`, text: 'Filter these ›' })),
    grid(p.titles.map((t) => card(t))))
}

// ------------------------------------------------------------ keyword --

/** "Titles with X", like the app: a Wikidata subject / genre / setting and its movies and series. */
async function keywordPage(id) {
  put(view, ...header('Keyword'), grid(skeletons(12)))
  const p = await api(`/keywords/${encodeURIComponent(id)}`)
  const name = p.keyword.name
  setTitle(name)
  put(view,
    ...header(`Titles with “${name}”`, `${p.titles.length} movies and series, best known first`),
    el('div', { class: 'actions' }, likeButtons('keyword', attrValue(p.keyword.id), name),
      el('a', { class: 'btn btn-ghost btn-sm', href: `#/discover?${new URLSearchParams({ kind: 'movie', keyword: p.keyword.id, kn: name })}`, text: 'Filter these ›' })),
    p.titles.length ? grid(p.titles.map((t) => card(t))) : empty('No movie or series with this keyword yet.'))
}

// ------------------------------------------------------------- search --

async function searchPage(q) {
  setTitle(q)
  const input = document.querySelector('#search input')
  if (input && input.value !== q) input.value = q
  put(view, ...header(`Results for “${q}”`), grid(skeletons(12)))
  const r = await api(`/search?q=${encodeURIComponent(q)}`)
  const tabs = [['all', 'All'], ['movie', 'Movies'], ['series', 'Series'], ['anime', 'Anime'], ['people', 'People']]
    .filter(([k]) => k === 'all' || r[k]?.length)
  const box = el('div')
  const peopleList = (ps) => el('div', { class: 'people' }, ps.map((p) =>
    el('a', { class: 'person-hit', href: `#/person/${encodeURIComponent(p.name)}` },
      el('span', { class: 'avatar', text: p.name.slice(0, 1) }),
      el('span', {}, el('strong', { text: p.name }), el('small', { text: p.description || '' })))))
  const bar = el('div', { class: 'tabs', role: 'tablist' })
  const show = (k) => {
    bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === k))
    if (k === 'people') return box.replaceChildren(peopleList(r.people))
    if (k !== 'all') return box.replaceChildren(grid(r[k].map((t) => card(t))))
    const parts = [['movie', 'Movies'], ['series', 'Series'], ['anime', 'Anime']].filter(([x]) => r[x]?.length)
      .map(([x, label]) => el('section', { class: 'rail' }, el('h2', { text: label }), grid(r[x].slice(0, 12).map((t) => card(t)))))
    if (r.people?.length) parts.splice(1, 0, el('section', { class: 'rail' }, el('h2', { text: 'People' }), peopleList(r.people.slice(0, 6))))
    box.replaceChildren(...(parts.length ? parts : [empty('No match. Check the spelling, or try fewer words.')]))
  }
  bar.append(...tabs.map(([k, label]) => el('button', { type: 'button', 'data-k': k, text: label, onclick: () => show(k) })))
  const hint = el('p', { class: 'muted did-you-mean' })
  put(view, ...header(`Results for “${q}”`), hint, bar, box)
  show('all')
  // "Did you mean …?" like the mobile app: Wikipedia's spelling suggestion, asked only when the
  // results look thin (typos usually give few or no hits). Failure = no hint, nothing else.
  const hits = ['movie', 'series', 'anime', 'people'].reduce((n, k) => n + (r[k]?.length || 0), 0)
  if (hits < 6) {
    const s = await spellingSuggestion(q)
    if (s && location.hash === `#/search/${encodeURIComponent(q)}`) {
      hint.replaceChildren('Did you mean ', el('a', { href: `#/search/${encodeURIComponent(s)}`, text: s }), '?')
    }
  }
}

/** Wikipedia's search suggestion for [q] ("intersteler" → "interstellar"), or null. */
async function spellingSuggestion(q) {
  try {
    const u = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srinfo=suggestion&srlimit=1&format=json&origin=*&srsearch=' + encodeURIComponent(q)
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 5000)
    const res = await fetch(u, { signal: ctl.signal, credentials: 'omit' }).finally(() => clearTimeout(timer))
    if (!res.ok) return null
    const s = String((await res.json())?.query?.searchinfo?.suggestion || '').trim()
    return s && s.toLowerCase() !== q.trim().toLowerCase() ? s : null
  } catch {
    return null
  }
}

// ----------------------------------------------------------- discover --

async function discoverPage(params) {
  setTitle('Browse & filter')
  const genres = await api('/catalog/genres')
  const q = new URLSearchParams(params)
  const kind = ['movie', 'series', 'anime'].includes(q.get('kind')) ? q.get('kind') : 'movie'
  const chipState = new Map()
  for (const g of q.getAll('genre')) chipState.set(g, 1)
  for (const g of q.getAll('without')) chipState.set(g, -1)
  // Studio / person / keyword narrowing (AND), each { id, name } or absent; names ride along in the
  // URL (sn / kn) only to show the chosen chip.
  const narrow = {}
  if (q.get('studio')) narrow.studio = { id: q.get('studio'), name: q.get('sn') || 'Chosen studio' }
  if (q.get('person')) narrow.person = { id: q.get('person'), name: q.get('person') }
  if (q.get('keyword')) narrow.keyword = { id: q.get('keyword'), name: q.get('kn') || 'Chosen keyword' }

  const form = el('form', { class: 'filters' })
  const kindSel = el('select', { class: 'select', name: 'kind' }, ['movie', 'series', 'anime'].map((k) => el('option', { value: k, text: KIND[k] })))
  kindSel.value = kind
  const sortSel = el('select', { class: 'select', name: 'sort' },
    [['popularity', 'Most popular'], ['rating', 'Best rated'], ['newest', 'Newest'], ['oldest', 'Oldest'], ['title', 'A → Z']]
      .map(([v, l]) => el('option', { value: v, text: l })))
  sortSel.value = q.get('sort') || 'popularity'
  const num = (name, ph, min, max, step = 1) => el('input', { class: 'input', type: 'number', name, placeholder: ph, min, max, step, value: q.get(name) || null })
  const chips = el('div', { class: 'chips' }, (genres[kind] || []).map((g) => {
    const b = el('button', { type: 'button', class: 'chip', text: g, title: 'Click: include · again: exclude · again: clear' })
    const paint = () => {
      const s = chipState.get(g) || 0
      b.classList.toggle('on', s === 1)
      b.classList.toggle('off', s === -1)
    }
    b.addEventListener('click', () => {
      const s = chipState.get(g) || 0
      chipState.set(g, s === 0 ? 1 : s === 1 ? -1 : 0)
      paint()
    })
    paint()
    return b
  }))
  put(form,
    el('div', { class: 'filter-row' }, el('label', {}, 'Type', kindSel), el('label', {}, 'Sort', sortSel),
      el('label', {}, 'From', num('yearFrom', '1950', 1900, 2100)), el('label', {}, 'To', num('yearTo', String(new Date().getFullYear()), 1900, 2100)),
      el('label', {}, 'Min ★', num('minRating', '0', 0, 10, 0.5)),
      el('button', { class: 'btn btn-red', type: 'submit', text: 'Apply' })),
    el('p', { class: 'label', text: 'Genres — click to include, again to exclude' }), chips,
    el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'all', checked: q.get('all') === 'true' }), ' every chosen genre must match'),
    kind === 'anime' ? null : el('div', { class: 'filter-row pickers' },
      picker('Studio', 'e.g. Pixar', (s) => api(`/pick?type=studio&q=${encodeURIComponent(s)}`).then((r) => r.results), narrow, 'studio', 'sn'),
      picker('Person', 'actor, director…', (s) => api(`/people?q=${encodeURIComponent(s)}`).then((r) => r.results.map((p) => ({ id: p.name, ...p }))), narrow, 'person'),
      picker('Keyword', 'e.g. time travel', (s) => api(`/pick?type=keyword&q=${encodeURIComponent(s)}`).then((r) => r.results), narrow, 'keyword', 'kn')))
  kindSel.addEventListener('change', () => {
    location.hash = `#/discover?kind=${kindSel.value}`
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const n = new URLSearchParams()
    n.set('kind', kindSel.value)
    if (sortSel.value !== 'popularity') n.set('sort', sortSel.value)
    for (const f of ['yearFrom', 'yearTo', 'minRating']) {
      const v = form.elements[f].value
      if (v) n.set(f, v)
    }
    for (const [g, s] of chipState) if (s) n.append(s === 1 ? 'genre' : 'without', g)
    if (form.elements.all.checked) n.set('all', 'true')
    if (kindSel.value !== 'anime') {
      if (narrow.studio) {
        n.set('studio', narrow.studio.id)
        n.set('sn', narrow.studio.name)
      }
      if (narrow.person) n.set('person', narrow.person.id)
      if (narrow.keyword) {
        n.set('keyword', narrow.keyword.id)
        n.set('kn', narrow.keyword.name)
      }
    }
    location.hash = `#/discover?${n}`
  })

  const results = el('div', { class: 'grid' }, skeletons(18))
  const more = el('button', { class: 'btn btn-dark', type: 'button', text: 'Load more', hidden: true })
  put(view, ...header('Browse & filter'), form, results, el('div', { class: 'center' }, more))
  let page = 1
  const load = async () => {
    q.set('page', String(page))
    q.set('kind', kind)
    q.delete('sn')
    q.delete('kn')
    const r = await api(`/discover?${q}`)
    if (page === 1) results.replaceChildren()
    results.append(...r.results.map((t) => card(t)))
    if (page === 1 && !r.results.length) results.replaceChildren(empty('Nothing matches. Remove a filter.'))
    more.hidden = !r.more || page >= 5
  }
  more.addEventListener('click', async () => {
    more.disabled = true
    page++
    await load().catch((e) => flash(e.message))
    more.disabled = false
  })
  await load()
}

/**
 * A typeahead filter field: type ≥ 2 letters → hits from `search` → pick one → a removable chip.
 * The choice is kept in `into[key]` as { id, name } and applied with the form's Apply.
 */
function picker(label, placeholder, search, into, key) {
  const input = el('input', { class: 'input', type: 'search', placeholder, autocomplete: 'off', spellcheck: 'false', maxlength: 80, 'aria-label': label })
  const hits = el('div', { class: 'pick-hits', role: 'listbox', hidden: true })
  const chosen = el('span', { class: 'pick-chosen' })
  const paint = () => {
    const c = into[key]
    input.hidden = !!c
    chosen.replaceChildren(...(c ? [el('span', { class: 'chip on' }, c.name,
      el('button', { class: 'chip-x', type: 'button', 'aria-label': `Remove ${c.name}`, text: '×', onclick: () => {
        delete into[key]
        paint()
        input.focus()
      } }))] : []))
  }
  let timer = null
  let seq = 0
  input.addEventListener('input', () => {
    clearTimeout(timer)
    const text = input.value.trim()
    if (text.length < 2) {
      hits.hidden = true
      return
    }
    timer = setTimeout(async () => {
      const mine = ++seq
      const found = await search(text).catch(() => [])
      if (mine !== seq) return // a newer search is on its way
      hits.replaceChildren(...(found.length ? found.map((h) => {
        const b = el('button', { class: 'pick-hit', type: 'button', role: 'option' }, el('strong', { text: h.name }), h.description ? el('small', { text: h.description }) : null)
        // mousedown: runs before the input's blur hides the list
        b.addEventListener('mousedown', (e) => {
          e.preventDefault()
          into[key] = { id: h.id, name: h.name }
          input.value = ''
          hits.hidden = true
          paint()
        })
        return b
      }) : [el('p', { class: 'muted small', text: 'No match. Check the spelling.' })]))
      hits.hidden = false
    }, 300)
  })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault() // Enter picks the first hit instead of submitting a half-typed filter
      hits.querySelector('.pick-hit')?.dispatchEvent(new MouseEvent('mousedown'))
    } else if (e.key === 'Escape') hits.hidden = true
  })
  input.addEventListener('blur', () => setTimeout(() => (hits.hidden = true), 150))
  paint()
  return el('div', { class: 'pick' }, el('span', { class: 'pick-label', text: label }), el('div', { class: 'pick-box' }, chosen, input, hits))
}

// ------------------------------------------------------------- my list --

async function myList() {
  setTitle('My List')
  put(view, ...header('My List'), grid(skeletons(12)))
  await ready
  await refreshMarks()
  const progress = await api('/me/progress', { cache: false }).catch(() => ({ results: [] }))
  const block = (title, items, hint) => el('section', { class: 'rail' }, el('h2', {}, title, el('small', { text: String(items.length) })),
    items.length ? grid(items.map((t) => card(t))) : empty(hint || 'Empty.'))
  put(view, ...header('My List', 'Kept in this browser’s MovieRex session.'),
    progress.results.length ? el('section', { class: 'rail' }, el('h2', { text: 'Continue watching' }), grid(progress.results.map(progressCard))) : null,
    block('To watch', state.lists.watch, 'Add titles with ＋ My List.'), block('Liked', state.lists.like),
    block('Watched', state.lists.seen), block('Not for me', state.lists.dislike),
    el('p', { class: 'center' }, el('a', { class: 'btn btn-ghost btn-sm', href: '#/taste', text: 'What Rex learned about you ›' })))
}

// --------------------------------------------------------------- taste --

async function tastePage() {
  setTitle('What Rex learned')
  await ready
  const [t, genres] = await Promise.all([api('/me/taste', { cache: false }), api('/catalog/genres')])
  state.taste = t
  const kinds = el('div', { class: 'chips' }, ['movie', 'series', 'anime'].map((k) => toggle({ movie: 'Movies', series: 'Series', anime: 'Anime' }[k],
    () => state.taste.kinds.includes(k), async () => {
      const on = !state.taste.kinds.includes(k)
      const next = on ? [...state.taste.kinds, k] : state.taste.kinds.filter((x) => x !== k)
      if (!next.length) return flash('Keep at least one.')
      await saveTaste({ ...state.taste, kinds: next })
    }, 'chip')))
  const allGenres = [...new Set([...(genres.movie || []), ...(genres.anime || [])])].sort()
  const gchips = el('div', { class: 'chips' }, allGenres.map((g) => toggle(g, () => state.taste.genres.includes(g), async () => {
    const on = !state.taste.genres.includes(g)
    await saveTaste({ ...state.taste, genres: on ? [...state.taste.genres, g] : state.taste.genres.filter((x) => x !== g) })
  }, 'chip')))
  const groups = {}
  for (const a of state.taste.attrs) (groups[a.k] ||= []).push(a)
  const label = { genre: 'Genres', studio: 'Studios', keyword: 'Keywords', actor: 'Actors', director: 'Directors', writer: 'Writers',
    producer: 'Producers', composer: 'Composers', creator: 'Creators' }
  const attrs = Object.keys(groups).length
    ? Object.entries(groups).map(([k, items]) => el('div', { class: 'credit' }, el('p', { class: 'label', text: label[k] || k }),
      el('div', { class: 'chips' }, items.map((a) => {
        const chip = el('span', { class: `chip ${a.s > 0 ? 'on' : 'off'}` }, `${a.s > 0 ? '👍' : '👎'} ${a.l || a.v}`,
          el('button', { class: 'chip-x', type: 'button', 'aria-label': `Remove ${a.l || a.v}`, text: '×', onclick: async () => {
            await setAttr(a.k, a.v, a.l, 0)
            chip.remove()
          } }))
        return chip
      }))))
    : [empty('Nothing yet: like studios, people and keywords on title and person pages.')]
  put(view, ...header('What Rex learned', `From ${state.marks.like.size} liked titles and the choices below. Rex uses them for “For you”.`),
    el('h2', { class: 'section-title', text: 'I watch' }), kinds,
    el('h2', { class: 'section-title', text: 'Genres I like' }), gchips,
    el('h2', { class: 'section-title', text: 'Studios, people and keywords' }), ...attrs,
    el('p', { class: 'center' }, el('a', { class: 'btn btn-ghost btn-sm', href: '#/welcome', text: 'Redo the welcome steps' })))
}

// ----------------------------------------------------------- onboarding --

async function welcome() {
  setTitle('Welcome')
  await ready
  const genres = await api('/catalog/genres')
  const pick = { kinds: new Set(state.taste.kinds), genres: new Set(state.taste.genres) }
  let step = 0
  const box = el('div', { class: 'welcome' })
  const steps = [
    () => [el('h1', { class: 'view-title', text: 'What do you watch?' }), el('p', { class: 'muted', text: 'MovieRex shows these on Home and in For you. Do you like anime?' }),
      el('div', { class: 'big-choices' }, ['movie', 'series', 'anime'].map((k) => toggle(
        { movie: '🎬 Movies', series: '📺 Series', anime: '🌸 Anime' }[k], () => pick.kinds.has(k), async () => {
          pick.kinds.has(k) ? pick.kinds.delete(k) : pick.kinds.add(k)
        }, 'big-choice')))],
    () => [el('h1', { class: 'view-title', text: 'Genres you like' }), el('p', { class: 'muted', text: 'Pick a few, or skip.' }),
      el('div', { class: 'chips' }, [...new Set([...(pick.kinds.has('movie') || pick.kinds.has('series') ? genres.movie : []), ...(pick.kinds.has('anime') ? genres.anime : [])])]
        .map((g) => toggle(g, () => pick.genres.has(g), async () => {
          pick.genres.has(g) ? pick.genres.delete(g) : pick.genres.add(g)
        }, 'chip')))],
    () => {
      const g = el('div', { class: 'grid' }, skeletons(12))
      Promise.all([...pick.kinds].map((k) => api(`/catalog/${k}/${k === 'anime' ? 'popular' : 'top'}`).then((r) => r.results.slice(0, 12)).catch(() => [])))
        .then((ls) => g.replaceChildren(...ls.flat().map((t) => {
          const c = card(t, { href: '#' })
          c.classList.toggle('picked', state.marks.like.has(t.id))
          c.addEventListener('click', async (e) => {
            e.preventDefault()
            const on = !state.marks.like.has(t.id)
            await setMark('like', t.id, on).catch((x) => flash(x.message))
            c.classList.toggle('picked', state.marks.like.has(t.id))
          })
          return c
        })))
      return [el('h1', { class: 'view-title', text: 'Like a few titles' }), el('p', { class: 'muted', text: 'Click the ones you enjoyed. Rex learns from them.' }), g]
    },
  ]
  const nav = el('div', { class: 'actions welcome-nav' })
  const render = () => {
    box.replaceChildren(el('p', { class: 'step', text: `Step ${step + 1} of ${steps.length}` }), ...steps[step]())
    nav.replaceChildren(
      step
        ? el('button', { class: 'btn btn-ghost', type: 'button', text: '‹ Back', onclick: () => { step--; render() } })
        : el('a', { class: 'btn btn-ghost', href: '#/', text: 'Skip', onclick: () => localStorage.setItem('mrx.welcome', '1') }),
      el('button', { class: 'btn btn-red', type: 'button', text: step < steps.length - 1 ? 'Next ›' : 'Done', onclick: async () => {
        if (!pick.kinds.size) return flash('Pick at least one.')
        if (step < steps.length - 1) {
          step++
          return render()
        }
        try {
          await saveTaste({ ...state.taste, kinds: [...pick.kinds], genres: [...pick.genres], onboarded: true })
          localStorage.setItem('mrx.welcome', '1')
          location.hash = '#/'
        } catch (x) {
          flash(`Could not save (${x.message})`)
        }
      } }))
  }
  render()
  put(view, box, nav)
}

// ------------------------------------------------------------ settings --

const DEBRID_NAMES = { realdebrid: 'Real-Debrid', alldebrid: 'AllDebrid', premiumize: 'Premiumize', debridlink: 'Debrid-Link', torbox: 'TorBox', offcloud: 'Offcloud' }

async function settingsPage() {
  setTitle('Settings')
  await ready
  const [d, local] = await Promise.all([api('/me/debrid', { cache: false }), stremioServer({ fresh: true })])
  const service = el('select', { class: 'select', name: 'service' }, d.services.map((s) => el('option', { value: s, text: DEBRID_NAMES[s] || s })))
  if (d.service) service.value = d.service
  const key = el('input', { class: 'input', type: 'password', name: 'key', autocomplete: 'off', spellcheck: 'false',
    placeholder: d.service ? `saved key …${d.hint}` : 'API key / token', maxlength: 128 })

  // How videos play, at a glance: the user only acts when nothing gives direct streams.
  const row = (ok, title, text, ...extra) => el('div', { class: `how-row ${ok ? 'on' : ''}` },
    el('span', { class: 'how-dot', 'aria-hidden': 'true', text: ok ? '✓' : '•' }),
    el('div', {}, el('strong', { text: title }), el('p', { class: 'muted small', text }), ...extra))
  const localCheck = (() => {
    const i = el('input', { type: 'checkbox', checked: !!prefs.localServer })
    i.addEventListener('change', () => {
      savePrefs({ localServer: i.checked })
      settingsPage()
    })
    return el('label', { class: 'check' }, i, ' Use Stremio’s streaming server when it runs on this computer')
  })()
  const how = el('section', { class: 'card-form' }, el('h2', { text: 'How videos play' }),
    row(!!d.shared || !!d.service, 'Direct streams',
      d.service ? `Through your own ${DEBRID_NAMES[d.service] || d.service} account (key …${d.hint}).`
        : d.shared ? 'Ready — provided by MovieRex. Nothing to set up: press Play.'
          : 'Not offered by this MovieRex server. Free public-domain films still play directly.'),
    row(local, 'Torrents through Stremio',
      local ? 'Stremio is running on this computer: torrent sources play here, MKV included (HEVC / AC3 releases only where the browser decodes them).'
        : prefs.localServer ? 'Not found. Install the free Stremio app and keep it open: MovieRex streams torrents through its built-in server (127.0.0.1:11470).'
          : 'Off.',
      local ? null : el('div', { class: 'actions' },
        el('a', { class: 'btn btn-dark btn-sm', href: 'https://www.stremio.com/downloads', target: '_blank', rel: 'noopener', text: 'Get Stremio' }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Check again', onclick: () => settingsPage() })),
      localCheck),
    row(false, 'P2P in the browser (WebTorrent)', 'Last resort: MP4 / WebM only, and only when other browsers share the file.',
      (() => {
        const i = el('input', { type: 'checkbox', checked: !!prefs.p2p })
        i.addEventListener('change', () => savePrefs({ p2p: i.checked }))
        return el('label', { class: 'check' }, i, ' Show P2P sources')
      })()))

  const form = el('form', {},
    el('p', { class: 'muted', text: 'Only if you have a debrid account (Real-Debrid, AllDebrid…) and want MovieRex to use it instead. The key is stored encrypted on the MovieRex server and never shown again.' }),
    el('div', { class: 'filter-row' }, el('label', {}, 'Service', service), el('label', { class: 'grow' }, 'API key', key),
      el('button', { class: 'btn btn-red', type: 'submit', text: 'Save' }),
      d.service ? el('button', { class: 'btn btn-ghost', type: 'button', text: 'Remove', onclick: async () => {
        await api('/me/debrid', { method: 'DELETE', cache: false })
        flash('Debrid account removed')
        settingsPage()
      } }) : null))
  const advanced = el('details', { class: 'card-form advanced', open: !!d.service },
    el('summary', { text: 'Advanced: use my own debrid account' }), form)
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!key.value.trim()) return flash('Paste the API key first.')
    try {
      const r = await api('/me/debrid', { method: 'PUT', body: { service: service.value, key: key.value.trim() }, cache: false })
      key.value = ''
      flash(`Saved: ${DEBRID_NAMES[r.service]} …${r.hint}`)
      settingsPage()
    } catch (x) {
      flash(x.message)
    }
  })

  const langs = [['eng', 'English'], ['ara', 'Arabic'], ['fre', 'French'], ['spa', 'Spanish'], ['ger', 'German'], ['ita', 'Italian'],
    ['por', 'Portuguese'], ['tur', 'Turkish'], ['rus', 'Russian'], ['dut', 'Dutch'], ['pol', 'Polish'], ['jpn', 'Japanese']]
  const lang = el('select', { class: 'select' }, langs.map(([v, l]) => el('option', { value: v, text: l })))
  lang.value = prefs.subLang
  lang.addEventListener('change', () => savePrefs({ subLang: lang.value }))
  const check = (k, text) => {
    const i = el('input', { type: 'checkbox', checked: !!prefs[k] })
    i.addEventListener('change', () => savePrefs({ [k]: i.checked }))
    return el('label', { class: 'check' }, i, ` ${text}`)
  }
  put(view, ...header('Settings'), how,
    el('section', { class: 'card-form' }, el('h2', { text: 'Player' }),
      el('div', { class: 'filter-row' }, el('label', {}, 'Subtitle language', lang)),
      check('autoSubs', 'Load the best subtitle in my language when a video starts'),
      check('autoNext', 'Play the next episode automatically')),
    advanced,
    el('section', { class: 'card-form' }, el('h2', { text: 'Your data' }),
      el('p', { class: 'muted', text: 'Likes, My List, progress and taste live in an anonymous session tied to this browser (a cookie).' }),
      el('div', { class: 'actions' },
        el('a', { class: 'btn btn-ghost btn-sm', href: '#/taste', text: 'What Rex learned' }),
        el('a', { class: 'btn btn-ghost btn-sm', href: '/', text: 'Get the Android app' }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Forget me (delete everything)', onclick: forgetMe }))))
}

async function forgetMe() {
  if (!confirm('Delete your likes, list, progress, taste and debrid key from MovieRex?')) return
  await api('/session', { method: 'DELETE', cache: false })
  localStorage.removeItem('mrx.welcome')
  location.hash = '#/'
  location.reload()
}

// ---------------------------------------------------------------- router --

let leave = null

async function route() {
  const raw = location.hash.replace(/^#\/?/, '')
  const [pathPart, query = ''] = raw.split('?')
  const [page, ...rest] = pathPart.split('/').map((x) => decodeURIComponent(x))
  const arg = rest.join('/')
  if (leave) {
    const l = leave
    leave = null
    try {
      await l()
    } catch {
      // the player is gone anyway
    }
  }
  document.body.classList.toggle('watching', page === 'watch')
  document.body.classList.remove('search-on')
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (page || 'home')))
  window.scrollTo(0, 0)
  try {
    if (page === 'title' && arg) await titlePage(arg)
    else if (page === 'watch' && rest[0]) {
      const { watchPage } = await import('./player.js')
      leave = await watchPage(view, rest[0], rest[1] ? Number(rest[1]) : null, rest[2] ? Number(rest[2]) : null)
    } else if (page === 'person' && arg) await personPage(arg)
    else if (page === 'studio' && arg) await studioPage(arg)
    else if (page === 'keyword' && arg) await keywordPage(arg)
    else if (page === 'search' && arg) await searchPage(arg)
    else if (page === 'discover') await discoverPage(query)
    else if (page === 'list') await myList()
    else if (page === 'taste') await tastePage()
    else if (page === 'welcome') await welcome()
    else if (page === 'settings') await settingsPage()
    else if (['movies', 'series', 'anime'].includes(page)) await home({ movies: 'movie', series: 'series', anime: 'anime' }[page])
    else await home()
  } catch (e) {
    // People come from Wikidata, which is often slow or rate-limited: say so instead of "HTTP 502".
    const slowPeople = page === 'person' && /HTTP 50[234]|timed? ?out|unavailable/i.test(e.message)
    const why = slowPeople ? 'The people source (Wikidata) is slow or busy right now. Wait a few seconds and retry.' : e.message
    put(view, el('div', { class: 'error-box' }, el('h2', { text: 'Could not load this page' }), el('p', { class: 'muted', text: why }),
      el('button', { class: 'btn btn-red', type: 'button', text: 'Retry', onclick: route })))
  }
}

const searchForm = document.getElementById('search')
searchForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const q = new FormData(e.target).get('q').trim()
  if (q.length >= 2) location.hash = `#/search/${encodeURIComponent(q)}`
})
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && !document.body.classList.contains('watching')) {
    e.preventDefault()
    searchForm.querySelector('input').focus()
  }
})
document.getElementById('search-open')?.addEventListener('click', () => {
  document.body.classList.toggle('search-on')
  searchForm.querySelector('input').focus()
})
window.addEventListener('scroll', () => document.querySelector('.nav').classList.toggle('scrolled', window.scrollY > 10), { passive: true })
window.addEventListener('hashchange', route)
route()
