// Static server that behaves like Vercel for this site: "/" is index.html, unknown paths 404.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".json": "application/json", ".css": "text/css" };
/* photos: "on" or "off" answers /photos.js with every switch set that way, whatever the file says. Left out: the file itself. */
export function serve(root, port = 0, photos = "") {
  const log = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || p.includes("/.git") || !fs.existsSync(f) || !fs.statSync(f).isFile()) { log.push([404, p]); res.statusCode = 404; return res.end("Not found"); }
    log.push([200, p]); res.setHeader("content-type", TYPES[path.extname(f)] || "application/octet-stream"); 
    if (photos && p === "/photos.js") return res.end(fs.readFileSync(f, "utf8").replace(/\b(adverts|guide): (true|false)/g, `$1: ${photos === "on"}`));
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(port, "127.0.0.1", () => r({ srv, log, base: `http://127.0.0.1:${srv.address().port}` })));
}
