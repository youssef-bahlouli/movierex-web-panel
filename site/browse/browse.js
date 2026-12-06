// MovieRex web client. Talks to the MovieRex backend through /api (a same-origin proxy: Netlify
// in production, scripts/dev.mjs locally), so the session cookie is first-party, HttpOnly, and
// never visible to this script. Nothing secret lives here: no API key, no Rex logic.
//
// Light on purpose: no framework, rails load only when scrolled near, images are lazy, and
// shared reads are cached in memory for the page's life (the backend + CDN cache them too).

const API = '/api/v1'
const view = document.getElementById('view')
const statusBox = document.getElementById('status')
const cardTpl = document.getElementById('tpl-card')

// ------------------------------------------------------------------ api --

const memo = new Map()

async function api(path, { method = 'GET', cache = method === 'GET' } = {}) {
  if (cache && memo.has(path)) return memo.get(path)
  const p = (async () => {
    const res = await fetch(API + path, {
      method,
      credentials: 'same-origin',
      // CSRF: the backend refuses writes without this header.
      headers: method === 'GET' ? {} : { 'X-MovieRex': '1' },
    })
    if (res.status === 204) return null
    const body = await res.json().catch(() => null)
    if (!res.ok) throw new Error((body && body.detail) || `HTTP ${res.status}`)
    return body
  })()
  if (cache) {
    memo.set(path, p)
    p.catch(() => memo.delete(path))
  }
  return p
}

// The session (cookie set by the backend on first visit) and the marks, loaded once.
let marks = { like: new Set(), dislike: new Set(), watch: new Set() }
const ready = (async () => {
  await api('/session', { cache: false })
  await refreshMarks()
})().catch((e) => flash(`The MovieRex service is not reachable (${e.message}).`, true))

async function refreshMarks() {
  const m = await api('/me/marks', { cache: false })
  marks = Object.fromEntries(['like', 'dislike', 'watch'].map((k) => [k, new Set((m[k] || []).map((t) => t.id))]))
  return m
}

async function setMark(kind, id, on) {
  await api(`/me/marks/${kind}/${encodeURIComponent(id)}`, { method: on ? 'PUT' : 'DELETE', cache: false })
  if (on) {
    marks[kind].add(id)
    if (kind === 'like') marks.dislike.delete(id)
    if (kind === 'dislike') marks.like.delete(id)
  } else {
    marks[kind].delete(id)
  }
}

// --------------------------------------------------------------- helpers --

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k === 'class') n.className = v
    else if (k === 'text') n.textContent = v
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
    else n.setAttribute(k, v)
  }
  for (const k of kids.flat()) if (k != null) n.append(k)
  return n
}

let flashTimer
function flash(msg, sticky = false) {
  statusBox.textContent = msg
  statusBox.hidden = false
  clearTimeout(flashTimer)
  if (!sticky) flashTimer = setTimeout(() => (statusBox.hidden = true), 3500)
}

const KIND = { movie: 'Movie', series: 'Series', anime: 'Anime' }

function card(t, extra = {}) {
  const c = cardTpl.content.firstElementChild.cloneNode(true)
  c.href = `#/title/${t.id}`
  const img = c.querySelector('img')
  if (t.poster) img.src = t.poster
  img.alt = t.name
  c.querySelector('.card-name').textContent = t.name
  c.querySelector('.card-sub').textContent = [KIND[t.kind], t.year, extra.because].filter(Boolean).join(' · ')
  if (extra.match) {
    const m = c.querySelector('.card-match')
    m.textContent = `${extra.match}% match`
    m.hidden = false
  }
  return c
}

function skeletons(n) {
  return Array.from({ length: n }, () => el('div', { class: 'skeleton' }))
}

function becauseText(b) {
  if (!b) return null
  if (b.type === 'studio') return `by ${b.label}`
  if (b.type === 'genre') return b.label
  return null
}

