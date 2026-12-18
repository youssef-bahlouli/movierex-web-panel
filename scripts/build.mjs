// Assembles the static site into dist/ and publishes the two APK formats from the repo root
// (phone arm64 -> /movierex.apk, emulator x86_64 -> /movierex-emulator.apk; see below).
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const out = path.join(root, 'dist')

fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(root, 'site'), out, { recursive: true })

// ---- APKs: two formats, mapped by FILE NAME (never by date):
//   phone     MovieRex.apk           (fallback MovieRex-arm64-v8a.apk) -> /movierex.apk
//   emulator  MovieRex-emulator.apk  (fallback MovieRex-x86_64.apk)    -> /movierex-emulator.apk
// apk.json: variants[] + the legacy single-APK fields (available, originalName, sizeBytes,
// updatedAt), which always describe the PHONE APK (site/app.js and older readers use them).
const VARIANTS = [
  { abi: 'arm64-v8a', label: 'Phone (arm64)', url: '/movierex.apk', out: 'movierex.apk', names: ['movierex.apk', 'movierex-arm64-v8a.apk'] },
  { abi: 'x86_64', label: 'Emulator / PC (x86_64)', url: '/movierex-emulator.apk', out: 'movierex-emulator.apk', names: ['movierex-emulator.apk', 'movierex-x86_64.apk'] },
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
  const stat = fs.statSync(path.join(root, f))
  fs.copyFileSync(path.join(root, f), path.join(out, v.out))
  variants.push({ abi: v.abi, label: v.label, url: v.url, sizeBytes: stat.size, updatedAt: builtAt, originalName: f })
  console.log(`Published ${f} (${(stat.size / 1048576).toFixed(1)} MB) as ${v.url}`)
}
const ignored = apks.filter((f) => !used.has(f))
if (ignored.length) console.warn(`Ignored APK(s): ${ignored.join(', ')} (only the two formats are published).`)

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
