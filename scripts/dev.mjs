// Local preview of the site + web client, with /api/* proxied to a local backend:
//
//   node scripts/dev.mjs                         -> http://localhost:8888  (API: http://localhost:48310/movierex, the opc-remote server)
//   MOVIEREX_API_URL=http://host:port/movierex node scripts/dev.mjs
//
// Same-origin like production (Netlify proxy), so the session cookie behaves the same.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const root = process.cwd()
execFileSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], {
  stdio: 'inherit',
  env: { ...process.env, MOVIEREX_API_URL: '' },
})
const dist = path.join(root, 'dist')
const api = new URL(process.env.MOVIEREX_API_URL || 'http://localhost:48310/movierex')
const port = Number(process.env.PORT || 8888)
// The /browse/* security headers of netlify.toml, so the CSP is the same as in production.
const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8')
const browseBlock = toml.split('[[headers]]').find((b) => /for\s*=\s*"\/browse\/\*"/.test(b)) || ''
const browseHeaders = Object.fromEntries([...browseBlock.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)]
  .filter(([, k]) => k !== 'for').map(([, k, v]) => [k, v]))
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.apk': 'application/vnd.android.package-archive' }

http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    const headers = { ...req.headers, host: api.host }
    const up = http.request({ host: api.hostname, port: api.port, method: req.method,
      path: api.pathname.replace(/\/+$/, '') + req.url.slice(4), headers }, (r) => {
      res.writeHead(r.statusCode, r.headers)
      r.pipe(res)
    })
    up.on('error', () => { res.writeHead(502, { 'content-type': 'application/json' }); res.end('{"detail":"backend down"}') })
    req.pipe(up)
    return
  }
  // Netlify Image CDN URLs (/.netlify/images?url=/img/x.png&...) -> the file itself.
  let u = new URL(req.url, 'http://x')
  let p = u.pathname === '/.netlify/images' ? u.searchParams.get('url') || '/' : u.pathname
  if (p.endsWith('/')) p += 'index.html'
  const file = path.join(dist, path.normalize(p).replace(/^[\\/]+/, ''))
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream',
    ...(p.startsWith('/browse/') ? browseHeaders : {}) })
  fs.createReadStream(file).pipe(res)
}).listen(port, () => console.log(`MovieRex site on http://localhost:${port}  (/browse/, API -> ${api.origin})`))