/** A rail that loads when it comes near the screen (saves calls on long pages). */
function rail(title, load, note) {
  const row = el('div', { class: 'rail-row' }, skeletons(8))
  const sec = el('section', { class: 'rail' }, el('h2', { text: title }, note ? el('small', { text: note }) : null), row)
  const io = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return
    io.disconnect()
    try {
      const items = await load()
      row.replaceChildren(...(items.length ? items : [el('p', { class: 'empty', text: 'Nothing here yet.' })]))
    } catch (e) {
      row.replaceChildren(el('p', { class: 'empty', text: `Could not load (${e.message}).` }))
    }
  }, { rootMargin: '400px' })
  io.observe(sec)
  return sec
}

const list = (kind, name, genre) => async () =>
  (await api(`/catalog/${kind}/${name}${genre ? `?genre=${encodeURIComponent(genre)}` : ''}`)).results.map((t) => card(t))

// ------------------------------------------------------------------ views --

async function home() {
  document.title = 'MovieRex — Browse'
  const hero = el('section', { class: 'b-hero' })
  const forYou = rail('For you', async () => {
    await ready
    const r = await api('/rex', { cache: false })
    fillHero(hero, r.results[0])
    forYou.querySelector('small').textContent = r.personal
      ? `from ${r.basedOn} title${r.basedOn > 1 ? 's' : ''} you liked`
      : 'like a few titles to make it yours'
    return r.results.map((p) => card(p.title, { match: r.personal ? p.match : null, because: becauseText(p.because) }))
  }, ' ')
  view.replaceChildren(
    hero,
    forYou,
    rail('Trending movies', list('movie', 'top')),
    rail('Popular series', list('series', 'top')),
    rail('Trending anime', list('anime', 'trending')),
    rail('Best rated movies', list('movie', 'imdbRating')),
    rail('Best rated series', list('series', 'imdbRating')),
    rail('Top anime', list('anime', 'top')),
  )
}

function fillHero(hero, pick) {
  if (!pick) return hero.remove()
  const t = pick.title
  if (t.backdrop) hero.style.backgroundImage = `url("${encodeURI(t.backdrop)}")`
  hero.replaceChildren(el('div', { class: 'b-hero-inner' },
    el('h1', { text: t.name }),
    el('p', { text: [KIND[t.kind], t.year, t.rating ? `★ ${t.rating}` : null].filter(Boolean).join(' · ') }),
    el('a', { class: 'btn btn-red', href: `#/title/${t.id}`, text: 'More info' })))
}

async function titlePage(id) {
  view.replaceChildren(el('div', { class: 'title-page' }, el('div', { class: 'skeleton' }), el('div')))
  const [t] = await Promise.all([api(`/titles/${encodeURIComponent(id)}`), ready])
  document.title = `${t.name} — MovieRex`

  const btn = (kind, label) => {
    const b = el('button', { class: `btn btn-dark${marks[kind].has(t.id) ? ' on' : ''}`, type: 'button', text: label })
    b.addEventListener('click', async () => {
      const on = !marks[kind].has(t.id)
      b.disabled = true
      try {
        await setMark(kind, t.id, on)
        actions.querySelectorAll('button').forEach((x) => x.classList.toggle('on', marks[x.dataset.k].has(t.id)))
        flash(on ? `${label}: saved` : `${label}: removed`)
      } catch (e) {
        flash(`Could not save (${e.message})`)
      } finally {
        b.disabled = false
      }
    })
    b.dataset.k = kind
    return b
  }
  const actions = el('div', { class: 'actions' }, btn('like', '👍 Like'), btn('dislike', '👎 Not for me'), btn('watch', '＋ My List'),
    t.trailer ? el('a', { class: 'btn btn-ghost', href: `https://www.youtube.com/watch?v=${encodeURIComponent(t.trailer)}`, target: '_blank', rel: 'noopener', text: '▶ Trailer' }) : null)

  const studios = t.studios?.length
    ? [el('p', { class: 'label', text: 'Studios' }),
       el('div', { class: 'chips' }, t.studios.map((s) => el('a', { class: 'chip studio', href: `#/studio/${s.id}`, text: s.name })))]
    : []
  view.replaceChildren(el('div', { class: 'title-page' },
    t.poster ? el('img', { class: 'poster', src: t.poster, alt: t.name }) : el('div', { class: 'skeleton' }),
    el('div', {},
      el('h1', { text: t.name }),
      el('div', { class: 'facts' },
        el('span', { text: KIND[t.kind] }), t.year ? el('span', { text: String(t.year) }) : null,
        t.rating ? el('span', { class: 'rating', text: `★ ${t.rating}` }) : null,
        t.runtime ? el('span', { text: t.runtime }) : null,
        t.episodes ? el('span', { text: `${t.episodes} episodes` }) : null),
      t.genres?.length ? el('div', { class: 'chips' }, t.genres.map((g) => el('span', { class: 'chip', text: g }))) : null,
      t.overview ? el('p', { text: t.overview }) : null,
      actions,
      ...studios,
      t.directors?.length ? [el('p', { class: 'label', text: 'Directed by' }), el('p', { text: t.directors.join(', ') })] : null,
      t.cast?.length ? [el('p', { class: 'label', text: 'Cast' }), el('p', { text: t.cast.join(', ') })] : null)))
}

