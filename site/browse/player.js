// MovieRex web app — the watch page.
//
// Player: Artplayer.js (spec 2026-12-06: native .srt / .ass / .vtt, URL hot-swap, quality
// switcher). Sources come from the backend, best first:
//   1. direct HTTP — debrid links (`/play/go/<ref>`, a 302 to the file, bound to this session; the
//      server's shared account, so users set nothing up, or their own) and public-domain Internet
//      Archive files;
//   2. torrents (Torrentio, YTS, The Pirate Bay) — through Stremio's streaming server when it runs
//      on this computer (the spec's "local torrent-to-HTTP server": a direct HTTP stream again),
//      else a magnet played by WebTorrent in the browser (only MP4 / WebM, only with WebRTC peers).
// Subtitles: OpenSubtitles, converted SRT → WebVTT by the backend and served same-origin; or a
// local .srt / .vtt / .ass file (Blob URL, Artplayer reads it as is).
// Progress is saved to the session (Continue watching), episodes are marked seen at the end, and
// the next episode starts by itself (Settings).

import {
  API, api, ready, state, setMark, prefs, savePrefs, el, put, esc, flash, KIND, fmtSize, fmtTime, epLabel, watchHref, loadScript, empty,
  stremioServer, stremioUrl,
} from './core.js'

const ARTPLAYER = '/browse/vendor/artplayer-5.4.0.js'
const WEBTORRENT = '/browse/vendor/webtorrent-1.9.7.min.js'
const SAVE_EVERY_MS = 15000
const P2P_NO_PEER_MS = 30000
/** A torrent through Stremio that shows no picture after this long: suggest another source. */
const LOCAL_STALL_MS = 45000

const srcUrl = (s) => (s.src.startsWith('/') ? API + s.src : s.src)

