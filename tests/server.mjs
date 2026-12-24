// Static server that behaves like Vercel for this site: "/" is index.html, unknown paths 404.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".json": "application/json", ".css": "text/css" };
export function serve(root, port = 0) {
  const log = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || p.includes("/.git") || !fs.existsSync(f) || !fs.statSync(f).isFile()) { log.push([404, p]); res.statusCode = 404; return res.end("Not found"); }
    log.push([200, p]); res.setHeader("content-type", TYPES[path.extname(f)] || "application/octet-stream"); res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(port, "127.0.0.1", () => r({ srv, log, base: `http://127.0.0.1:${srv.address().port}` })));
}