async function studioPage(id) {
  view.replaceChildren(el('h1', { class: 'view-title', text: 'Studio' }), el('div', { class: 'grid' }, skeletons(12)))
  const p = await api(`/studios/${encodeURIComponent(id)}`)
  document.title = `${p.studio.name} — MovieRex`
  view.replaceChildren(
    el('h1', { class: 'view-title', text: p.studio.name }),
    el('p', { class: 'view-sub', text: `${p.titles.length} titles, best known first` }),
    el('div', { class: 'grid' }, p.titles.map((t) => card(t))))
}

async function searchPage(q) {
  document.title = `${q} — MovieRex`
  view.replaceChildren(el('h1', { class: 'view-title', text: `Results for “${q}”` }), el('div', { class: 'grid' }, skeletons(12)))
  const r = await api(`/search?q=${encodeURIComponent(q)}`)
  const sections = [['movie', 'Movies'], ['series', 'Series'], ['anime', 'Anime']]
    .filter(([k]) => r[k]?.length)
    .map(([k, label]) => el('section', { class: 'rail' }, el('h2', { text: label }), el('div', { class: 'grid' }, r[k].map((t) => card(t)))))
  view.replaceChildren(el('h1', { class: 'view-title', text: `Results for “${q}”` }),
    ...(sections.length ? sections : [el('p', { class: 'empty', text: 'No match.' })]))
}

async function myList() {
  document.title = 'My List — MovieRex'
  await ready
  const m = await refreshMarks()
  const block = (title, items) => el('section', { class: 'rail' }, el('h2', { text: title }),
    items.length ? el('div', { class: 'grid' }, items.map((t) => card(t))) : el('p', { class: 'empty', text: 'Empty.' }))
  view.replaceChildren(el('h1', { class: 'view-title', text: 'My List' }),
    block('To watch', m.watch), block('Liked', m.like),
    el('p', { class: 'view-sub' }, el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Forget me (delete my likes)', onclick: forget })))
}

async function forget() {
  if (!confirm('Delete your likes, dislikes and list from MovieRex?')) return
  await api('/session', { method: 'DELETE', cache: false })
  location.hash = '#/'
  location.reload()
}

// ----------------------------------------------------------------- router --

async function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  const [page, ...rest] = h.split('/')
  const arg = rest.join('/')
  window.scrollTo(0, 0)
  try {
    if (page === 'title' && arg) await titlePage(arg)
    else if (page === 'studio' && arg) await studioPage(arg)
    else if (page === 'search' && arg) await searchPage(arg)
    else if (page === 'list') await myList()
    else await home()
  } catch (e) {
    view.replaceChildren(el('p', { class: 'empty', text: `Could not load this page (${e.message}).` }))
  }
}

document.getElementById('search').addEventListener('submit', (e) => {
  e.preventDefault()
  const q = new FormData(e.target).get('q').trim()
  if (q.length >= 2) location.hash = `#/search/${encodeURIComponent(q)}`
})
window.addEventListener('hashchange', route)
route()
