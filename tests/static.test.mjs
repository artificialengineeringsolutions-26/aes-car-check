// Checks that need no browser. Run: node --test tests/
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const pages = ["index.html", "inspect.html", "app.html"];
const scripts = h => [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(m => ({ attrs: m[1], code: m[2] }));
const seedOf = h => JSON.parse(/id="seed" type="application\/json">([\s\S]*?)<\/script>/.exec(h)[1]);
const pngSize = f => { const b = fs.readFileSync(path.join(root, f)); assert.equal(b.toString("latin1", 1, 4), "PNG", f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("every script in every page parses", () => {
  for (const p of pages) for (const s of scripts(read(p))) {
    if (/src=/.test(s.attrs)) continue;
    if (/application\/json/.test(s.attrs)) JSON.parse(s.code); else new vm.Script(s.code, { filename: p });
  }
  for (const f of ["sw.js", "install.js", "prices.js", "reader.js", "repair.js", "repair-text.js", "repair-ui.js"]) new vm.Script(read(f), { filename: f });
});
test("each page has a title, a phone viewport, a language and no repeated id", () => {
  for (const p of pages) {
    const h = read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.match(h, /<title>[^<]{5,}<\/title>/, p); assert.match(h, /<meta name="viewport" content="width=device-width/, p); assert.match(h, /<html lang="en"/, p);
    const ids = [...h.matchAll(/\sid="([^"${}]+)"/g)].map(m => m[1]), twice = ids.filter((x, i) => ids.indexOf(x) !== i);
    assert.deepEqual([...new Set(twice)], [], p + " repeats an id");
  }
});
test("the car list is whole: 5,594 rows of 19 to 22 columns in the order inspect.html reads", () => {
  const seed = seedOf(read("index.html"));
  assert.equal(seed.length, 5594);
  const thisYear = new Date().getFullYear(), bad = [], slips = [];
  seed.forEach((r, i) => {
    const [y, mk, md, b, km, p, g, f, s, st, src, loc, url, img, fs_, ld, vin, , , , nt, fg] = r;
    if (r.length < 19 || r.length > 22) bad.push([i, "columns", r.length]);
    if (nt && !["wo", "el", "pj", "pm", "hd"].includes(nt[0])) bad.push([i, "advert warning", nt]); if (![undefined, null, 0, 1].includes(fg)) bad.push([i, "guessed fuel mark", fg]);
    if (!(Number.isInteger(y) && y >= 1980 && y <= thisYear + 1)) bad.push([i, "year", y]);
    if (typeof mk !== "string" || !mk || typeof md !== "string" || !md) bad.push([i, "make or model", mk, md]);
    if (!(typeof km === "number" && km >= 0)) bad.push([i, "km", km]); else if (km >= 7e5) slips.push([i + 1, km]);
    if (!(typeof p === "number" && p > 0 && p < 1e6)) bad.push([i, "price", p]);
    if (!["A", "M"].includes(g)) bad.push([i, "gearbox", g]);
    if (!["P", "D", "H", "E"].includes(f)) bad.push([i, "fuel", f]);
    if (!["p", "d", "a"].includes(s)) bad.push([i, "seller", s]);
    if (!["cs", "fb", "gt", "c24", "web", "mh"].includes(src)) bad.push([i, "source", src]);
    if (url && !/^https:\/\/(www\.)?(carsales\.com\.au|gumtree\.com\.au|facebook\.com|manheim\.com\.au|cars24\.com\.au)\//.test(url)) bad.push([i, "ad link", url]);
    if (img && !/^https:\/\/images\.gumtree\.com\.au\//.test(img) && !fs.existsSync(path.join(root, "img", img))) bad.push([i, "photo", img]);
    if (vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) bad.push([i, "VIN", vin]);
    for (const d of [fs_, ld]) if (d && isNaN(new Date(d))) bad.push([i, "date", d]);
  });
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} bad rows`);
  // Odometers that cannot be right. The page shows them as "to be confirmed" and uses them nowhere (page test H15).
  // A new one fails here: check it against the advert, correct it, or add it to this list and tell the person who entered it.
  assert.deepEqual(slips, [[5330, 4200000]]);
  const limit = Number(/const KM_MAX=([\de]+);/.exec(read("index.html"))[1]); assert.ok(slips.every(([, km]) => km >= limit) && seed.every(r => r[4] < limit || slips.some(([n]) => seed[n - 1] === r)));
  // inspect.html reads make, model, year, km, price, gearbox, fuel, seller, state and trim by column number
  assert.match(read("inspect.html"), /mk:r\[1\],md:r\[2\],y:r\[0\],km:r\[4\],p:r\[5\],g:r\[6\],f:r\[7\],s:r\[8\],st:r\[9\],b:r\[3\]/);
});
test("the 23 advert photos are all used and all there", () => {
  const used = new Set(seedOf(read("index.html")).map(r => r[13]).filter(x => x && !/^https:/.test(x))), have = new Set(fs.readdirSync(path.join(root, "img")));
  assert.equal(have.size, 23); assert.deepEqual([...used].filter(x => !have.has(x)), []); assert.deepEqual([...have].filter(x => !used.has(x)), []);
});
test("the photo switch is read by both pages, and the copied files go out only when it is on", () => {
  const box = { window: {} }; vm.runInNewContext(read("photos.js"), box); const sw = box.window.BELYA_PHOTOS;
  assert.deepEqual(Object.keys(sw).sort(), ["adverts", "guide"]); for (const v of Object.values(sw)) assert.equal(typeof v, "boolean");
  for (const p of ["index.html", "inspect.html"]) { const h = read(p); assert.ok(h.indexOf('<script src="photos.js">') > 0 && h.indexOf('<script src="photos.js">') < h.indexOf("BELYA_PHOTOS"), p + " loads photos.js before it is read"); }
  const kept = /^img\/$/m.test(read(".vercelignore")); assert.equal(kept, !sw.adverts, sw.adverts ? "adverts are on: delete the line img/ from .vercelignore" : "adverts are off: .vercelignore must hold the line img/");
});
test("the home screen icons exist at the sizes the manifest names", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  for (const i of m.icons) assert.deepEqual(pngSize(i.src), i.sizes.split("x").map(Number), i.src);
  assert.deepEqual(pngSize("icon-180.png"), [180, 180]);
  assert.equal(m.start_url, "/"); assert.equal(m.display, "standalone");
  for (const s of m.shortcuts) assert.ok(fs.existsSync(path.join(root, s.url.split("#")[0].replace(/^\/$/, "/index.html"))), s.url);
});
test("the offline list in sw.js names files that exist, and covers what each page needs to open", () => {
  const sw = read("sw.js"), shell = JSON.parse(/const SHELL = (\[[^\]]*\])/.exec(sw)[1]);
  for (const p of shell) assert.ok(fs.existsSync(path.join(root, p === "/" ? "index.html" : p)), p);
  for (const need of ["/", "/app.html", "/inspect.html", "/install.js", "/photos.js", "/prices.js", "/reader.js", "/repair.js", "/repair-text.js", "/repair-ui.js", "/logo.svg", "/manifest.webmanifest"]) assert.ok(shell.includes(need), need + " is not saved for offline");
  assert.match(sw, /const CACHE = "belya-\d+"/);
});
test("every local file a page names is there", () => {
  for (const p of pages) {
    const h = read(p).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, m => /src=/.test(m.slice(0, 200)) ? m : "");
    for (const m of h.matchAll(/\b(?:href|src)="([^"#?${}:]+)"/g)) { const u = m[1]; if (u === "/" || u === "./") continue; assert.ok(fs.existsSync(path.join(root, u)), `${p} names ${u}`); }
  }
  for (const f of ["tesseract.min.js", "worker.min.js", "tesseract-core-simd-lstm.wasm.js", "eng.traineddata.gz", "LICENSE"]) assert.ok(fs.existsSync(path.join(root, "ocr", f)), f);
  assert.ok(zlib.gunzipSync(fs.readFileSync(path.join(root, "ocr/eng.traineddata.gz"))).length > 1e6, "the reading data unpacks");
});
test("no file holds a key or token, and nothing is too big for Vercel", () => {
  const KEYS = [/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./, /\bsk-ant-[A-Za-z0-9_-]{10,}/, /\bsk_(live|test)_[A-Za-z0-9]{16,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAIza[0-9A-Za-z_-]{30,}/];
  let total = 0;
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === ".git" || e.name === "node_modules" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(root)) {
    const size = fs.statSync(f).size; total += size; assert.ok(size < 25 * 1024 * 1024, f + " is over 25 MB");
    if (/\.(html|js|mjs|json|md|webmanifest|svg)$/.test(f) && !/tesseract|worker\.min/.test(f)) { const t = fs.readFileSync(f, "utf8"); for (const k of KEYS) assert.ok(!k.test(t), `${path.relative(root, f)} looks like it holds a key`); }
  }
  assert.ok(total < 60 * 1024 * 1024, "the whole site is under 60 MB: " + Math.round(total / 1048576) + " MB");
});
test("a typed car name is not taken for a VIN, and real VINs still are", () => {
  const h = read("inspect.html"), code = /const MAKEW=[\s\S]*?\n  return x\.replace\(\/\[OQ\]\/g,'0'\)\.replace\(\/I\/g,'1'\)\};/.exec(h);
  assert.ok(code, "vinOf not found in inspect.html");
  const vinOf = vm.runInNewContext(code[0] + ";vinOf");
  const seed = seedOf(read("index.html")), vins = seed.map(r => r[16]).filter(Boolean);
  assert.ok(vins.length > 400);
  for (const v of vins) for (const t of [v, v.toLowerCase(), `${v.slice(0, 3)} ${v.slice(3, 9)} ${v.slice(9)}`, `${v.slice(0, 4)} ${v.slice(4, 8)} ${v.slice(8, 12)} ${v.slice(12)}`]) assert.equal(vinOf(t), v, t);
  assert.equal(vinOf("JM0KE1O31OOI23456"), "JM0KE103100123456"); // O, Q and I typed by mistake are read as 0 and 1
  const names = new Set(); for (const [y, mk, md, b] of seed) for (const n of [`${y} ${mk} ${md}`, `${mk} ${md} ${y}`, `${y} ${mk} ${md} ${b || ""}`, `${mk} ${md} ${b || ""} ${y}`]) names.add(n.replace(/\s+/g, " ").trim());
  const seventeen = [...names].filter(n => n.toUpperCase().replace(/[^A-Z0-9]/g, "").length === 17);
  assert.ok(seventeen.length > 300, "test names");
  assert.deepEqual(seventeen.filter(n => vinOf(n) || vinOf(n.toUpperCase()) || vinOf(n.toLowerCase())).slice(0, 5), []);
  assert.equal(vinOf("2012 Toyota Corolla"), "");
});
