// MovieRex web app — shared core: API client, session state, preferences and DOM helpers.
//
// Talks to the MovieRex backend through /api (a same-origin proxy: Netlify in production,
// scripts/dev.mjs locally), so the session cookie is first-party, HttpOnly, and never visible
// here. Nothing secret lives in the page: no API key, no Rex logic, and the user's debrid key is
// sent once to the backend and never read back.

export const API = '/api/v1'

// ------------------------------------------------------------------- api --

const memo = new Map()

/** GETs are cached for the page's life unless `cache: false`; writes send the CSRF header. */
export async function api(path, { method = 'GET', body, cache = method === 'GET' } = {}) {
  if (cache && memo.has(path)) return memo.get(path)
  const p = (async () => {
    const headers = method === 'GET' ? {} : { 'X-MovieRex': '1' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const res = await fetch(API + path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (res.status === 204) return null
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`)
    return data
  })()
  if (cache) {
    memo.set(path, p)
    p.catch(() => memo.delete(path))
  }
  return p
}

export function forget(prefix) {
  for (const k of memo.keys()) if (k.startsWith(prefix)) memo.delete(k)
}

// ----------------------------------------------------------------- state --

export const state = {
  marks: { like: new Set(), dislike: new Set(), watch: new Set(), seen: new Set() },
  lists: { like: [], dislike: [], watch: [], seen: [] },
  taste: { kinds: ['movie', 'series', 'anime'], genres: [], attrs: [], onboarded: false },
  online: false,
}

/** Session cookie (made by the backend on the first call), marks and taste — loaded once. */
export const ready = (async () => {
  await api('/session', { cache: false })
  state.online = true
  await Promise.all([refreshMarks(), refreshTaste()])
})()

export async function refreshMarks() {
  const m = await api('/me/marks', { cache: false })
  for (const k of Object.keys(state.marks)) {
    state.lists[k] = m[k] || []
    state.marks[k] = new Set(state.lists[k].map((t) => t.id))
  }
  return state.lists
}

export async function refreshTaste() {
  state.taste = await api('/me/taste', { cache: false })
  return state.taste
}

export async function setMark(kind, id, on) {
  await api(`/me/marks/${kind}/${encodeURIComponent(id)}`, { method: on ? 'PUT' : 'DELETE', cache: false })
  if (on) {
    state.marks[kind].add(id)
    if (kind === 'like') state.marks.dislike.delete(id)
    if (kind === 'dislike') state.marks.like.delete(id)
  } else {
    state.marks[kind].delete(id)
  }
  forget('/rex')
}

/** A liked (+1) / avoided (−1) attribute: genre, studio (`wd:Q…`), person (name), keyword (`wd:Q…`); 0 removes. */
export async function setAttr(k, v, l, s) {
  state.taste = await api('/me/taste/attr', { method: 'PUT', body: { k, v, l, s }, cache: false })
  forget('/rex')
  return state.taste
}

export function attrSign(k, v) {
  const a = state.taste.attrs.find((x) => x.k === k && x.v === v)
  return a ? a.s : 0
}

export async function saveTaste(t) {
  state.taste = await api('/me/taste', { method: 'PUT', body: t, cache: false })
  forget('/rex')
  return state.taste
}

// ----------------------------------------------------------- preferences --
// Small, non-secret choices of this browser.

const PREF_KEY = 'mrx.prefs'
const PREF_DEFAULTS = { subLang: 'eng', autoNext: true, autoSubs: true, p2p: true, localServer: true, volume: 0.9 }

export const prefs = {
  ...PREF_DEFAULTS,
  ...(() => {
    try {
      return JSON.parse(localStorage.getItem(PREF_KEY)) || {}
    } catch {
      return {}
    }
  })(),
}

export function savePrefs(patch) {
  Object.assign(prefs, patch)
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs))
  } catch {
    // private mode: keep them for this page only
  }
}

// ------------------------------------------------------ local stream server --
// Spec 2026-12-06 #2: a torrent becomes a direct HTTP stream through debrid *or a local
// torrent-to-HTTP server like Stremio's*. When the Stremio app runs on this computer, its server
// (127.0.0.1:11470) streams any torrent source — MKV included — with nothing to set up. Only the
// info-hash (and the magnet's trackers) go to it; it never talks to the MovieRex backend.
//
// Stremio's server sends CORS headers only to Stremio's own sites, so this page can never read
// its answers: the probe is a `no-cors` request (it only tells that something answers), and the
// stream URL is built without asking the server anything. A <video src> needs no CORS (Artplayer
// sets no crossorigin attribute); hls.js / HLS transcoding would, so it is not possible here.

export const STREMIO = 'http://127.0.0.1:11470'
let stremioProbe = null

/** True when the user allows it and Stremio's streaming server answers (checked once per page load). */
export function stremioServer({ fresh = false } = {}) {
  if (!prefs.localServer) return Promise.resolve(false)
  if (!stremioProbe || fresh) {
    stremioProbe = (async () => {
      const ctl = new AbortController()
      const timer = setTimeout(() => ctl.abort(), 1500)
      try {
        // Opaque answer = the server is there; a network error = nothing listens (or the
        // browser's local-network permission was refused).
        await fetch(`${STREMIO}/settings`, { mode: 'no-cors', signal: ctl.signal, credentials: 'omit', cache: 'no-store' })
        return true
      } catch {
        return false
      } finally {
        clearTimeout(timer)
      }
    })()
  }
  return stremioProbe
}

/**
 * The local HTTP URL of a torrent source (`infoHash`, `fileIdx`). Without a file index (YTS, The
 * Pirate Bay), `-1` makes the server pick the largest video file itself. The magnet's UDP / HTTP
 * trackers are passed as peer sources (with the DHT): the server's default is the DHT alone,
 * which finds peers slower.
 */
export function stremioUrl(s) {
  const hash = String(s.infoHash).toLowerCase()
  if (!/^[0-9a-f]{40}$/.test(hash)) throw new Error('Bad torrent id')
  const idx = Number.isInteger(s.fileIdx) && s.fileIdx >= 0 ? s.fileIdx : -1
  let trackers = []
  try {
    trackers = new URLSearchParams(String(s.magnet || '').replace(/^magnet:\?/i, '')).getAll('tr')
      .filter((t) => /^(udp|https?):\/\//i.test(t)).slice(0, 20)
  } catch {
    // no usable magnet: the DHT alone
  }
  const q = new URLSearchParams()
  if (trackers.length) {
    for (const t of trackers) q.append('tr', `tracker:${t}`)
    q.append('tr', `dht:${hash}`)
  }
  const qs = q.toString()
  return `${STREMIO}/${hash}/${idx}${qs ? `?${qs}` : ''}`
}

// ---------------------------------------------------------------- helpers --

export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k === 'class') n.className = v
    else if (k === 'text') n.textContent = v
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
    else if (v === true) n.setAttribute(k, '')
    else n.setAttribute(k, v)
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k)
  return n
}

/** replaceChildren without the empty parts (null / false would be printed as text). */
export function put(node, ...kids) {
  node.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false))
  return node
}

/** HTML-escaped text, for the few places a library takes an HTML string (Artplayer settings). */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

const statusBox = () => document.getElementById('status')
let flashTimer
export function flash(msg, sticky = false) {
  const box = statusBox()
  box.textContent = msg
  box.hidden = false
  box.classList.add('show')
  clearTimeout(flashTimer)
  if (!sticky) flashTimer = setTimeout(() => {
    box.classList.remove('show')
    setTimeout(() => (box.hidden = true), 250)
  }, 3200)
}

export const KIND = { movie: 'Movie', series: 'Series', anime: 'Anime' }

export function fmtSize(b) {
  if (!b) return ''
  const u = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let v = b
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 10 || i < 3 ? 0 : 1)} ${u[i]}`
}

export function fmtTime(s) {
  s = Math.max(0, Math.round(s || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`
}

export const epLabel = (s, e) => `S${String(s ?? 1).padStart(2, '0')}E${String(e).padStart(2, '0')}`

/** Route of the watch page. */
export function watchHref(id, season, episode) {
  return episode ? `#/watch/${id}/${season ?? 1}/${episode}` : `#/watch/${id}`
}

export function skeletons(n, cls = 'skeleton') {
  return Array.from({ length: n }, () => el('div', { class: cls }))
}

/** A poster card. extra: match %, because text, progress (0..1), href. */
export function card(t, extra = {}) {
  const sub = [KIND[t.kind], t.year, extra.because].filter(Boolean).join(' · ')
  const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' })
  // A missing poster (dead link) shows the title instead of a broken image.
  const fallback = () => img.replaceWith(el('span', { class: 'card-fallback', text: t.name }))
  if (t.poster) {
    img.src = t.poster
    img.addEventListener('error', fallback, { once: true })
  }
  return el('a', { class: 'card', href: extra.href || `#/title/${t.id}`, title: t.name },
    el('div', { class: 'card-art' },
      t.poster ? img : el('span', { class: 'card-fallback', text: t.name }),
      extra.match ? el('span', { class: 'card-match', text: `${extra.match}%` }) : null,
      t.rating ? el('span', { class: 'card-rating', text: `★ ${t.rating}` }) : null,
      state.marks.seen.has(t.id) ? el('span', { class: 'card-seen', text: '✓' }) : null,
      extra.progress != null ? el('span', { class: 'card-progress' }, el('i', { style: null })) : null),
    el('span', { class: 'card-name', text: t.name }),
    el('span', { class: 'card-sub', text: sub }))
}

/** Sets a progress bar's width (CSSOM, allowed by the CSP). */
export function setProgress(cardEl, ratio) {
  const i = cardEl.querySelector('.card-progress i')
  if (i) i.style.width = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`
}

/** A horizontal rail that loads when it comes near the screen (saves calls on long pages). */
export function rail(title, load, { note, href, hideEmpty = false } = {}) {
  const row = el('div', { class: 'rail-row' }, skeletons(8))
  const head = el('h2', {}, href ? el('a', { href, text: title }) : title, note ? el('small', { text: note }) : null,
    href ? el('a', { class: 'rail-more', href, text: 'See all ›' }) : null)
  const prev = el('button', { class: 'rail-nav prev', type: 'button', 'aria-label': 'Scroll left', text: '‹' })
  const next = el('button', { class: 'rail-nav next', type: 'button', 'aria-label': 'Scroll right', text: '›' })
  prev.addEventListener('click', () => row.scrollBy({ left: -row.clientWidth * 0.9, behavior: 'smooth' }))
  next.addEventListener('click', () => row.scrollBy({ left: row.clientWidth * 0.9, behavior: 'smooth' }))
  const sec = el('section', { class: 'rail' }, head, el('div', { class: 'rail-wrap' }, prev, row, next))
  const io = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return
    io.disconnect()
    try {
      const items = await load(sec)
      if (!items.length && hideEmpty) return sec.remove()
      row.replaceChildren(...(items.length ? items : [el('p', { class: 'empty', text: 'Nothing here yet.' })]))
    } catch (e) {
      if (hideEmpty) return sec.remove()
      row.replaceChildren(el('p', { class: 'empty', text: `Could not load (${e.message}).` }))
    }
  }, { rootMargin: '500px' })
  io.observe(sec)
  return sec
}

export function grid(items) {
  return el('div', { class: 'grid' }, items)
}

export function empty(text) {
  return el('p', { class: 'empty', text })
}

/** A toggle button bound to an async action; `on()` tells its state. */
export function toggle(label, on, act, cls = 'btn btn-dark') {
  const b = el('button', { class: cls, type: 'button', 'aria-pressed': String(!!on()) }, label)
  const paint = () => {
    b.classList.toggle('on', !!on())
    b.setAttribute('aria-pressed', String(!!on()))
  }
  paint()
  b.addEventListener('click', async () => {
    b.disabled = true
    try {
      await act()
    } catch (e) {
      flash(`Could not save (${e.message})`)
    } finally {
      b.disabled = false
      paint()
    }
  })
  b.repaint = paint
  return b
}

/** Loads a classic script once (the vendored player files); resolves when it ran. */
const scripts = new Map()
export function loadScript(src) {
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((resolve, reject) => {
      const s = el('script', { src, async: true })
      s.onload = resolve
      s.onerror = () => {
        scripts.delete(src)
        reject(new Error(`could not load ${src}`))
      }
      document.head.append(s)
    }))
  }
  return scripts.get(src)
}
