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
