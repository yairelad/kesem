import { createReadStream, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4',
}
const HASHED = /-[A-Za-z0-9_-]{8}\.(js|css|woff2?|ttf)$/

const isFile = (path: string) => {
  try { return statSync(path).isFile() } catch { return false }
}

/** Serves the built site for hosts that run one container, without nginx in front. Mirrors nginx.conf. */
export function staticSite(dir: string) {
  const root = resolve(dir)
  const index = join(root, 'index.html')

  return (req: IncomingMessage, res: ServerResponse) => {
    let path = '/'
    try { path = decodeURIComponent((req.url ?? '/').split('?')[0]) } catch { /* malformed escape: serve the app */ }
    let file = join(root, path)
    if (!file.startsWith(root + sep) || path.includes('\0') || !isFile(file)) {
      if (path.startsWith('/assets/')) return void res.writeHead(404).end()
      file = index // SPA fallback, so /admin works on reload
    }
    const hashed = path.startsWith('/assets/') && HASHED.test(file)
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': statSync(file).size,
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
    if (req.method === 'HEAD') return void res.end()
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  }
}
