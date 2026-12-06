// Assembles the static site into dist/ and publishes the APK from the repo root.
// Any *.apk in the repo root is served at the stable URL /movierex.apk.
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const out = path.join(root, 'dist')

fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(root, 'site'), out, { recursive: true })

const apks = fs
  .readdirSync(root)
  .filter((f) => f.toLowerCase().endsWith('.apk'))
  .map((f) => ({ f, stat: fs.statSync(path.join(root, f)) }))
  .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)

let info = { available: false }
if (apks.length) {
  const { f, stat } = apks[0]
  fs.copyFileSync(path.join(root, f), path.join(out, 'movierex.apk'))
  info = {
    available: true,
    originalName: f,
    sizeBytes: stat.size,
    updatedAt: new Date().toISOString(),
  }
  console.log(`Published ${f} (${(stat.size / 1048576).toFixed(1)} MB) as /movierex.apk`)
  if (apks.length > 1) console.warn(`Multiple APKs found; using ${f}. Remove the others to avoid confusion.`)
} else {
  console.warn('No .apk file found in the repo root — download button will show "coming soon".')
}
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