/** Builds the watch page in `view`; returns the cleanup to run when leaving it. */
export async function watchPage(view, id, season, episode) {
  const loading = el('div', { class: 'player-loading', text: 'Loading the title…' })
  put(view, el('div', { class: 'watch' }, el('div', { class: 'player-wrap' }, loading)))
  await ready.catch(() => {})
  const t = await api(`/titles/${encodeURIComponent(id)}`)
  const isShow = t.kind !== 'movie'
  const seasons = isShow ? (await api(`/titles/${encodeURIComponent(id)}/seasons`).catch(() => ({ seasons: [] }))).seasons : []
  if (isShow && !episode) {
    const first = seasons.find((s) => s.number > 0) || seasons[0]
    location.replace(watchHref(id, first?.number ?? 1, 1))
    return () => {}
  }
  // Anime: each season is its own AniList title; its streams are asked by that id.
  const seasonEntry = seasons.find((s) => s.number === season)
  const playId = t.kind === 'anime' && seasonEntry?.titleId ? seasonEntry.titleId : id
  const epInfo = seasonEntry?.episodes?.find((e) => e.number === episode)
  const label = isShow ? `${epLabel(season, episode)}${epInfo?.name ? ` · ${epInfo.name}` : ''}` : [t.year, t.runtime].filter(Boolean).join(' · ')
  const next = isShow ? nextEpisode(seasons, season, episode, t) : null
  document.title = `${t.name}${isShow ? ` ${epLabel(season, episode)}` : ''} — MovieRex`

  loading.textContent = 'Looking for sources and subtitles… (a first lookup can take a few seconds)'
  const q = isShow ? `?season=${season ?? 1}&episode=${episode}` : ''
  const [streamsR, subsR, progressR, local] = await Promise.all([
    api(`/play/${encodeURIComponent(playId)}/streams${q}`, { cache: false }).catch((e) => ({ error: e.message, streams: [] })),
    api(`/subs/${encodeURIComponent(id)}${q}`).catch(() => ({ results: [] })),
    api('/me/progress', { cache: false }).catch(() => ({ results: [] })),
    stremioServer(),
  ])
  /** A torrent the local Stremio server can turn into a direct stream. */
  const viaLocal = (s) => local && s.kind === 'p2p' && !!s.infoHash
  const streams = streamsR.streams.filter((s) => s.kind === 'http' || prefs.p2p || viaLocal(s))
  const resume = progressR.results.find((p) => p.title.id === id && (!isShow || (p.season === season && p.episode === episode)))

  // ---------------------------------------------------------------- layout --
  const playerBox = el('div', { class: 'player' })
  const overlay = el('div', { class: 'player-overlay', hidden: true })
  const p2pStats = el('div', { class: 'p2p-stats', hidden: true })
  const sourceList = el('div', { class: 'source-list' })
  const subsBox = el('div', { class: 'subs-box' })
  const nextBtn = next ? el('a', { class: 'btn btn-ghost btn-sm', href: watchHref(id, next.season, next.episode), text: `Next: ${epLabel(next.season, next.episode)} ›` }) : null
  put(view, el('div', { class: 'watch' },
    el('div', { class: 'player-wrap' }, playerBox, overlay, p2pStats),
    el('div', { class: 'watch-bar' },
      el('a', { class: 'btn btn-ghost btn-sm', href: `#/title/${id}`, text: '‹ Back' }),
      el('div', { class: 'watch-title' }, el('strong', { text: t.name }), el('small', { text: [KIND[t.kind], label].filter(Boolean).join(' · ') })),
      nextBtn),
    el('div', { class: 'watch-grid' },
      el('section', { class: 'panel' }, el('h2', { text: 'Sources' }), sourcesNote(streamsR, local), sourceList),
      el('section', { class: 'panel' }, el('h2', { text: 'Subtitles' }), subsBox))))

  // ---------------------------------------------------------------- player --
  let art = null
  let current = null
  let wt = null // WebTorrent client
  let wtTimer = null
  let lastSave = 0
  let finished = false
  let upNextTimer = null
  let localTimer = null
  const tried = new Set()

  const progressBody = () => ({
    position: Math.floor(art?.currentTime || 0),
    duration: Math.floor(art?.duration || 0),
    ...(isShow ? { season: season ?? 1, episode } : {}),
  })
  const save = (keepalive = false) => {
    if (!art || !state.online) return
    const b = progressBody()
    if (!b.duration || b.position < 30) return
    lastSave = Date.now()
    fetch(`${API}/me/progress/${encodeURIComponent(id)}`, {
      method: 'PUT', credentials: 'same-origin', keepalive,
      headers: { 'X-MovieRex': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(b),
    }).catch(() => {})
  }

  async function ensureArt(url) {
    await loadScript(ARTPLAYER)
    if (art) return art
    const Artplayer = window.Artplayer
    const httpByQuality = qualityList(streams)
    art = new Artplayer({
      container: playerBox,
      url: url || '',
      poster: t.backdrop || t.poster || '',
      volume: prefs.volume,
      autoplay: true,
      autoSize: false,
      autoMini: false,
      setting: true,
      playbackRate: true,
      aspectRatio: true,
      flip: false,
      fullscreen: true,
      fullscreenWeb: true,
      pip: true,
      hotkey: true,
      mutex: true,
      backdrop: true,
      playsInline: true,
      lock: true,
      fastForward: true,
      autoPlayback: false, // resume points come from the server (all devices)
      subtitleOffset: true,
      miniProgressBar: true,
      theme: '#e50914',
      lang: 'en',
      moreVideoAttr: { preload: 'auto' },
      quality: httpByQuality.map((s, i) => ({ default: i === 0, html: esc(s.quality), url: srcUrl(s) })),
      subtitle: { escape: true, style: { 'font-size': '28px', 'text-shadow': '0 2px 4px #000, 0 0 2px #000' } },
      controls: next ? [{
        name: 'next', position: 'right', index: 15, tooltip: esc(`Next: ${epLabel(next.season, next.episode)}`),
        html: '<span class="art-next">⏭</span>', click: () => { location.hash = watchHref(id, next.season, next.episode) },
      }] : [],
    })
    art.on('ready', () => {
      if (resume && resume.position > 30 && (!resume.duration || resume.position < resume.duration * 0.95)) {
        art.seek = resume.position
        art.notice.show = `Resumed at ${fmtTime(resume.position)}`
      }
    })
    art.on('video:volumechange', () => savePrefs({ volume: art.volume }))
    art.on('video:timeupdate', () => {
      if (Date.now() - lastSave > SAVE_EVERY_MS && art.playing) save()
      if (!finished && art.duration > 60 && art.currentTime / art.duration > 0.95) markFinished()
    })
    art.on('video:pause', () => save())
    art.on('video:ended', () => {
      markFinished()
      if (next && prefs.autoNext) upNext()
    })
    art.on('error', () => onFail())
    return art
  }

  /**
   * Plays a source: direct HTTP or a torrent through the local server (switch the URL, keep the
   * time), else P2P (WebTorrent into the same video).
   */
  async function play(s) {
    stopP2P()
    current = s
    tried.add(s)
    paintSources()
    overlay.hidden = true
    if (s.kind === 'http' || viaLocal(s)) {
      clearTimeout(localTimer)
      if (viaLocal(s)) {
        flash('Starting the torrent in Stremio on this computer…')
        localTimer = setTimeout(() => {
          if (current === s && art && art.video.readyState < 3) {
            flash('No picture yet: Stremio is still looking for peers for this torrent. Wait, or pick another source below (more seeders start faster).', true)
          }
        }, LOCAL_STALL_MS)
      }
      const url = s.kind === 'http' ? srcUrl(s) : stremioUrl(s)
      const fresh = !art
      await ensureArt(url)
      if (!fresh) {
        const at = art.currentTime
        await art.switchUrl(url)
        if (at > 5) art.seek = at
      }
      if (s.warn?.length) art.notice.show = `May not play in every browser: ${s.warn.join(', ')}`
    } else {
      await playP2P(s)
    }
    loadSubtitleAuto()
  }

  function onFail() {
    const nextSource = streams.find((s) => playable(s) && !tried.has(s))
    if (nextSource) {
      flash('This source does not play here. Trying the next one…')
      play(nextSource).catch(() => {})
    } else {
      showOverlay('This video cannot play in this browser.', streamsR.debrid || local
        ? 'Try another source below (MP4 / x264 ones play best), or use the Android app.'
        : noDirectHint())
    }
  }

  /** Sources that start by themselves: direct HTTP, and torrents when the local server runs (not the hopeless ones). */
  function playable(s) {
    return s.kind === 'http' || (viaLocal(s) && s.plays !== 'unlikely')
  }

  function noDirectHint() {
    return 'Open the Stremio app on this computer (free, it streams torrents to the browser), or add a debrid account in Settings. P2P sources below work only when browser peers share the file.'
  }

  // ------------------------------------------------------------------- p2p --
  async function playP2P(s) {
    if (!/\.(mp4|m4v|webm)\b/i.test(s.release || '')) {
      return showOverlay('This P2P file cannot stream in a browser.', 'Browsers stream MP4 / WebM only (this is MKV / AVI). Pick an MP4 source, or open the Stremio app on this computer: it streams MKV torrents to the browser too.')
    }
    await ensureArt('')
    await loadScript(WEBTORRENT)
    const WebTorrent = window.WebTorrent
    if (!WebTorrent?.WEBRTC_SUPPORT) return showOverlay('This browser cannot do WebRTC P2P.', noDirectHint())
    wt = new WebTorrent({ maxConns: 40 })
    wt.on('error', (e) => showOverlay('P2P error', e.message || String(e)))
    p2pStats.hidden = false
    p2pStats.textContent = 'Looking for browser peers…'
    const started = Date.now()
    const torrent = wt.add(s.magnet, { announce: [] })
    wtTimer = setInterval(() => {
      if (!wt) return
      p2pStats.textContent = `P2P · ${torrent.numPeers} peer${torrent.numPeers === 1 ? '' : 's'} · ↓ ${fmtSize(torrent.downloadSpeed)}/s · ${(torrent.progress * 100).toFixed(1)}%`
      if (!torrent.numPeers && Date.now() - started > P2P_NO_PEER_MS && !torrent.ready) {
        clearInterval(wtTimer)
        showOverlay('No browser peer shares this file.', `WebTorrent can only reach peers that speak WebRTC; most public torrents have none. ${noDirectHint()}`)
      }
    }, 1000)
    torrent.on('ready', () => {
      const files = torrent.files.filter((f) => /\.(mp4|m4v|webm)$/i.test(f.name))
      const file = files.sort((a, b) => b.length - a.length)[0]
      if (!file) return showOverlay('No playable video in this torrent.', 'It has no MP4 / WebM file.')
      torrent.files.forEach((f) => f !== file && f.deselect())
      file.renderTo(art.video, { autoplay: true, controls: false }, (err) => {
        if (err) showOverlay('P2P playback failed', err.message || String(err))
      })
    })
  }

  function stopP2P() {
    clearInterval(wtTimer)
    p2pStats.hidden = true
    if (wt) {
      try {
        wt.destroy()
      } catch {
        // already closed
      }
      wt = null
    }
  }

  function showOverlay(title, text) {
    if (art) art.loading.show = false
    overlay.hidden = false
    overlay.replaceChildren(el('div', { class: 'overlay-card' }, el('strong', { text: title }), el('p', { text }),
      el('div', { class: 'actions' }, el('a', { class: 'btn btn-red btn-sm', href: '#/settings', text: 'Settings' }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Close', onclick: () => (overlay.hidden = true) }))))
  }

  // ------------------------------------------------------------- finishing --
  function markFinished() {
    if (finished) return
    finished = true
    save()
    if (isShow) api(`/me/episodes/${encodeURIComponent(id)}/${season ?? 1}/${episode}`, { method: 'PUT', cache: false }).catch(() => {})
    else if (!state.marks.seen.has(id)) setMark('seen', id, true).catch(() => {})
  }

  function upNext() {
    let n = 8
    const go = () => { location.hash = watchHref(id, next.season, next.episode) }
    const count = el('span', { text: String(n) })
    overlay.hidden = false
    overlay.replaceChildren(el('div', { class: 'overlay-card upnext' }, el('small', { text: 'Up next' }),
      el('strong', { text: `${epLabel(next.season, next.episode)}${next.name ? ` · ${next.name}` : ''}` }),
      el('p', {}, 'Starts in ', count, ' s'),
      el('div', { class: 'actions' }, el('button', { class: 'btn btn-white btn-sm', type: 'button', text: '▶ Play now', onclick: go }),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: 'Cancel', onclick: () => {
          clearInterval(upNextTimer)
          overlay.hidden = true
        } }))))
    upNextTimer = setInterval(() => {
      n--
      count.textContent = String(n)
      if (n <= 0) {
        clearInterval(upNextTimer)
        go()
      }
    }, 1000)
  }

  // --------------------------------------------------------------- sources --
  function paintSources() {
    if (!streams.length) {
      sourceList.replaceChildren(empty(streamsR.error ? `Could not look up sources (${streamsR.error}).` : 'No source found for this title.'))
      return
    }
    sourceList.replaceChildren(...streams.map((s) => {
      const badge = { likely: ['ok', 'Plays in browser'], maybe: ['maybe', 'May play'], unlikely: ['bad', 'Unlikely to play'] }[s.plays] || ['maybe', 'May play']
      const b = el('button', { class: `source${s === current ? ' on' : ''}`, type: 'button', title: s.release || s.name },
        el('span', { class: 'source-top' },
          el('span', { class: `tag ${viaLocal(s) ? 'http' : s.kind}`, text: s.kind === 'http' ? (s.provider?.startsWith('Internet Archive') ? 'Free' : 'Direct') : viaLocal(s) ? 'Stremio' : 'P2P' }),
          s.quality ? el('span', { class: 'tag q', text: s.quality }) : null,
          el('span', { class: `tag ${badge[0]}`, text: badge[1] }),
          s.cached === false ? el('span', { class: 'tag maybe', text: 'Not cached' }) : null),
        el('span', { class: 'source-name', text: s.release || s.name }),
        el('span', { class: 'source-meta', text: [s.provider, fmtSize(s.size), s.seeders != null ? `${s.seeders} seeders` : null, ...(s.warn || [])].filter(Boolean).join(' · ') }))
      b.addEventListener('click', () => play(s).catch((e) => flash(e.message)))
      return b
    }))
  }

  // ------------------------------------------------------------- subtitles --
  const subs = subsR.results
  const byLang = new Map()
  for (const s of subs) (byLang.get(s.lang) || byLang.set(s.lang, []).get(s.lang)).push(s)
  let subLang = byLang.has(prefs.subLang) ? prefs.subLang : [...byLang.keys()][0] || prefs.subLang
  let activeSub = null
  let autoLoaded = false

  /** Best subtitle of a language: closest release name to the playing source, then most downloaded. */
  function bestSub(lang) {
    const list = byLang.get(lang) || []
    const tokens = new Set(((current && (current.release || current.name)) || '').toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 1))
    const fit = (s) => s.release.toLowerCase().split(/[^a-z0-9]+/).filter((x) => tokens.has(x)).length
    return [...list].sort((a, b) => fit(b) - fit(a) || b.score - a.score)[0]
  }

  async function useSub(s, name) {
    await ensureArt(current?.kind === 'http' ? srcUrl(current) : current && viaLocal(current) ? stremioUrl(current) : '')
    activeSub = s
    const url = typeof s === 'string' ? s : `${API}/subs/file/${s.ref}.vtt`
    const type = typeof s === 'string' ? (name.split('.').pop() || 'srt').toLowerCase() : 'vtt'
    await art.subtitle.switch(url, { name: name || s.language, type })
    art.subtitle.show = true
    paintSubs()
  }

  function loadSubtitleAuto() {
    if (autoLoaded || !prefs.autoSubs) return
    autoLoaded = true
    const s = bestSub(subLang === prefs.subLang ? subLang : prefs.subLang)
    if (s) useSub(s).then(() => (art.notice.show = `Subtitles: ${s.language}`)).catch(() => {})
  }

  function paintSubs() {
    const langSel = el('select', { class: 'select', 'aria-label': 'Subtitle language' },
      [...byLang.entries()].sort((a, b) => a[1][0].language.localeCompare(b[1][0].language))
        .map(([code, l]) => el('option', { value: code, text: `${l[0].language} (${l.length})` })))
    langSel.value = subLang
    langSel.addEventListener('change', () => {
      subLang = langSel.value
      savePrefs({ subLang })
      paintSubs()
    })
    const best = bestSub(subLang)
    const items = (byLang.get(subLang) || []).slice(0, 40).map((s) => {
      const b = el('button', { class: `sub${s === activeSub ? ' on' : ''}`, type: 'button' },
        el('span', { text: s.release || s.language }), s === best ? el('span', { class: 'tag ok', text: 'Best match' }) : null)
      b.addEventListener('click', () => useSub(s).catch((e) => flash(e.message)))
      return b
    })
    const file = el('input', { type: 'file', accept: '.srt,.vtt,.ass,.ssa', hidden: true })
    file.addEventListener('change', () => {
      const f = file.files[0]
      if (!f) return
      const url = URL.createObjectURL(f)
      useSub(url, f.name).catch((e) => flash(e.message))
    })
    const offset = (d) => {
      if (!art) return
      art.subtitleOffset = d === 0 ? 0 : Math.round(((art.subtitleOffset || 0) + d) * 10) / 10
      art.notice.show = `Subtitle delay ${art.subtitleOffset > 0 ? '+' : ''}${art.subtitleOffset} s`
    }
    subsBox.replaceChildren(
      el('div', { class: 'sub-tools' },
        byLang.size ? langSel : el('span', { class: 'muted', text: t.kind === 'anime' ? 'No online subtitles for anime: load a file.' : 'No online subtitles found.' }),
        el('button', { class: 'btn btn-dark btn-sm', type: 'button', text: 'Load a file…', onclick: () => file.click() }), file,
        el('button', { class: 'btn btn-dark btn-sm', type: 'button', text: 'Off', onclick: () => {
          if (art) art.subtitle.show = false
          activeSub = null
          paintSubs()
        } })),
      el('div', { class: 'sub-tools' }, el('span', { class: 'muted', text: 'Sync' }),
        ...[[-1, '−1 s'], [-0.5, '−0.5'], [-0.1, '−0.1'], [0, 'Reset'], [0.1, '+0.1'], [0.5, '+0.5'], [1, '+1 s']]
          .map(([d, l]) => el('button', { class: 'btn btn-dark btn-xs', type: 'button', text: l, onclick: () => offset(d) }))),
      el('div', { class: 'sub-list' }, items))
  }

  paintSources()
  paintSubs()
  // Best first: a direct stream a browser surely decodes, then a torrent through the local server
  // (the backend's order already puts likely-to-play and well-seeded ones first), then any direct one.
  const first = streams.find((s) => s.kind === 'http' && s.plays !== 'unlikely')
    || streams.find((s) => viaLocal(s) && s.plays === 'likely')
    || streams.find((s) => playable(s))
  if (first) {
    await play(first).catch((e) => showOverlay('Could not start the video', e.message))
  } else {
    await ensureArt('')
    showOverlay(streams.length ? 'No direct source for this title.' : 'No source found.',
      streamsR.debrid
        ? 'The debrid service has nothing for it yet. Try another episode or later.'
        : noDirectHint())
  }

  const onUnload = () => save(true)
  window.addEventListener('pagehide', onUnload)
  return () => {
    window.removeEventListener('pagehide', onUnload)
    clearInterval(upNextTimer)
    clearTimeout(localTimer)
    save(true)
    stopP2P()
    if (art) {
      art.destroy(false)
      art = null
    }
  }
}

/** How this browser plays torrents right now, in one line. */
function sourcesNote(r, local) {
  if (r.debrid && !r.shared) return el('p', { class: 'ok small', text: `Direct streams via your debrid account (${r.debrid}).` })
  if (r.debrid) return el('p', { class: 'ok small', text: 'Direct streams ready — nothing to set up.' })
  if (local) return el('p', { class: 'ok small', text: 'Torrents play through the Stremio app on this computer.' })
  return el('p', { class: 'muted small' }, 'To play torrents here, open the free ',
    el('a', { href: 'https://www.stremio.com/downloads', class: 'link', target: '_blank', rel: 'noopener', text: 'Stremio app' }),
    ' on this computer (MovieRex uses its streaming server), or see ',
    el('a', { href: '#/settings', class: 'link', text: 'Settings' }), '.')
}

/** The best direct source of each quality, best quality first (Artplayer's quality switcher). */
function qualityList(streams) {
  const seen = new Set()
  const out = []
  for (const s of streams) {
    if (s.kind !== 'http' || !s.quality || seen.has(s.quality) || s.plays === 'unlikely') continue
    seen.add(s.quality)
    out.push(s)
  }
  const rank = { '4K': 0, '1080p': 1, '720p': 2, '480p': 3, SD: 4 }
  return out.sort((a, b) => (rank[a.quality] ?? 9) - (rank[b.quality] ?? 9)).length > 1 ? out : []
}

/** The episode after (season, episode): next in the season, else the first of the next season. */
function nextEpisode(seasons, season, episode, t) {
  const s = seasons.find((x) => x.number === season)
  const count = s ? (s.episodes?.length || s.episodeCount || 0) : t.episodes || 0
  if (episode < count) {
    return { season, episode: episode + 1, name: s?.episodes?.find((e) => e.number === episode + 1)?.name }
  }
  const later = seasons.filter((x) => x.number > (season ?? 0) && (x.episodes?.length || x.episodeCount)).sort((a, b) => a.number - b.number)[0]
  return later ? { season: later.number, episode: 1, name: later.episodes?.[0]?.name } : null
}
