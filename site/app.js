// Nav background on scroll
const nav = document.getElementById('nav')
const onScroll = () => nav.classList.toggle('solid', window.scrollY > 40)
window.addEventListener('scroll', onScroll, { passive: true })
onScroll()

document.getElementById('year').textContent = new Date().getFullYear()

// Showcase row — illustrative titles rendered as gradient "posters"
const titles = [
  ['Neon Harbor', 'Thriller · 2h 4m', '#1a2a6c', '#b21f1f', 'NEW'],
  ['The Last Orchard', 'Drama · 1h 52m', '#134e5e', '#71b280'],
  ['Midnight Circuit', 'Sci-Fi · 2h 11m', '#0f0c29', '#7a2bd8', 'TOP 10'],
  ['Copper Sky', 'Western · 1h 47m', '#7b4397', '#dc6a24'],
  ['Hollow Tide', 'Horror · 1h 38m', '#000000', '#434343', 'NEW'],
  ['Paper Kings', 'Comedy · 1h 41m', '#f7971e', '#d4145a'],
  ['Glass Atlas', 'Adventure · 2h 20m', '#2193b0', '#1c2a4a'],
  ['Silent Ember', 'Romance · 1h 56m', '#cc2b5e', '#753a88'],
  ['Iron Meridian', 'Action · 2h 08m', '#232526', '#e50914', 'TOP 10'],
  ['Wild Static', 'Documentary · 1h 30m', '#3a6186', '#89253e'],
]
const row = document.getElementById('trending')
row.innerHTML = titles
  .map(([name, info, a, b, badge], i) => `
    <article class="poster" style="background: linear-gradient(155deg, ${a}, ${b})">
      ${i < 5 ? `<span class="rank">${i + 1}</span>` : ''}
      ${badge ? `<span class="badge">${badge}</span>` : ''}
      <h4>${name}</h4>
      <small>${info}</small>
    </article>`)
  .join('')

// APK availability + size (written by scripts/build.mjs at deploy time)
fetch('/apk.json', { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : { available: false }))
  .catch(() => ({ available: false }))
  .then((info) => {
    const meta = document.querySelector('.js-apk-meta')
    if (!info.available) {
      document.querySelectorAll('.js-download').forEach((b) => {
        b.classList.add('disabled')
        b.removeAttribute('href')
        b.setAttribute('aria-disabled', 'true')
      })
      document.querySelectorAll('.js-download-label').forEach((l) => (l.textContent = 'Coming soon'))
      meta.textContent = 'The Android download will be available shortly.'
      return
    }
    const mb = (info.sizeBytes / 1048576).toFixed(1)
    const date = new Date(info.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    document.querySelectorAll('.js-download-label').forEach((l) => (l.textContent = `Download APK · ${mb} MB`))
    meta.textContent = `Free · Android 7.0+ · Updated ${date}`
    // Second format: the x86_64 APK for emulators (discreet link, only when it was published)
    const emu = (info.variants || []).find((v) => v.abi === 'x86_64')
    const emuRow = document.querySelector('.js-apk-emulator')
    if (emu && emuRow) {
      const link = emuRow.querySelector('.js-emulator-link')
      link.href = emu.url
      link.textContent = `Emulator build (x86_64) · ${(emu.sizeBytes / 1048576).toFixed(1)} MB`
      emuRow.hidden = false
    }
    // Third format: the armeabi-v7a APK for 32-bit TV boxes (discreet link, only when published)
    const tv = (info.variants || []).find((v) => v.abi === 'armeabi-v7a')
    const tvRow = document.querySelector('.js-apk-tv')
    if (tv && tvRow) {
      const link = tvRow.querySelector('.js-tv-link')
      link.href = tv.url
      link.textContent = `TV build (32-bit) · ${(tv.sizeBytes / 1048576).toFixed(1)} MB`
      tvRow.hidden = false
    }
  })

// Windows desktop build (written by scripts/build.mjs): a small link, only when published
fetch('/desktop.json', { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : { available: false }))
  .catch(() => ({ available: false }))
  .then((d) => {
    const rowEl = document.querySelector('.js-desktop')
    if (!rowEl || !d.available) return
    const link = rowEl.querySelector('.js-desktop-link')
    link.href = d.url
    link.textContent = `MovieRex for Windows · ${(d.sizeBytes / 1048576).toFixed(1)} MB`
    rowEl.hidden = false
  })
