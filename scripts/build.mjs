// Assembles the static site into dist/ and publishes up to three APK formats from the repo root
// (phone arm64 -> /movierex.apk, emulator x86_64 -> /movierex-emulator.apk, TV box armeabi-v7a ->
// /movierex-tv.apk; see below).
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const root = process.cwd()
const out = path.join(root, 'dist')

fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(root, 'site'), out, { recursive: true })

// ---- Git LFS: hosts that clone without LFS (e.g. Homedroid) only get ~130-byte pointer files.
// realFile() returns the path of the real file: the root file itself, or, for a pointer, a copy
// downloaded from GitHub, checked against the pointer's sha256 and cached in .lfs-cache/.
// Returns null when the download fails, so a pointer is never published as an app.
const LFS_BASE = process.env.LFS_MEDIA_URL || 'https://media.githubusercontent.com/media/youssef-bahlouli/movierex-web-panel/main'
const cache = path.join(root, '.lfs-cache')
async function sha256(file) {
  const h = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) h.update(chunk)
  return h.digest('hex')
}
async function realFile(name) {
  const file = path.join(root, name)
  if (fs.statSync(file).size > 1024) return file
  const text = fs.readFileSync(file, 'utf8')
  if (!text.startsWith('version https://git-lfs')) return file
  const oid = text.match(/oid sha256:([0-9a-f]{64})/)?.[1]
  if (!oid) return null
  const cached = path.join(cache, oid)
  if (fs.existsSync(cached)) return cached
  const tmp = `${cached}.tmp`
  try {
    console.log(`${name} is a Git LFS pointer: downloading the real file...`)
    fs.mkdirSync(cache, { recursive: true })
    const res = await fetch(`${LFS_BASE}/${encodeURIComponent(name)}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmp))
    if ((await sha256(tmp)) !== oid) throw new Error('checksum mismatch (is this checkout up to date with main?)')
    fs.renameSync(tmp, cached)
    return cached
  } catch (e) {
    fs.rmSync(tmp, { force: true })
    console.warn(`${name}: LFS download failed (${e.message}). NOT published.`)
    return null
  }
}

// ---- APKs: up to three formats, mapped by FILE NAME (never by date):
//   phone     MovieRex.apk           (fallback MovieRex-arm64-v8a.apk) -> /movierex.apk
//   emulator  MovieRex-emulator.apk  (fallback MovieRex-x86_64.apk)    -> /movierex-emulator.apk
//   TV box    MovieRex-tv.apk        (fallback MovieRex-armeabi-v7a.apk) -> /movierex-tv.apk  (optional,
//             2026-12-22: cheap Android TV boxes with a 32-bit userland; site/app.js shows a small link)
// apk.json: variants[] + the legacy single-APK fields (available, originalName, sizeBytes,
// updatedAt), which always describe the PHONE APK (site/app.js and older readers use them).
const VARIANTS = [
  { abi: 'arm64-v8a', label: 'Phone (arm64)', url: '/movierex.apk', out: 'movierex.apk', names: ['movierex.apk', 'movierex-arm64-v8a.apk'] },
  { abi: 'x86_64', label: 'Emulator / PC (x86_64)', url: '/movierex-emulator.apk', out: 'movierex-emulator.apk', names: ['movierex-emulator.apk', 'movierex-x86_64.apk'] },
  { abi: 'armeabi-v7a', label: 'Android TV box (32-bit)', url: '/movierex-tv.apk', out: 'movierex-tv.apk', names: ['movierex-tv.apk', 'movierex-armeabi-v7a.apk'] },
]

const apks = fs.readdirSync(root).filter((f) => f.toLowerCase().endsWith('.apk'))
const byName = new Map(apks.map((f) => [f.toLowerCase(), f]))
const used = new Set()
const builtAt = new Date().toISOString()
const variants = []
for (const v of VARIANTS) {
  let f = v.names.map((n) => byName.get(n)).find(Boolean)
  // Legacy: a phone APK under another name (older uploads) is still published, with a warning.
  if (!f && v.abi === 'arm64-v8a') {
    const known = new Set(VARIANTS.flatMap((x) => x.names))
    const other = apks.filter((a) => !known.has(a.toLowerCase()))
    if (other.length) {
      f = other.sort((a, b) => fs.statSync(path.join(root, b)).mtimeMs - fs.statSync(path.join(root, a)).mtimeMs)[0]
      console.warn(`No MovieRex.apk: publishing ${f} as the phone APK (rename it to MovieRex.apk).`)
    }
  }
  if (!f) {
    console.warn(`No ${v.label} APK (${v.names.join(' / ')}) in the repo root.`)
    continue
  }
  used.add(f)
  const src = await realFile(f)
  if (!src) continue
  const stat = fs.statSync(src)
  fs.copyFileSync(src, path.join(out, v.out))
  variants.push({ abi: v.abi, label: v.label, url: v.url, sizeBytes: stat.size, updatedAt: builtAt, originalName: f })
  console.log(`Published ${f} (${(stat.size / 1048576).toFixed(1)} MB) as ${v.url}`)
}
const ignored = apks.filter((f) => !used.has(f))
if (ignored.length) console.warn(`Ignored APK(s): ${ignored.join(', ')} (only the known formats are published).`)

const phone = variants.find((v) => v.abi === 'arm64-v8a')
const info = phone
  ? { available: true, originalName: phone.originalName, sizeBytes: phone.sizeBytes, updatedAt: phone.updatedAt, variants }
  : { available: false, variants }
if (!phone) console.warn('No phone APK — the download button will show "coming soon".')
fs.writeFileSync(path.join(out, 'apk.json'), JSON.stringify(info, null, 2))

// ---- web client (site/browse/): /api/* is proxied to the MovieRex backend, so the backend's
// session cookie is first-party (same origin as the site). The backend URL comes from the
// Netlify environment variable MOVIEREX_API_URL = the opc-remote server + /movierex
// (e.g. https://opc-remote-production.up.railway.app/movierex).
const api = (process.env.MOVIEREX_API_URL || '').trim().replace(/\/+$/, '')
if (api) {
  if (!/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(api)) throw new Error(`MOVIEREX_API_URL must be https://host/movierex (got "${api}")`)
  fs.writeFileSync(path.join(out, '_redirects'), `/api/*  ${api}/:splat  200!\n`)
  console.log(`Web client: /api/* -> ${api}`)
} else {
  console.warn('MOVIEREX_API_URL not set: /browse will show "service not reachable".')
}

// ---- Windows desktop build (2026-12-21): optional, mapped by EXACT file name in the repo root:
//   MovieRex-windows.zip -> /movierex-windows.zip  (portable: unzip, run movierex.exe)
// dist/desktop.json = {available, platform, format, url, sizeBytes, updatedAt, originalName};
// site/app.js shows the "Windows" link only when available. Never mixed into apk.json.
const DESKTOP = { name: 'movierex-windows.zip', out: 'movierex-windows.zip', url: '/movierex-windows.zip' }
const zip = fs.readdirSync(root).find((f) => f.toLowerCase() === DESKTOP.name)
let desktop = { available: false }
if (zip) {
  const src = await realFile(zip)
  if (src) {
    const stat = fs.statSync(src)
    fs.copyFileSync(src, path.join(out, DESKTOP.out))
    desktop = { available: true, platform: 'windows-x64', format: 'zip', url: DESKTOP.url, sizeBytes: stat.size, updatedAt: builtAt, originalName: zip }
    console.log(`Published ${zip} (${(stat.size / 1048576).toFixed(1)} MB) as ${DESKTOP.url}`)
  }
} else {
  console.log('No MovieRex-windows.zip in the repo root: no Windows download (desktop.json available=false).')
}
fs.writeFileSync(path.join(out, 'desktop.json'), JSON.stringify(desktop, null, 2))
