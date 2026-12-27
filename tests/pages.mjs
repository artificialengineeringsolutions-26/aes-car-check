// Page tests in headless Chrome at a desktop and a phone size. Nothing leaves the computer: every address
// outside the local copy is blocked and counted.
// PHOTOS=on or PHOTOS=off (the default) sets the switch in photos.js for the run. Run both before a release.
// Run:  node tests/pages.mjs            (needs Playwright and Chrome on the computer; see tests/README.md)
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "./server.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import(pathToFileURL(path.join(process.env.PLAYWRIGHT_PATH || "/opt/npm-tools/node_modules/playwright", "index.mjs")).href)); }
const ONLY = process.argv[2] || "";
const SIZES = [["desktop", { viewport: { width: 1366, height: 900 } }], ["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" }]];
const PHOTOS = (process.env.PHOTOS || "off").toLowerCase(); if (!["on", "off"].includes(PHOTOS)) { console.error("PHOTOS must be on or off"); process.exit(2); }
const ON = PHOTOS === "on"; console.log(`Third-party photos: ${PHOTOS}`);
const CARS = JSON.parse(/id="seed" type="application\/json">([\s\S]*?)<\/script>/.exec(fs.readFileSync(path.join(root, "index.html"), "utf8"))[1]).length, CARSF = CARS.toLocaleString("en-AU");   // tests/static.test.mjs pins the number itself
const S = await serve(root, 0, PHOTOS);
const exe = process.env.CHROME || (fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined);
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const results = [];
const check = (size, id, name, ok, detail = "") => { results.push({ size, id, name, ok: !!ok, detail: ok ? "" : String(detail).slice(0, 500) }); if (!ok) console.log(`  FAIL [${size}] ${id} ${name} :: ${String(detail).slice(0, 500)}`); };
async function newCtx(opt, extra = {}) {
  const c = await browser.newContext({ ...opt, ...extra }); c.blocked = [];
  await c.route(u => !u.href.startsWith(S.base), r => { c.blocked.push(r.request().url()); return r.abort(); });
  return c;
}
async function open(c, p, init) {
  const page = await c.newPage(); page.errs = [];
  if (init) await page.addInitScript(init);
  page.on("console", m => { if (m.type() === "error" && !/net::ERR_|Failed to load resource|^Estimating resolution as \d+$/.test(m.text())) /* the last: Tesseract's own progress note */ page.errs.push("console: " + m.text().slice(0, 300)); });
  page.on("pageerror", e => page.errs.push("pageerror: " + e.message.slice(0, 300)));
  page.on("dialog", d => { page.errs.push("dialog: " + d.message().slice(0, 100)); d.dismiss().catch(() => {}); });
  await page.goto(S.base + p, { waitUntil: "load" }); await page.waitForTimeout(600);
  return page;
}
const wide = page => page.evaluate(() => { const d = document.documentElement; const w = [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.right > d.clientWidth + 2)) return false; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.position === "fixed" || /auto|scroll|hidden|clip/.test(s.overflowX)) return false; } return true; }).slice(0, 3).map(e => e.tagName + "#" + e.id + "." + String(e.className).slice(0, 30) + " right=" + Math.round(e.getBoundingClientRect().right)); return { ok: d.scrollWidth <= d.clientWidth + 1 && !w.length, sw: d.scrollWidth, cw: d.clientWidth, w }; });
const noSide = async (size, id, page, what) => { const o = await wide(page); check(size, id, `no sideways scroll: ${what}`, o.ok, JSON.stringify(o)); };
const clean = (size, id, page, what) => check(size, id, `no script errors: ${what}`, !page.errs.length, page.errs.join(" || "));
const run = async (id, fn) => { if (ONLY && !id.startsWith(ONLY)) return; for (const [size, opt] of SIZES) { try { await fn(size, opt); } catch (e) { check(size, id, "test ran to the end", false, e.message.split("\n")[0]); } } };
/* The car list is drawn a moment after a change. mark() before the change, drawn() after it: no fixed wait. */
const listDrawn = p => ({ mark: () => p.evaluate(() => { rChips.children[0].dataset.old = "1"; }), drawn: () => p.waitForFunction(() => rChips.children[0] && !rChips.children[0].dataset.old, null, { timeout: 30000 }) });
const setSort = (p, so) => p.evaluate(so => { const s = document.getElementById("rSort"); s.value = so; s.dispatchEvent(new Event("change", { bubbles: true })); }, so);
const pick = async (p, make, model, y, km, price, more = {}) => {
  await p.selectOption("#mkS", make); await p.selectOption("#mdS", model); await p.fill("#yr", String(y)); await p.fill("#km", String(km)); await p.fill("#pr", String(price));
  for (const [k, v] of Object.entries(more)) (await p.evaluate(k => document.querySelector("select#" + k) ? "s" : "i", k)) === "s" ? await p.selectOption("select#" + k, v) : await p.fill("#" + k, v);
  await p.click("#f button[type=submit], #f button:not([type])"); await p.waitForTimeout(350);
};
const verdict = p => p.evaluate(() => ({ title: vTitle.textContent, pct: vPct.textContent, text: vText.textContent, rows: tb.rows.length, shown: !!vBox.offsetParent, last: LAST && { ok: LAST.ok, med: LAST.med, lo: LAST.lo, hi: LAST.hi, pct: LAST.pct, c: LAST.c, use: LAST.use.map(r => ({ mk: r.mk, md: r.md, y: r.y, km: r.km, s: r.s, g: r.g, f: r.f })) } }));

/* ================= HOME ================= */
await run("Z01", async (size, opt) => { // the points fixed after the phone-size and accessibility check of 26 Dec 2026
  const c = await newCtx(opt), p = await open(c, "/");
  const o = await p.evaluate(() => {
    const lum = c => { const f = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const foot = lum(getComputedStyle(document.querySelector(".foot")).backgroundColor), ratio = e => { const x = lum(getComputedStyle(e).color); return (Math.max(x, foot) + .05) / (Math.min(x, foot) + .05); };
    const intro = document.querySelector(".head p"), m = document.querySelectorAll("main"), h = q => Math.min(...[...document.querySelectorAll(q)].filter(e => e.offsetParent).map(e => e.getBoundingClientRect().height));
    return { foot: Math.min(...[...document.querySelectorAll(".foot a")].map(ratio)), cut: intro.scrollHeight - intro.clientHeight, mains: m.length, out: [...document.querySelectorAll("section,form")].filter(e => !e.closest("main")).length, foots: !!document.querySelector(".foot").closest("main"), lang: h(".lang button"), th: h("#rBox th button"), badge: [...document.querySelectorAll(".rkb")].every(b => b.getAttribute("role") === "img" && b.getAttribute("aria-label")), pad: getComputedStyle(document.documentElement).scrollPaddingBottom };
  });
  check(size, "Z01", "links in the footer have a contrast of 4.5 or more", o.foot >= 4.5, o.foot);
  check(size, "Z01", "the introduction is not cut off", o.cut <= 1, o.cut);
  check(size, "Z01", "the content sits in one main area, the footer outside it", o.mains === 1 && !o.out && !o.foots, JSON.stringify(o));
  check(size, "Z01", "score badges are named pictures", o.badge, "");
  if (size === "phone") check(size, "Z01", "language buttons are 44 px high and the bottom bar does not hide the control you tab to", o.lang >= 44 && o.pad === "90px", JSON.stringify(o));
  else check(size, "Z01", "the sort buttons are at least 28 px high", o.th >= 28, o.th);
  await noSide(size, "Z01", p, "home page"); await c.close();
});
await run("H01", async (size, opt) => {
  const c = await newCtx(opt), p = await open(c, "/");
  clean(size, "H01", p, "home page opens"); await noSide(size, "H01", p, "home page");
  const o = await p.evaluate(() => ({ n: SEED.length, hs: [hs1.textContent, hs2.textContent, hs3.textContent], db: dbInfo.textContent, rows: rTb.rows.length, chips: [...rChips.children].map(b => b.textContent), strip: dlB.children.length, title: document.title }));
  check(size, "H01", `all ${CARSF} cars load`, o.n === CARS && o.hs[0] === CARSF, JSON.stringify(o.hs));
  check(size, "H01", "numbers on the page use the same style", o.db.includes(CARSF), `hero says ${o.hs[0]}, form note says "${o.db}"`);
  check(size, "H01", "the ranked list shows 30 cars and the deal strip shows cars", o.rows === 30 && o.strip > 0, `${o.rows} rows, ${o.strip} deals`);
  const okHost = ON ? /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|images\.gumtree\.com\.au|img\.manheim\.com\.au)\// : /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
  check(size, "H01", ON ? "only fonts and advert photos are asked from other sites" : "only fonts are asked from other sites", c.blocked.every(u => okHost.test(u)), [...new Set(c.blocked.map(u => new URL(u).host))].join(", "));
  await c.close();
});
await run("H02", async (size, opt) => { // price check, typical car
  const c = await newCtx(opt), p = await open(c, "/");
  await pick(p, "Mazda", "CX-5", 2015, 138000, 9500); const v = await verdict(p);
  check(size, "H02", "verdict, similar cars, official checks and checklist appear", v.shown && v.rows >= 3 && await p.evaluate(() => ["cBox", "oBox", "kBox"].every(i => document.getElementById(i).offsetParent)), JSON.stringify(v).slice(0, 200));
  const L = v.last;
  check(size, "H02", "similar cars are the same make and model, within 3 years and 70,000 km, no auctions, 12 at most", L.use.length <= 12 && L.use.every(r => r.mk === "Mazda" && r.md === "CX-5" && Math.abs(r.y - 2015) <= 3 && Math.abs(r.km - 138000) <= 70000 && r.s !== "a"), JSON.stringify(L.use.slice(0, 3)));
  check(size, "H02", "percentage is (price - middle) / middle and the middle sits inside the middle half", Math.abs(L.pct - (9500 - L.med) / L.med) < 1e-9 && L.lo <= L.med && L.med <= L.hi, JSON.stringify([L.pct, L.med, L.lo, L.hi]));
  check(size, "H02", "a price 35% or more below is called suspicious", L.pct <= -0.35 ? /Suspicious/.test(v.title) : true, v.title);
  const links = await p.evaluate(() => [...oBox.querySelectorAll("a")].map(a => [a.href, a.target, a.rel]));
  check(size, "H02", "PPSR and Queensland rego links are the official sites and open in a new tab", links.length === 2 && links.some(l => l[0] === "https://www.ppsr.gov.au/carcheck") && links.some(l => l[0].startsWith("https://www.qld.gov.au/transport/registration/check-rego")) && links.every(l => l[1] === "_blank" && /noopener/.test(l[2])), JSON.stringify(links));
  await noSide(size, "H02", p, "after a price check"); clean(size, "H02", p, "price check");
  // the same car priced at the middle, and well above it
  await pick(p, "Mazda", "CX-5", 2015, 138000, Math.round(L.med)); let w = await verdict(p);
  check(size, "H02", "a car priced at the middle is a fair price, shown without a minus zero", /Fair price/.test(w.title) && !/^[−+-]0%/.test(w.pct) || /^[+]?0%/.test(w.pct), `${w.title} | ${w.pct}`);
  await pick(p, "Mazda", "CX-5", 2015, 138000, Math.round(L.med * 1.3)); w = await verdict(p);
  check(size, "H02", "a car 30% above the middle is overpriced", /Overpriced/.test(w.title) && /^\+/.test(w.pct), `${w.title} | ${w.pct}`);
  await c.close();
});
await run("H03", async (size, opt) => { // gearbox, fuel and seller are read from the form
  const c = await newCtx(opt), p = await open(c, "/");
  await pick(p, "Toyota", "Corolla", 2012, 150000, 9000, { gb: "M", fu: "P", se: "d" }); const v = await verdict(p);
  check(size, "H03", "the gearbox chosen in the form is used", v.last.c.g === "M", `form says Manual, the check used ${JSON.stringify(v.last.c.g)}`);
  check(size, "H03", "seller and fuel chosen in the form are used", v.last.c.s === "d" && v.last.c.f === "P", JSON.stringify(v.last.c));
  await pick(p, "Toyota", "HiLux", 2014, 200000, 20000, { gb: "M", fu: "D" }); const d = await verdict(p);
  const href = await p.evaluate(() => inspGo.href), q = new URLSearchParams(href.split("#")[1] || "");
  check(size, "H03", "the inspection link carries gearbox and fuel", q.get("gear") === "M" && q.get("fuel") === "D", href.split("#")[1]);
  check(size, "H03", "a diesel is compared with diesels when there are 3 or more", d.last.use.length < 3 || d.last.use.every(r => r.f === "D") || d.last.use.filter(r => r.f === "D").length < 3, JSON.stringify(d.last.use.map(r => r.f)));
  check(size, "H03", "the diesel warning shows", /Diesel:/.test(await p.evaluate(() => flags.innerText)), await p.evaluate(() => flags.innerText.slice(0, 200)));
  // opening a manual car from the list sets the form to Manual
  const r = await p.evaluate(() => { const r = SEED.find(r => r.g === "M" && r.s !== "a" && r.km > 0); openCar(r); return { want: r.g, shown: document.querySelector("select#gb").value, fuelWant: r.f, fuel: document.querySelector("select#fu").value }; });
  check(size, "H03", "opening a manual car from the list shows Manual in the form", r.shown === r.want && r.fuel === r.fuelWant, JSON.stringify(r));
  clean(size, "H03", p, "gearbox and fuel"); await c.close();
});
await run("H04", async (size, opt) => { // odd input
  const c = await newCtx(opt), p = await open(c, "/");
  await p.selectOption("#mkS", "__o"); await p.fill("#mk", `<img src=x onerror="window.__xss=1">`); await p.fill("#md", `"><script>window.__xss=2</script>`);
  await p.fill("#tr", `<b onmouseover=window.__xss=3>x</b>`); await p.fill("#yr", "2015"); await p.fill("#km", "100000"); await p.fill("#pr", "5000"); await p.fill("#vin", "<svg onload=window.__xss=4>"); await p.fill("#rego", "';alert(1)//");
  await p.click("#f button[type=submit], #f button:not([type])"); await p.waitForTimeout(400);
  let v = await verdict(p);
  check(size, "H04", "an unknown car says there are not enough similar cars", v.shown && /Not enough similar cars/.test(v.title), v.title);
  await p.click("#saveBtn"); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(600);
  check(size, "H04", "typed text is never run as code (verdict, saved list, after reload)", await p.evaluate(() => !window.__xss && !document.querySelector("#vBox img[src=x],#sBox img[src=x],#sBox script,#vBox script")), await p.evaluate(() => String(window.__xss)));
  check(size, "H04", "the saved check is listed after a reload", await p.evaluate(() => !!sBox.offsetParent && sl.children.length === 1), await p.evaluate(() => sBox.innerText.slice(0, 100)));
  // browser validation stops impossible numbers
  for (const [id, val] of [["yr", "1800"], ["yr", "2100"], ["km", "-5"], ["pr", "-1"], ["pr", ""]]) {
    await p.selectOption("#mkS", "Toyota"); await p.selectOption("#mdS", "Corolla"); await p.fill("#yr", "2012"); await p.fill("#km", "100000"); await p.fill("#pr", "9000"); await p.fill("#" + id, val);
    check(size, "H04", `the form refuses ${id}="${val}"`, await p.evaluate(() => !f.checkValidity()), "form accepted it");
  }
  // huge but allowed numbers must not break the page
  await pick(p, "Toyota", "Corolla", 2012, 99999999, 999999999); v = await verdict(p);
  check(size, "H04", "huge kilometres and price do not break the page", v.shown && !/NaN|undefined|Infinity/.test(v.title + v.pct + v.text), `${v.title} | ${v.pct} | ${v.text}`);
  await pick(p, "Toyota", "Corolla", 2012, 0, 0); v = await verdict(p);
  check(size, "H04", "zero kilometres and a zero price do not break the page", v.shown && !/NaN|undefined|Infinity/.test(v.title + v.pct + v.text + await p.evaluate(() => rkBox.innerText + vFacts.innerText)), `${v.title} | ${v.pct}`);
  await noSide(size, "H04", p, "odd input"); clean(size, "H04", p, "odd input"); await c.close();
});
await run("H05", async (size, opt) => { // VIN note, PPSR record, checklist, save, reopen
  const c = await newCtx(opt), p = await open(c, "/");
  await pick(p, "Mazda", "CX-5", 2015, 138000, 14000, { vin: "JM0KE103100123456" });
  check(size, "H05", "a good VIN is offered for the PPSR and names the maker", /JM0KE103100123456/.test(await p.evaluate(() => vinNote.textContent)) && /Mazda/.test(await p.evaluate(() => vinNote.textContent)), await p.evaluate(() => vinNote.textContent));
  await pick(p, "Mazda", "CX-5", 2015, 138000, 14000, { vin: "JM0KE10310012345O" });
  check(size, "H05", "a VIN with the letter O is called wrong", /17 characters/.test(await p.evaluate(() => vinNote.textContent)), await p.evaluate(() => vinNote.textContent));
  await p.selectOption("#rWo", { index: 2 }); await p.waitForTimeout(150);
  check(size, "H05", "recording a PPSR problem shows the stop warning", /Stop: the PPSR shows a problem/.test(await p.evaluate(() => document.body.innerText)), "");
  const boxes = p.locator("#kl input[type=checkbox]"); const n = await boxes.count();
  for (const i of [0, 1, n - 1]) await boxes.nth(i).check();
  check(size, "H05", "ticking the checklist counts up", (await p.evaluate(() => prog.textContent)) === `3 / ${n}` && n === 21, await p.evaluate(() => prog.textContent));
  await p.click("#saveBtn"); await p.waitForTimeout(300);
  check(size, "H05", "Save this check says Saved", (await p.evaluate(() => saveMsg.textContent)) === "Saved.", "");
  await p.reload(); await p.waitForTimeout(600);
  const item = p.locator("#sl li").first(); check(size, "H05", "the saved check is there after closing and opening", await item.count() === 1 && /2015 Mazda CX-5/.test(await item.innerText()), "");
  await item.locator("button, a, span").first().click().catch(() => {}); await p.waitForTimeout(400);
  const back = await p.evaluate(() => ({ shown: !!vBox.offsetParent, prog: prog.textContent, wo: rWo.value, pr: pr.value, vin: vin.value }));
  check(size, "H05", "tapping a saved check brings back the car, the ticks and the PPSR answer", back.shown && back.prog.startsWith("3 /") && back.wo && back.pr === "14000", JSON.stringify(back));
  clean(size, "H05", p, "saved checks"); await noSide(size, "H05", p, "saved checks"); await c.close();
});
await run("H06", async (size, opt) => { // deal groups
  const c = await newCtx(opt), p = await open(c, "/");
  const chips = await p.evaluate(() => [...rChips.children].map(b => b.textContent));
  const num = t => +t.match(/\(([\d,]+)\)/)[1].replace(/,/g, "");
  check(size, "H06", "the deal groups add up to All", chips.slice(1).reduce((a, t) => a + num(t), 0) === num(chips[0]), chips.join(" | "));
  for (let i = 1; i < chips.length; i++) {
    await p.locator("#rChips button").nth(i).click(); await p.waitForTimeout(250);
    const o = await p.evaluate(i => { const b = rChips.children[i], on = b.getAttribute("aria-pressed"); const want = RV.band; const a = rvRows().filter(r => { rvPct(r); return band(r._pct, r.km) === want; }); return { on, match: rSum.querySelector("dd").textContent, n: a.length, rows: rTb.rows.length, cnt: rCnt.textContent }; }, i);
    check(size, "H06", `group "${chips[i].replace(/ \(.*/, "")}" lists exactly its cars`, o.on === "true" && +o.match.replace(/,/g, "") === num(chips[i]) && o.n === num(chips[i]) && o.rows === Math.min(30, o.n), JSON.stringify(o));
  }
  await noSide(size, "H06", p, "deal groups"); clean(size, "H06", p, "deal groups");
  // groups follow the written rules
  const rule = await p.evaluate(() => [[-.5, 50000, "sus"], [-.35, 50000, "sus"], [-.349, 50000, "great"], [-.349, 150000, "why"], [-.15, 150000, "why"], [-.149, 150000, "good"], [-.05, 150000, "good"], [-.05, 100000, "great"], [-.049, 100000, "fair"], [.049, 1, "fair"], [.05, 1, "high"], [.149, 1, "high"], [.15, 1, "over"], [null, 1, "none"], ["bid", 1, "bid"]].filter(([p, km, w]) => band(p, km) !== w).map(x => x.join("/") + " gave " + band(x[0], x[1])));
  check(size, "H06", "the group limits are the ones the page describes (5%, 15%, 35%, 120,000 km)", !rule.length, rule.join("; "));
  await c.close();
});
await run("H07", async (size, opt) => { // filters, checked against a separate count of the car list
  const c = await newCtx(opt), p = await open(c, "/");
  if (size === "phone") await p.evaluate(() => { rFilt.open = true; });
  await p.evaluate(() => { rFilt.open = true; });
  const set = async o => { for (const [k, v] of Object.entries(o)) { const sel = "#" + k; const tag = await p.evaluate(s => { const e = document.querySelector(s); return e.tagName + ":" + e.type; }, sel); if (tag.startsWith("SELECT")) await p.selectOption(sel, v); else if (/checkbox/.test(tag)) await p.setChecked(sel, v); else { await p.fill(sel, String(v)); await p.dispatchEvent(sel, "change"); } } };
  /* the page draws the list a moment after the last change. No fixed wait: a mark is put on the drawn list, and the test goes on when a new one is there. */
  const { mark, drawn } = listDrawn(p);
  const settle = want => p.waitForFunction(w => +rChips.children[0].textContent.match(/\(([\d,]+)\)/)[1].replace(/,/g, "") === w, want, { timeout: 30000 }).catch(() => {});
  const shown = () => p.evaluate(() => ({ all: +rChips.children[0].textContent.match(/\(([\d,]+)\)/)[1].replace(/,/g, ""), rows: rTb.rows.length }));
  const count = f => p.evaluate(f => SEED.filter(r => r.km > 0 || r.kq).filter(new Function("r", "return " + f)).length, f);
  const cases = [
    [{ rMk: "Toyota" }, `r.mk==="Toyota"`],
    [{ rMk: "Toyota", rMd: "Corolla" }, `r.mk==="Toyota"&&r.md==="Corolla"`],
    [{ rMk: "Toyota", rMd: "Corolla", rYf: 2015, rYt: 2018 }, `r.mk==="Toyota"&&r.md==="Corolla"&&r.y>=2015&&r.y<=2018`],
    [{ rMk: "", rMd: "", rYf: 2010, rYt: 2022, rKm: 100000, rPr: 10000 }, `r.y>=2010&&r.y<=2022&&r.km<=100000&&r.p<=10000`],
    [{ rYf: "", rYt: "", rKm: "", rPr: "", rGb: "M" }, `r.g==="M"`],
    [{ rGb: "", rFu: "D" }, `r.f==="D"`], [{ rFu: "H" }, `r.f==="H"`],
    [{ rFu: "", rSe: "a" }, `r.s==="a"`], [{ rSe: "d" }, `r.s==="d"`],
    [{ rSe: "", rSt2: "NSW" }, `r.st==="NSW"`],
    [{ rSt2: "", rTy: "ute" }, `typeOf(r.md)==="ute"`],
    [{ rTy: "all", rVin: true }, `!!r.vin`], [{ rVin: false, rPic: true }, `!!r.img`], [{ rPic: false, rDup: true }, `r.gp&&SEED.filter(x=>x.gp===r.gp).length>1`],
    [{ rDup: false, rYf: 2030 }, `r.y>=2030`],
  ];
  await set({ rYf: "", rYt: "", rKm: "", rPr: "" });
  for (const [o, f] of cases) { await set(o); const want = await count(f); await settle(want); const s = await shown(); check(size, "H07", `filter ${JSON.stringify(o)} lists ${want} cars`, s.all === want && s.rows === Math.min(30, want), `page shows ${s.all} (${s.rows} rows), the car list has ${want}`); }
  check(size, "H07", "no car matching says so, without an error", /0/.test(await p.evaluate(() => rSum.innerText)) && !p.errs.length, await p.evaluate(() => rSum.innerText + " | " + rCnt.textContent));
  await p.click("#rReset"); await settle(CARS);
  const d = await p.evaluate(() => ({ yf: rYf.value, yt: rYt.value, km: rKm.value, pr: rPr.value, mk: rMk.value, all: rChips.children[0].textContent }));
  check(size, "H07", "Clear filters shows every car again", d.all === `All (${CARSF})` && !d.mk, JSON.stringify(d));
  // every choice in the registration and time-online lists should find at least one car, or not be offered
  for (const id of ["rRg", "rAge", "rSt2", "rSe", "rFu", "rGb", "rTy"]) {
    const seen = await p.evaluate(id => !!document.getElementById(id).offsetParent, id), has = await p.evaluate(() => SEED.some(r => r.rg)); if (id === "rRg") check(size, "H07", "the registration filter shows only when a car has a registration result", seen === has, `shown ${seen}, results ${has}`); if (!seen) continue;
    const dead = [];
    for (const v of await p.evaluate(id => [...document.getElementById(id).options].map(o => o.value).filter(v => v && v !== "all"), id)) { await mark(); await p.selectOption("#" + id, v); await drawn(); if ((await shown()).all === 0) dead.push(await p.evaluate(([id, v]) => [...document.getElementById(id).options].find(o => o.value === v).textContent, [id, v])); }
    await mark(); await p.selectOption("#" + id, await p.evaluate(id => document.getElementById(id).options[0].value, id)); await drawn();
    const vis = await p.evaluate(id => !!document.getElementById(id).offsetParent, id);
    check(size, "H07", `every choice offered in "${await p.evaluate(id => document.getElementById(id).closest("label")?.querySelector("span")?.textContent || id, id)}" finds a car`, !vis || !dead.length, `these always list 0 cars: ${dead.join(", ")}`);
  }
  await noSide(size, "H07", p, "filters open"); clean(size, "H07", p, "filters"); await c.close();
});
await run("H08", async (size, opt) => { // sorting, show more
  const c = await newCtx(opt), p = await open(c, "/");
  const rowsOf = () => p.evaluate(() => { let a = rvRows(); return [...rTb.rows].length; });
  const order = { pa: "a.p<=b.p", pd: "a.p>=b.p", km: "a.km<=b.km", kd: "a.km>=b.km", yo: "a.y<=b.y", yn: "a.y>=b.y" };
  const opts = await p.evaluate(() => [...rSort.options].map(o => o.value));
  for (const so of opts) {
    await setSort(p, so); await p.waitForTimeout(250);
    const o = await p.evaluate(so => { // rebuild the order the same way and read the first 30 from the table
      const txt = [...rTb.rows].map(r => r.innerText.replace(/\s+/g, " ")); return { n: txt.length, first: txt[0].slice(0, 80), prices: [...rTb.rows].map(r => { const m = r.innerText.match(/\$([\d,]+)/); return m ? +m[1].replace(/,/g, "") : null; }) }; }, so);
    let ok = o.n === 30; if (so === "pa") ok = ok && o.prices.every((v, i, a) => !i || a[i - 1] <= v); if (so === "pd") ok = ok && o.prices.every((v, i, a) => !i || a[i - 1] >= v);
    check(size, "H08", `sort "${so}" draws 30 rows${so === "pa" || so === "pd" ? " in price order" : ""}`, ok, JSON.stringify(o.prices.slice(0, 8)));
  }
  const btns = await p.locator("#sbB button").count();
  for (let i = 0; i < btns; i++) { const b = p.locator("#sbB button").nth(i); await b.click(); await p.waitForTimeout(150); const v1 = await p.evaluate(() => rSort.value); await b.click(); await p.waitForTimeout(150); const v2 = await p.evaluate(() => rSort.value), flips = await p.evaluate(i => !!SORTS[i][2], i); check(size, "H08", `sort button ${i + 1} sorts, and a second tap reverses it if it has a second order`, (await b.getAttribute("aria-pressed")) === "true" && (flips ? v1 !== v2 : v1 === v2), `${v1} then ${v2}`); }
  await setSort(p, "rank"); await p.waitForTimeout(200);
  const ranked = await p.evaluate(() => { const a = rvRows().sort(rkCmp).slice(0, 200).map(r => rankOf(r)); return { desc: a.every((k, i) => !i || !k || !a[i - 1] || a[i - 1].s >= k.s), bad: a.filter(k => k && !(k.s >= 0 && k.s <= 100 && Number.isFinite(k.s))).length }; });
  check(size, "H08", "best ranked first really is highest score first, all scores 0 to 100", ranked.desc && !ranked.bad, JSON.stringify(ranked));
  await p.click("#rMore"); await p.waitForTimeout(200); check(size, "H08", "Show 30 more adds 30 rows", await p.evaluate(() => rTb.rows.length) === 60, String(await p.evaluate(() => rTb.rows.length)));
  const ads = await p.evaluate(() => [...rTb.querySelectorAll("a")].map(a => [a.href, a.target, a.rel]));
  check(size, "H08", "every Open ad link is https, opens a new tab and hides where the visitor came from", ads.length >= 60 && ads.every(a => /^https:\/\//.test(a[0]) && a[1] === "_blank" && /noopener/.test(a[2])), JSON.stringify(ads.find(a => !(/^https:\/\//.test(a[0]) && a[1] === "_blank" && /noopener/.test(a[2])))));
  await noSide(size, "H08", p, "sorted list with 60 rows"); clean(size, "H08", p, "sorting"); await c.close();
});
await run("H09", async (size, opt) => { // whole-list sums: every car can be scored and linked without an error
  const c = await newCtx(opt), p = await open(c, "/");
  const o = await p.evaluate(() => { const bad = []; let links = 0, scored = 0; for (const r of SEED) { try { const pc = rvPct(r), k = rankOf(r), u = adUrl(r); if (typeof pc === "number" && !Number.isFinite(pc)) bad.push(["pct", r.mk, r.md, r.y]); if (k) { scored++; const sum = Object.values(k.pt).reduce((a, b) => a + b, 0); if (sum !== k.sum || k.s > k.sum || k.s < 0 || k.sum > 100 || Object.entries(k.pt).some(([n, v]) => v < 0 || v > RKW[n])) bad.push(["score", r.mk, r.md, r.y, JSON.stringify(k.pt), k.s]); } if (u) { links++; try { if (new URL(u).protocol !== "https:") bad.push(["link", u]); } catch { bad.push(["link", u]); } } else bad.push(["no link", r.mk, r.md, r.src]); } catch (e) { bad.push(["threw", r.mk, r.md, e.message]); } } return { bad: bad.slice(0, 5), nbad: bad.length, links, scored, weights: Object.values(RKW).reduce((a, b) => a + b, 0) }; });
  check(size, "H09", `all ${CARSF} cars get a deal percentage, a score within its limits and an advert or search link`, !o.nbad && o.links === CARS && o.weights === 100, JSON.stringify(o));
  clean(size, "H09", p, "whole-list sums"); await c.close();
});
await run("H10", async (size, opt) => { // search circle
  const c = await newCtx(opt), p = await open(c, "/");
  const all = () => p.evaluate(() => +rChips.children[0].textContent.match(/\(([\d,]+)\)/)[1].replace(/,/g, ""));
  const n0 = await all(), info0 = await p.evaluate(() => aInfo.textContent);
  const ds = await p.evaluate(() => [...aD.options].map(o => o.value)); const seen = [];
  for (const d of ds.filter(d => d !== "0")) { await p.selectOption("#aD", d); await p.waitForTimeout(300); seen.push([+d, await all()]); }
  check(size, "H10", "a bigger circle never lists fewer cars, and every circle lists fewer than Anywhere", seen.every((x, i) => (!i || seen[i - 1][1] <= x[1]) && x[1] <= n0) && seen[0][1] < n0, JSON.stringify(seen) + " of " + n0);
  await p.selectOption("#aD", ds[1]); await p.waitForTimeout(250); const nSmall = await all();
  const inside = await p.evaluate(() => rvRows().every(r => { const x = rowPt(r); return x && dist(centre(), x.p) <= AREA.d / 2 + 1e-6; }));
  check(size, "H10", "every car listed is inside the circle", inside, "");
  await p.setChecked("#aSt", true); await p.waitForTimeout(250); const nSt = await all();
  check(size, "H10", "adding cars known only by state adds cars, never removes them", nSt >= nSmall, `${nSmall} then ${nSt}`);
  await p.selectOption("#aC", { index: 1 }); await p.waitForTimeout(250);
  await p.reload(); await p.waitForTimeout(600);
  const kept = await p.evaluate(() => ({ c: aC.selectedIndex, d: aD.value, st: aSt.checked })); check(size, "H10", "the circle is remembered after closing and opening", kept.c === 1 && kept.d === ds[1] && kept.st, JSON.stringify(kept));
  await p.setChecked("#aCmp", true); await pick(p, "Toyota", "Corolla", 2014, 120000, 11000); const v = await verdict(p);
  check(size, "H10", "a price check still works with the circle used for comparing", v.shown && !/NaN|undefined/.test(v.title + v.pct + v.text), v.title);
  await p.selectOption("#aD", "0"); await p.waitForTimeout(250); check(size, "H10", "Anywhere brings every car back", await all() === n0, `${await all()} of ${n0}`);
  await noSide(size, "H10", p, "search circle"); clean(size, "H10", p, "search circle"); await c.close();
});
await run("H11", async (size, opt) => { // Arabic
  const c = await newCtx(opt), p = await open(c, "/");
  await p.click("#lang-ar"); await p.waitForTimeout(300);
  const o = await p.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, left: [...document.querySelectorAll("[data-t]")].filter(e => e.offsetParent && /^[A-Za-z][A-Za-z ,.:'-]{6,}$/.test(e.textContent.trim())).map(e => e.dataset.t + "=" + e.textContent.trim().slice(0, 30)).slice(0, 8) }));
  check(size, "H11", "Arabic turns the page right-to-left", o.dir === "rtl" && o.lang === "ar", JSON.stringify(o));
  check(size, "H11", "no labelled text is left in English", !o.left.length, o.left.join(" | "));
  await pick(p, "Mazda", "CX-5", 2015, 138000, 9500); const v = await verdict(p);
  check(size, "H11", "a price check works in Arabic", v.shown && /[\u0600-\u06FF]/.test(v.title) && !/undefined|NaN|\{[a-z]+\}/.test(v.title + v.text + await p.evaluate(() => vFacts.innerText + rkBox.innerText + flags.innerText + oBox.innerText + kBox.innerText + rBox.innerText.slice(0, 3000) + aBox.innerText)), v.title + " " + v.text);
  await noSide(size, "H11", p, "Arabic"); await p.reload(); await p.waitForTimeout(500);
  check(size, "H11", "Arabic is remembered after closing and opening", await p.evaluate(() => document.documentElement.lang) === "ar", "");
  await p.click("#lang-en"); await p.waitForTimeout(200); check(size, "H11", "English comes back", await p.evaluate(() => document.documentElement.dir !== "rtl" && /Check this car/.test(f.innerText)), "");
  clean(size, "H11", p, "Arabic"); await c.close();
});
await run("H12", async (size, opt) => { // deal strip, photos
  const c = await newCtx(opt), p = await open(c, "/");
  const first = p.locator("#dlB button").first(); const label = await first.innerText(); await first.click(); await p.waitForTimeout(400);
  const v = await verdict(p); const ad = await p.evaluate(() => [...adRow.querySelectorAll("a")].map(a => [a.href, a.target, a.rel]));
  check(size, "H12", "tapping a deal opens its price check with a link to the advert", v.shown && /Great deal/.test(v.title) && ad.length >= 1 && ad.every(a => /^https:/.test(a[0]) && a[1] === "_blank" && /noopener/.test(a[2])), label.replace(/\s+/g, " ") + " => " + v.title + " " + JSON.stringify(ad));
  if (ON) {
    const pics = await p.evaluate(async () => { const rows = SEED.filter(r => r.img && !/^https:/.test(r.img)); const out = []; for (const r of rows) { const w = carPic(r, true), i = w.querySelector("img"); if (!i) { out.push([r.img, "no picture drawn"]); continue; } i.loading = "eager"; document.body.append(w); await new Promise(res => { if (i.complete) res(); i.onload = i.onerror = res; }); if (!i.naturalWidth) out.push([r.img, "did not load"]); if (!i.alt) out.push([r.img, "no description"]); w.remove(); } return { n: rows.length, out }; });
    check(size, "H12", "all 23 advert photos load and carry a description", pics.n === 23 && !pics.out.length, JSON.stringify(pics.out));
    const hot = await p.evaluate(() => { const r = SEED.find(r => /^https:/.test(r.img)), i = carPic(r, false).querySelector("img"); return { src: i.src.slice(0, 40), ref: i.referrerPolicy }; });
    check(size, "H12", "photos linked from Gumtree are asked for without telling Gumtree the page address", hot.ref === "no-referrer", JSON.stringify(hot));
  } else {
    const d = await p.evaluate(() => { const bad = [], shapes = new Set(); for (const r of SEED) for (const big of [true, false]) { const w = carPic(r, big), path = w.querySelector("svg path"); if (w.querySelector("img") || !path) bad.push([r.y, r.mk, r.md, big]); else shapes.add(path.getAttribute("d")); if (!big && !!r.img !== !!w.querySelector(".pcap")) bad.push([r.y, r.mk, r.md, "caption"]); } return { n: bad.length, bad: bad.slice(0, 5), shapes: shapes.size }; });
    check(size, "H12", "every car shows a drawing, never a photo, and says when the ad has one", !d.n && d.shapes === 4, JSON.stringify(d));
    const note = await p.evaluate(() => ({ note: vPic.innerText, img: vPic.querySelectorAll("img").length, svg: !!vPic.querySelector("svg") }));
    check(size, "H12", "the opened deal says that the photo is turned off", /photos are turned off here/.test(note.note) && !note.img && note.svg, JSON.stringify(note));
    await p.evaluate(() => { document.getElementById("rFilt").open = true; }); const lab = await p.evaluate(() => document.querySelector('[data-t="rPic"]').textContent);
    check(size, "H12", "the photo filter says what it now does", lab === "Only cars with a photo in the ad", lab);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
    const asked = c.blocked.filter(u => !/^https:\/\/fonts\.g/.test(u)).concat(S.log.filter(l => /^\/img\//.test(l[1])).map(l => l[1]));
    check(size, "H12", "no advert photo is asked for, from this site or any other", !asked.length, asked.slice(0, 3).join(", "));
  }
  clean(size, "H12", p, "deals and photos"); await noSide(size, "H12", p, "an opened deal"); await c.close();
});
await run("H13", async (size, opt) => { // dark mode, storage switched off, keyboard
  let c = await newCtx(opt, { colorScheme: "dark" }), p = await open(c, "/");
  await pick(p, "Mazda", "CX-5", 2015, 138000, 9500);
  const dk = await p.evaluate(() => { const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]); }; const b = getComputedStyle(document.body); return { bg: lum(b.backgroundColor), ink: lum(b.color) }; });
  check(size, "H13", "dark mode gives a dark page with light text", dk.bg < 60 && dk.ink > 180, JSON.stringify(dk)); clean(size, "H13", p, "dark mode"); await c.close();
  c = await newCtx(opt); p = await open(c, "/", () => { const no = () => { throw new DOMException("denied", "SecurityError"); }; Storage.prototype.setItem = no; Storage.prototype.getItem = no; });
  await pick(p, "Mazda", "CX-5", 2015, 138000, 9500); const v = await verdict(p);
  await p.click("#saveBtn"); await p.waitForTimeout(250);
  check(size, "H13", "with saving blocked by the browser the price check still works", v.shown && v.rows >= 3, v.title); clean(size, "H13", p, "saving blocked"); await c.close();
  c = await newCtx(opt); p = await open(c, "/");
  await p.selectOption("#mkS", "Toyota"); await p.selectOption("#mdS", "Corolla"); await p.fill("#yr", "2014"); await p.fill("#km", "120000"); await p.fill("#pr", "11000"); await p.press("#pr", "Enter"); await p.waitForTimeout(350);
  check(size, "H13", "Enter in the price box runs the check", (await verdict(p)).shown, "");
  const tiny = await p.evaluate(() => [...document.querySelectorAll("a,button,select,input:not([type=hidden])")].filter(e => e.offsetParent && !e.closest("table")).map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.height < 32 && r.width < 200 && !(e.type === "checkbox" && e.closest("label"))).map(([e, r]) => (e.id || e.textContent.trim().slice(0, 20) || e.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height)).slice(0, 8));
  if (size === "phone") check(size, "H13", "everything to tap is at least 32 px tall on a phone", !tiny.length, tiny.join(" | "));
  await c.close();
});

/* ================= INSPECTION GUIDE ================= */
const st = p => p.evaluate(() => JSON.parse(localStorage.carguide1 || "{}"));
const toHome = async p => { for (let i = 0; i < 4 && (await st(p)).v && (await st(p)).v !== "home"; i++) { await p.locator("#app [data-go=home], #app [data-go=hub]").first().click(); await p.waitForTimeout(250); } }; // the guide reopens on the last screen
const startCar = async (p, name) => { await p.fill("#nm", name); await p.click("#nf button:last-of-type"); await p.waitForTimeout(350); };
const walk = async (p, size, id, choose) => { // answers every step; choose(step) gives the tile number to tap
  const seen = [];
  for (let i = 0; i < 80; i++) {
    const s = await st(p); if (s.v !== "step") break; seen.push(s.step);
    const k = choose(s.step); const tiles = p.locator("#app [data-tile]"); if (await tiles.count() > k && k >= 0) { await tiles.nth(k).click(); await p.waitForTimeout(60); }
    if (seen.length % 9 === 1) await noSide(size, id, p, "step " + s.step);
    await p.locator("#app [data-nav='1']").first().click(); await p.waitForTimeout(90);
  }
  return seen;
};
await run("I01", async (size, opt) => { // a clean car from start to result
  const c = await newCtx(opt), p = await open(c, "/inspect.html");
  clean(size, "I01", p, "guide opens"); await noSide(size, "I01", p, "guide home");
  await startCar(p, "2015 Mazda CX-5"); let s = await st(p);
  check(size, "I01", "Start asks what car it is", s.v === "type" && s.cars.length === 1 && s.cars[0].name === "2015 Mazda CX-5", s.v);
  await noSide(size, "I01", p, "what car is it"); await p.waitForTimeout(900);
  const guess = await p.evaluate(() => ({ mkt: document.querySelector("[data-cf=mkt]")?.value, yr: document.querySelector("[data-cf=yr]")?.value, list: document.querySelector("[data-cf=mkt]")?.options.length }));
  check(size, "I01", "the car list loads from the home page and the name picks Mazda CX-5, 2015", guess.list > 200 && guess.mkt === "Mazda|CX-5" && guess.yr === "2015", JSON.stringify(guess));
  await p.locator("button[data-go=hub]").last().click(); await p.waitForTimeout(300);
  check(size, "I01", "the hub lists eight areas", await p.locator("#app button[data-go=step][data-step]").count() >= 8, ""); await noSide(size, "I01", p, "hub");
  await p.locator("#app button[data-go=step][data-step=ready]").first().click(); await p.waitForTimeout(250);
  const seen = await walk(p, size, "I01", () => 0); s = await st(p);
  check(size, "I01", "36 steps, then the result", seen.length === 36 && new Set(seen).size === 36 && s.v === "res", `${seen.length} steps, ended on ${s.v}`);
  const res = await p.evaluate(() => document.querySelector("#app").innerText);
  check(size, "I01", "a car with every good answer looks good, with nothing to look at", /Looks good/.test(res) && /\b0\s*\n*\s*to look at/.test(res), res.slice(0, 200).replace(/\n+/g, " / "));
  await noSide(size, "I01", p, "result"); clean(size, "I01", p, "36 steps and result");
  // worth the money
  await p.fill("[data-cf=km]", "138000"); await p.dispatchEvent("[data-cf=km]", "change"); await p.waitForTimeout(250); await p.fill("[data-cf=ask]", "9500"); await p.dispatchEvent("[data-cf=ask]", "change"); await p.waitForTimeout(500);
  const worth = await p.evaluate(() => document.querySelector("#app").innerText);
  const homeMed = await (async () => { const h = await open(c, "/"); await pick(h, "Mazda", "CX-5", 2015, 138000, 9500); const v = await verdict(h); await h.close(); return Math.round(v.last.med); })();
  const said = (worth.match(/\$[\d,]{5,}/g) || []).map(x => +x.replace(/[$,]/g, ""));
  check(size, "I01", "the worth estimate gives the same typical price as the home page price check", said.some(x => Math.abs(x - homeMed) <= Math.max(60, homeMed * 0.005)), `home page says $${homeMed}; the guide shows ${said.slice(0, 8).join(", ")}`);
  check(size, "I01", "nothing reads NaN, undefined or null on the result", !/\bNaN\b|undefined|\bnull\b/.test(worth), (worth.match(/.{30}(NaN|undefined|null).{30}/) || [""])[0]);
  await noSide(size, "I01", p, "result with price");
  // the report file
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 8000 }).catch(() => null), p.locator("#app button:has-text('Save the full report')").click()]);
  let rep = ""; if (dl) rep = fs.readFileSync(await dl.path(), "utf8");
  check(size, "I01", "Save the full report gives a complete page with the car, the result and the mechanic advice", !!dl && /<!DOCTYPE html>/.test(rep) && /2015 Mazda CX-5 inspection report/.test(rep) && /mechanic inspect the car before you pay/.test(rep) && /<\/html>\s*$/.test(rep), dl ? rep.slice(0, 120) : "no file was offered");
  check(size, "I01", "the report names no outside address to load (it works with no signal)", !/<(script|link|img)[^>]+(src|href)="https?:/.test(rep), (rep.match(/<(script|link|img)[^>]+(src|href)="https?:[^"]+/) || [""])[0]);
  await p.reload(); await p.waitForTimeout(600); s = await st(p);
  check(size, "I01", "answers are still there after closing and opening", s.cars.length === 1 && Object.keys(s.cars[0].a || {}).length >= 30, `${s.cars.length} cars, ${Object.keys(s.cars[0]?.a || {}).length} answers`);
  clean(size, "I01", p, "worth, report, reload"); await c.close();
});
await run("I02", async (size, opt) => { // a bad car, a second car, compare, remove
  const c = await newCtx(opt), p = await open(c, "/inspect.html");
  await startCar(p, "2012 Toyota Corolla"); await p.locator("button[data-go=hub]").last().click(); await p.waitForTimeout(250);
  await p.locator("#app button[data-go=step][data-step=ready]").first().click(); await p.waitForTimeout(200);
  await walk(p, size, "I02", s => ["ready", "d0"].includes(s) ? 0 : 1); let s = await st(p);
  const bad = await p.evaluate(() => document.querySelector("#app").innerText);
  check(size, "I02", "a car with a fault at every step is not called good, and repair prices are shown", s.v === "res" && !/Looks good/.test(bad.slice(0, 300)) && /\$\d/.test(bad), bad.slice(0, 160).replace(/\n+/g, " / "));
  check(size, "I02", "nothing reads NaN, undefined or null on a bad result", !/\bNaN\b|undefined|\bnull\b/.test(bad), (bad.match(/.{40}(NaN|undefined|null).{40}/) || [""])[0]);
  await noSide(size, "I02", p, "bad result");
  await p.locator("#app [data-go=home]").first().click().catch(async () => { await p.locator("#app [data-go=hub]").first().click(); await p.waitForTimeout(200); await p.locator("#app [data-go=home]").first().click(); }); await p.waitForTimeout(300);
  if ((await st(p)).v !== "home") { await p.locator("#app [data-go=home]").first().click(); await p.waitForTimeout(300); }
  await startCar(p, "2015 Mazda CX-5"); await p.locator("button[data-go=hub]").last().click(); await p.waitForTimeout(250);
  await p.locator("#app button[data-go=step][data-step=ready]").first().click(); await p.waitForTimeout(200); await walk(p, size, "I02", () => 0);
  await p.locator("#app [data-go=hub]").first().click(); await p.waitForTimeout(200); await p.locator("#app [data-go=home]").first().click(); await p.waitForTimeout(300);
  s = await st(p); const home = await p.evaluate(() => document.querySelector("#app").innerText);
  check(size, "I02", "both cars are listed on the guide's first screen", s.cars.length === 2 && /Toyota Corolla/.test(home) && /Mazda CX-5/.test(home), home.slice(0, 200).replace(/\n+/g, " / "));
  const cmpBtn = p.locator("#app [data-go=cmp]").first(); check(size, "I02", "Compare is offered with two cars", await cmpBtn.count() === 1, "");
  if (await cmpBtn.count()) { await cmpBtn.click(); await p.waitForTimeout(400); const t = await p.evaluate(() => document.querySelector("#app").innerText);
    check(size, "I02", "the comparison puts the clean car first and marks the best values", /2015 Mazda CX-5 is your best choice|Best so far: 2015 Mazda CX-5/.test(t) && /Best/.test(t) && !/\bNaN\b|undefined|\bnull\b/.test(t), t.slice(0, 200).replace(/\n+/g, " / "));
    await noSide(size, "I02", p, "comparison"); }
  clean(size, "I02", p, "two cars and compare"); await c.close();
});
await run("H14", async (size, opt) => { // auctions, deep report and compare (added to the page 25 and 26 Dec 2026)
  const c = await newCtx(opt), p = await open(c, "/");
  const a = await p.evaluate(async () => { const l = L(), cards = AUC.map(x => { x._ty = aucTyp(x); x._m = aucMaint(x); x._c = x.p ? x.p + aucFee(x) : 0; x._g = null; return aucCard(x, l); }); const mh = AUC.filter(x => x.src === "mh").length;
    return { n: AUC.length, mh, img: cards.filter(e => e.querySelector("img")).length, src: [...new Set(cards.flatMap(e => [...e.querySelectorAll("img")].map(i => new URL(i.src).host + " " + i.referrerPolicy + " " + !!i.alt)))], svg: cards.filter(e => e.querySelector(".aupic svg path")).length, bad: cards.filter(e => /\bNaN\b|undefined/.test(e.textContent)).length, shown: document.querySelectorAll("#auL .auc").length }; });
  check(size, "H14", ON ? "every Manheim auction car asks for its photo without telling the page address; the others show a drawing" : "every auction car shows a drawing, never a photo", a.n > 400 && a.shown > 0 && !a.bad && (ON ? a.img === a.mh && a.svg === a.n - a.mh && a.src.join() === "img.manheim.com.au no-referrer true" : a.img === 0 && a.svg === a.n), JSON.stringify(a));
  await pick(p, "Mazda", "CX-5", 2015, 138000, 9500);
  const z = await p.evaluate(() => ({ shown: !!zBox.offsetParent, dots: zpS.querySelectorAll(".pt").length, text: zBox.innerText })); check(size, "H14", "the deep report opens with its chart and no broken numbers", z.shown && z.dots >= 3 && !/\bNaN\b|undefined/.test(z.text), JSON.stringify(z).slice(0, 300));
  await p.click("#cmAdd"); await pick(p, "Toyota", "Corolla", 2012, 150000, 9000); await p.click("#cmAdd"); await p.waitForTimeout(200);
  const m = await p.evaluate(() => ({ shown: !!mBox.offsetParent, heads: mTb.querySelectorAll("tr:first-child th").length, text: mBox.innerText })); check(size, "H14", "two cars can be compared side by side", m.shown && /CX-5/.test(m.text) && /Corolla/.test(m.text) && !/\bNaN\b|undefined/.test(m.text), JSON.stringify(m).slice(0, 300));
  await p.reload(); await p.waitForTimeout(600); check(size, "H14", "the compared cars are still there after a reload", await p.evaluate(() => /CX-5/.test(mBox.innerText) && /Corolla/.test(mBox.innerText)), "");
  await noSide(size, "H14", p, "auctions, deep report and compare"); clean(size, "H14", p, "auctions, deep report and compare"); await c.close();
});
await run("H15", async (size, opt) => { // an odometer that cannot be right: the car stays, the figure is used nowhere
  const c = await newCtx(opt), p = await open(c, "/");
  const s = await p.evaluate(() => { const r = SEED.filter(x => x.kq); rankAll(); let used = 0, oks = 0; for (let y = 2001; y <= 2008; y++) for (let km = 0; km <= 5e6; km += 50000) { const x = compare({ mk: r[0].mk, md: r[0].md, b: "", y, km, p: 15000, g: "A", f: "D", s: "p" }); if (x.ok) oks++; if (x.use.includes(r[0])) used++; } return { n: r.length, km: String(r[0].km), y: r[0].y, mk: r[0].mk, md: r[0].md, pct: rvPct(r[0]), rank: rankOf(r[0]), used, oks }; });
  check(size, "H15", "one car has its odometer to be confirmed, with no price comparison and no score, and no other car is compared with it", s.n === 1 && s.km === "NaN" && s.pct === null && s.rank === null && s.oks > 0 && s.used === 0, JSON.stringify(s));
  await p.evaluate(() => { rFilt.open = true; }); await p.selectOption("#rMk", s.mk); await p.selectOption("#rMd", s.md); const { mark, drawn } = listDrawn(p); await p.fill("#rYt", String(s.y)); await mark(); await p.dispatchEvent("#rYt", "change"); await drawn();
  for (const so of ["km", "kd", "rank", "pa"]) { await mark(); await setSort(p, so); await drawn();
    const t = await p.evaluate(() => { while (rTb.rows.length < 3000 && !rMore.closest(".hide") && rMore.offsetParent) { const n = rTb.rows.length; rMore.click(); if (rTb.rows.length === n) break; } const all = [...rTb.rows].map(x => x.innerText); return { n: all.filter(x => /km to be confirmed/.test(x)).length, last: /km to be confirmed/.test(all.at(-1) || ""), bad: all.filter(x => /NaN|4,200,000/.test(x)).length, sum: rSum.innerText }; });
    check(size, "H15", `the list shows it once as "km to be confirmed", sorted by ${so}`, t.n === 1 && !t.bad && !/NaN/.test(t.sum) && (!/^k/.test(so) || t.last), JSON.stringify(t)); }
  await p.fill("#rKm", "300000"); await mark(); await p.dispatchEvent("#rKm", "change"); await drawn(); check(size, "H15", "a kilometre filter leaves it out", !/to be confirmed/.test(await p.evaluate(() => rTb.innerText)), "");
  await p.evaluate(() => openCar(SEED.find(r => r.kq))); await p.waitForTimeout(400);
  const v = await p.evaluate(() => ({ text: vBox.innerText, km: document.querySelector("#km").value, deep: !!zBox.offsetParent, ad: adRow.querySelectorAll("a").length, all: document.body.innerText })); check(size, "H15", "opened, it says why there is no comparison and links to the advert", /cannot be right/.test(v.text) && v.km === "" && !v.deep && v.ad >= 1 && !/NaN|4,200,000/.test(v.all), v.text.slice(0, 250));
  await p.evaluate(() => { document.querySelector("#km").value = "250000"; }); await p.click("#f button[type=submit], #f button:not([type])"); await p.waitForTimeout(400); const w = await verdict(p); check(size, "H15", "with a figure typed in, the car is checked like any other", w.last.c.km === 250000 && !/cannot be right/.test(w.text), JSON.stringify(w).slice(0, 200));
  await p.click("#lang-ar"); await p.waitForTimeout(300); await p.evaluate(() => openCar(SEED.find(r => r.kq))); await p.waitForTimeout(300); check(size, "H15", "the same in Arabic", await p.evaluate(() => /العداد/.test(vText.textContent) && !/NaN/.test(document.body.innerText)), "");
  clean(size, "H15", p, "an odometer to be confirmed"); await noSide(size, "H15", p, "an odometer to be confirmed"); await c.close();
});
await run("I05", async (size, opt) => { // the guide's own example photos (Wikimedia Commons), on or off
  const c = await newCtx(opt), p = await open(c, "/inspect.html");
  const keys = await p.evaluate(() => Object.fromEntries(Object.entries(REAL).map(([id, o]) => [id, Object.keys(o)]))), r = { tried: 0, shown: 0, credit: 0, drawn: 0, bad: [] };
  await startCar(p, "2012 Toyota Corolla"); await p.locator("button[data-go=hub]").last().click(); await p.waitForTimeout(250);
  await p.locator("#app button[data-go=step][data-step=ready]").first().click(); await p.waitForTimeout(200);
  for (let i = 0; i < 80; i++) { const s = await st(p); if (s.v !== "step") break;
    for (const k of keys[s.step] || []) { const t = p.locator(`#app [data-tile="${k}"]`); r.tried++; if (await t.locator("svg").count()) r.drawn++; await t.click(); await p.waitForTimeout(80);
      const o = await p.evaluate(async () => { const f = [...document.querySelectorAll("#app figure.real")]; let ok = 0; for (const x of f) { const i = x.querySelector("img"); await i.decode().catch(() => {}); if (i.naturalWidth) ok++; } const empty = [...document.querySelectorAll("#app .why")].some(w => !w.textContent.replace(w.querySelector("b")?.textContent || "", "").trim()); return { n: f.length, ok, credit: f.filter(x => /^Photo: .+, .+, Wikimedia Commons$/.test(x.querySelector("small").textContent)).length, empty }; });
      if (o.ok !== o.n || o.empty) r.bad.push(s.step + k); r.shown += o.n; r.credit += o.credit; await t.click(); await p.waitForTimeout(40); }
    await p.locator("#app [data-nav='1']").first().click(); await p.waitForTimeout(60); }
  check(size, "I05", ON ? "all 16 example photos show, each with its author and source" : "no example photo shows, and every step still has its own drawing", r.tried === 16 && r.drawn === 16 && !r.bad.length && (ON ? r.shown === 16 && r.credit === 16 : r.shown === 0), JSON.stringify(r));
  clean(size, "I05", p, "example photos"); await c.close();
});
await run("I03", async (size, opt) => { // VIN typed, car sent from the home page, odd text, scan report
  const c = await newCtx(opt), p = await open(c, "/inspect.html#" + new URLSearchParams({ car: "Toyota HiLux 2014", mkt: "Toyota|HiLux", year: "2014", km: "200000", trim: "SR5", vin: "", price: "20000", gear: "M", fuel: "D" }));
  let s = await st(p); const car = s.cars[0] || {};
  check(size, "I03", "a car sent from the price check arrives with its year, km, price, diesel and manual", s.v === "hub" && car.name === "Toyota HiLux 2014" && car.eng === "d" && car.gear === "m" && car.ask === "20000" && car.km === "200000" && car.yr === "2014" && car.mkt === "Toyota|HiLux", JSON.stringify({ v: s.v, name: car.name, eng: car.eng, gear: car.gear, ask: car.ask, km: car.km, yr: car.yr, mkt: car.mkt }));
  check(size, "I03", "the address is tidied so a reload does not add the car twice", !(await p.evaluate(() => location.hash)), ""); await p.reload(); await p.waitForTimeout(500); check(size, "I03", "one car after a reload", (await st(p)).cars.length === 1, "");
  await p.locator("#app [data-go=vin]").first().click(); await p.waitForTimeout(300); await noSide(size, "I03", p, "VIN screen");
  const box = p.locator("#app #vn").first();
  await box.fill("MR0FZ29G401234567"); await box.press("Enter"); await p.waitForTimeout(500); s = await st(p);
  check(size, "I03", "a typed VIN is kept", s.cars[0].vin === "MR0FZ29G401234567", JSON.stringify(s.cars[0].vin));
  const page2 = await open(c, "/inspect.html#" + new URLSearchParams({ car: `<img src=x onerror="window.__xss=1">`, mkt: `"><script>window.__xss=2</script>|x`, year: "<b>", km: "1e9", trim: "<i>", vin: "<svg/onload=window.__xss=3>", price: "abc", gear: "<", fuel: "<" }));
  await page2.waitForTimeout(400); for (const go of ["res", "home"]) { await page2.locator(`#app [data-go=${go}]`).first().click().catch(() => {}); await page2.waitForTimeout(300); }
  check(size, "I03", "text in a link from outside is never run as code", await page2.evaluate(() => !window.__xss && !document.querySelector("#app img[src=x], #app script")), await page2.evaluate(() => String(window.__xss))); clean(size, "I03", page2, "odd link"); await page2.close();
  // Belya Scan report pasted as text
  await p.goto(S.base + "/inspect.html"); await p.waitForTimeout(400); await toHome(p); await p.locator("#app [data-car]").first().click(); await p.waitForTimeout(300); await p.locator("#app [data-go=res]").first().click(); await p.waitForTimeout(300);
  await p.locator("#app [data-go=scan]").first().click(); await p.waitForTimeout(300); await noSide(size, "I03", p, "add a scan");
  const ta = p.locator("#app textarea").first();
  await ta.fill("hello this is not a report"); await p.locator("#app [data-addscan]").first().click(); await p.waitForTimeout(300);
  check(size, "I03", "text that is not a scan report is refused with a plain message", /not a full Belya Scan report/.test(await p.evaluate(() => document.getElementById("toast").textContent)) && !(await st(p)).cars[0].scan, await p.evaluate(() => document.getElementById("toast").textContent));
  const report = ["Belya Scan: Toyota Hilux <img src=x onerror=window.__xss=5>", "24 Dec 2026 10:00", "VIN in computer: MR0FZ29G401234567", "Dash: 201,500 km", "RESULT: Get a repair price first", "- Engine fault stored. P0401 exhaust gas recirculation flow <b>low</b>", "CODES", "P0401 Exhaust gas recirculation flow insufficient [Engine: stored]", "U0100 Lost communication with engine computer [Body: history]", "UNITS READ", "Engine: 1 code(s)", "ABS: no codes"].join("\n");
  await ta.fill(report); await p.locator("#app [data-addscan]").first().click(); await p.waitForTimeout(400); s = await st(p); const t = await p.evaluate(() => document.querySelector("#app").innerText);
  check(size, "I03", "a scan report is read: result, engine code and both units", s.v === "res" && s.cars[0].scan?.level === 2 && s.cars[0].codes.includes("P0401") && s.cars[0].scan.units.length === 2 && /P0401/.test(t) && /Get a repair price first/.test(t), JSON.stringify(s.cars[0].scan || {}).slice(0, 200));
  check(size, "I03", "text inside a scan report is never run as code", await p.evaluate(() => !window.__xss && !document.querySelector("#app img[src=x]")), "");
  await noSide(size, "I03", p, "result with a scan"); clean(size, "I03", p, "VIN, link and scan"); await c.close();
});
await run("I04", async (size, opt) => { // reading a VIN from a photo, on the device
  const c = await newCtx(opt), p = await open(c, "/inspect.html");
  const png = await p.evaluate(() => { const v = document.createElement("canvas"); v.width = 1600; v.height = 420; const x = v.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1600, 420); x.fillStyle = "#111"; x.font = "bold 96px 'Courier New', monospace"; x.fillText("JM0KE103100123456", 150, 240); return v.toDataURL("image/png").split(",")[1]; });
  await startCar(p, "Mazda"); await p.locator("button[data-go=hub]").last().click(); await p.waitForTimeout(250); await p.locator("#app [data-go=vin]").first().click(); await p.waitForTimeout(300);
  const input = p.locator("#app input[type=file]").first();
  check(size, "I04", "the VIN screen offers a photo", await input.count() === 1, "");
  if (await input.count()) { await input.setInputFiles({ name: "vin.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
    let vin = ""; for (let i = 0; i < 90 && !vin; i++) { await p.waitForTimeout(1000); vin = (await st(p)).cars[0].vin || ""; if (/could not be read|No VIN could be read/.test(await p.evaluate(() => document.querySelector("#app").innerText))) break; }
    check(size, "I04", "a clear photo of a VIN is read on the device with no outside service", vin === "JM0KE103100123456" && c.blocked.every(u => /fonts\.g/.test(u)), `read "${vin}"; ${(await p.evaluate(() => document.querySelector("#app").innerText)).slice(0, 160).replace(/\n+/g, " / ")}; blocked: ${[...new Set(c.blocked.map(u => new URL(u).host))].join(",")}`); }
  clean(size, "I04", p, "reading a VIN"); await c.close();
});

/* ================= APP PAGE AND NO SIGNAL ================= */
await run("A01", async (size, opt) => {
  const c = await newCtx(opt), p = await open(c, "/app.html");
  clean(size, "A01", p, "app page"); await noSide(size, "A01", p, "app page");
  const t0 = await p.evaluate(() => document.body.innerText); check(size, "A01", "the app page explains how to add Belya to the home screen", /home screen/i.test(t0) && t0.length > 150, t0.slice(0, 120));
  if (size === "desktop") check(size, "A01", "a computer is shown the QR code for the phone", await p.evaluate(() => !!document.querySelector("#qr img")?.naturalWidth && !!qr.offsetParent), "");
  await p.locator("[data-l=ar]").click(); await p.waitForTimeout(200); check(size, "A01", "Arabic works on the app page", await p.evaluate(() => document.documentElement.dir === "rtl" && /[\u0600-\u06FF]/.test(document.querySelector("h1").textContent)), ""); await noSide(size, "A01", p, "app page in Arabic");
  await c.close();
  const ci = await newCtx({ ...opt, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }), pi = await open(ci, "/app.html");
  if (size === "phone") check(size, "A01", "an iPhone is shown the Share, Add to Home Screen steps", await pi.evaluate(() => !!ios.offsetParent), ""); clean(size, "A01", pi, "app page on iPhone"); await ci.close();
});
/* ---------- repair calculator, my auction cars, ended auctions (27 Dec 2026). Desktop at 1440 x 900, both languages, clock set by the test ---------- */
const big = (size, opt) => size === "desktop" ? { viewport: { width: 1440, height: 900 } } : opt, at = (c, t) => c.clock.setFixedTime(new Date(t + "+10:00"));
const lang = async (p, l) => { await p.evaluate(l => document.getElementById("lang-" + l).click(), l); await p.waitForTimeout(250); };
const cardN = p => p.evaluate(() => ({ cards: document.querySelectorAll("#auL .auc").length, end: auEnd.textContent, listed: AUC.filter(BelyaRepairUI.listed).length, priced: AUC.filter(a => a.p > 0 && BelyaRepairUI.listed(a)).length }));
const lineOf = (p, f) => p.locator(`#rcLines .rl[data-f="${f}"]`);
await run("R01", async (size, opt) => { // report, calculator, totals, reload, export and import
  for (const l of ["en", "ar"]) {
    const c = await newCtx(big(size, opt), { acceptDownloads: true }), T = `${l}: `; await at(c, "2026-12-27T12:00"); let p = await open(c, "/"); await lang(p, l);
    const box = AUCBOX => p.locator(AUCBOX);
    await p.locator("#auL .austar").first().click(); await p.waitForTimeout(150);
    check(size, "R01", T + "the star puts the car in my auction cars", await p.evaluate(() => document.querySelectorAll("#fvL .auc").length === 1 && document.querySelector("#auL .austar").getAttribute("aria-pressed") === "true"), "");
    await p.locator("#fvL [data-open]").first().click(); await p.waitForTimeout(150); await p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; r.lines = []; BelyaRepairUI.render(); });
    await p.fill("#rcTa", l === "ar" ? "فحمات الفرامل تالفة. صوت في المحرك. شيء لا نعرفه" : "Front brake pads worn. Engine noise. Zebra <img src=x onerror=window.__xss=1>"); await p.click("#rcRead"); await p.waitForTimeout(200);
    check(size, "R01", T + "the report gives two faults and one line to place by hand; the noise is marked vague", await p.evaluate(() => document.querySelectorAll("#rcLines .rl").length === 2 && document.querySelectorAll("#rcLeft>div").length === 1 && !document.querySelector('[data-f=enoise] .vg').classList.contains("hide") && document.querySelector('[data-f=brakep] .vg').classList.contains("hide")), await p.evaluate(() => rcM.textContent));
    await p.locator("#rcLeft select").selectOption("rust"); await p.waitForTimeout(200); check(size, "R01", T + "a line placed by hand becomes a fault", await p.evaluate(() => !!document.querySelector('[data-f=rust]') && !document.getElementById("rcLeft")), "");
    await lineOf(p, "rust").locator(".rs button").last().click(); await lineOf(p, "enoise").locator(".rs button").last().click(); await p.waitForTimeout(150);
    // brakes: pads 80, discs 120 (wrecker 50), 1 to 2.5 hours at $100 = 300 to 450, wrecker 230 to 380
    await p.locator("#rcBox .grid input[inputmode=decimal]").first().fill("100"); const n = lineOf(p, "brakep").locator(".rp input[inputmode=decimal]"); await n.nth(1).fill("80"); await n.nth(4).fill(l === "ar" ? "١٢٠" : "120"); await n.nth(5).fill("50"); await p.waitForTimeout(100);
    const tot = (await p.locator("#rcTot").innerText()).replace(/[\u2066\u2069]/g, ""); check(size, "R01", T + "the total is the one worked out by hand, with the warning beside it", tot.includes("$300 – $450") && tot.includes("$230 – $380") && (l === "ar" ? /ليس عرض سعر/ : /Not a quote, not an inspection/).test(tot), tot);
    const links = await p.evaluate(() => [...document.querySelectorAll("#rcBox a:not(.src)")].map(a => [a.href, a.target, a.rel])); check(size, "R01", T + "part and map links are plain links that open in a new tab", links.length === 5 && links.every(x => /^https:\/\/www\.google\.com\/(search|maps\/search)/.test(x[0]) && x[1] === "_blank" && /noopener/.test(x[2])), JSON.stringify(links));
    check(size, "R01", T + "the message to the mechanic names the car and the work", /Front brake pads and discs/.test(await p.inputValue("#rcMsg")) && /could you please give me a price/.test(await p.inputValue("#rcMsg")), "");
    await noSide(size, "R01", p, T + "calculator open");
    const tiny = await p.evaluate(() => [...document.querySelectorAll("#rcBox,#fvBox")].flatMap(s => [...s.querySelectorAll("a,button,select,input,textarea,summary")]).filter(e => e.offsetParent && !(e.type === "checkbox" || e.type === "file")).filter(e => e.getBoundingClientRect().height < 43).map(e => e.textContent.slice(0, 20) + e.getBoundingClientRect().height)); check(size, "R01", T + "everything to tap in the new parts is 44 px high", !tiny.length, tiny.slice(0, 5).join(" | "));
    const names = await p.evaluate(() => [...document.querySelectorAll("#rcBox,#fvBox,#auL")].flatMap(s => [...s.querySelectorAll("input,select,textarea,button")]).filter(e => !(e.getAttribute("aria-label") || e.textContent.trim() && e.tagName === "BUTTON" || e.labels && [...e.labels].some(x => x.textContent.trim()))).length); check(size, "R01", T + "every field and button has a name", names === 0, names);
    const sv = await p.evaluateHandle(() => mcSave); await lineOf(p, "brakep").locator(".rp input[inputmode=decimal]").nth(1).fill("81"); await lineOf(p, "brakep").locator(".rp input[inputmode=decimal]").nth(1).fill("80"); await p.waitForTimeout(400);
    check(size, "R01", T + "typing a price redraws the car's card but not the mechanic form, so no tap is lost", await p.evaluate(b => b === mcSave && b.isConnected && /300/.test(fvL.innerText), sv), ""); await p.evaluate(() => { mcBox.open = true; bkBox.open = true; }); await p.fill("#mcN", "Sample Mechanic"); await p.fill("#mcR", "95"); await p.click("#mcSave"); await p.waitForTimeout(200); check(size, "R01", T + "a mechanic is kept and the rate can be used for the car", await p.evaluate(() => /Sample Mechanic/.test(mcBox.textContent) && [...document.querySelectorAll("#rcBox select")].some(s => /Sample Mechanic/.test(s.textContent))), "");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#fvEx")]); const file = fs.readFileSync(await dl.path());
    await p.reload(); await p.waitForTimeout(500); const kept = () => p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; return r && [r.rate, r.lines.length, r.lines[0].parts.map(x => [x.nw, x.wr]).join(";"), BelyaRepairUI.data.mech.length].join("|"); });
    check(size, "R01", T + "after a reload the car, prices and mechanic are still there", await kept() === "100|1|80,;120,50|1", await kept());
    await p.evaluate(() => localStorage.removeItem("ccrepair")); await p.reload(); await p.waitForTimeout(500); const none = await p.evaluate(() => Object.keys(BelyaRepairUI.data.fav).length);
    await p.setInputFiles("#fvFi", { name: "belya.json", mimeType: "application/json", buffer: file }); await p.waitForTimeout(300); check(size, "R01", T + "an export brought into an empty browser gives the same list", none === 0 && await kept() === "100|1|80,;120,50|1", await kept());
    await p.setInputFiles("#fvFi", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") }); await p.waitForTimeout(200); check(size, "R01", T + "another file is refused and changes nothing", await kept() === "100|1|80,;120,50|1", "");
    await noSide(size, "R01", p, T + "my cars and mechanics"); check(size, "R01", T + "the page reads in the right direction and no key name shows", await p.evaluate(l => document.documentElement.dir === (l === "ar" ? "rtl" : "ltr") && !/undefined|NaN|\{\w\}/.test(fvBox.innerText + auBox.innerText), l), "");
    check(size, "R01", T + "nothing typed runs as code, and only fonts are asked from other sites", !(await p.evaluate(() => window.__xss)) && c.blocked.every(u => /fonts\.(googleapis|gstatic)\.com|images\.gumtree|img\.manheim/.test(u)), c.blocked.slice(0, 3).join()); clean(size, "R01", p, T + "repair calculator"); await c.close();
  }
});
await run("R02", async (size, opt) => { // ended auctions, before and after 6:00 pm on 27 December 2026 in Brisbane
  for (const l of ["en", "ar"]) {
    const c = await newCtx(big(size, opt)), T = `${l}: `; await at(c, "2026-12-27T17:59"); const p = await open(c, "/"); await lang(p, l); const a = await cardN(p);
    check(size, "R02", T + "one minute before the end the 134 priced cars are listed", a.priced === 134 && a.listed === 497 && a.cards > 0, JSON.stringify(a));
    await p.locator("#auL .austar").first().click(); await at(c, "2026-12-27T18:00"); await p.evaluate(() => BelyaRepairUI.tick()); await p.waitForTimeout(300); const b = await cardN(p);
    check(size, "R02", T + "at the end time they leave the list by themselves, and the list is not left empty", b.priced === 0 && b.listed === 363 && b.cards > 0 && b.end.includes("134"), JSON.stringify(b));
    const f = await p.evaluate(() => ({ live: document.querySelectorAll("#fvL .auc").length, end: document.querySelectorAll("#fvE .auc").length, t: document.getElementById("fvE")?.innerText || "" })); check(size, "R02", T + "the favourite moves to Ended with a message and its clearing date", f.live === 0 && f.end === 1 && (l === "ar" ? /انتهى المزاد/ : /Auction ended[\s\S]*Will be cleared on/).test(f.t), JSON.stringify(f));
    await noSide(size, "R02", p, T + "ended group"); await at(c, "2027-01-03T17:59"); await p.reload(); await p.waitForTimeout(400); const six = await p.evaluate(() => document.querySelectorAll("#fvE .auc").length); await at(c, "2027-01-03T18:00"); await p.reload(); await p.waitForTimeout(400); const seven = await p.evaluate(() => [document.querySelectorAll("#fvE .auc").length, fvM.textContent]);
    check(size, "R02", T + "it is cleared after seven days, with a message, not before", six === 1 && seven[0] === 0 && seven[1].length > 10, JSON.stringify([six, seven])); clean(size, "R02", p, T + "ended auctions"); await c.close();
  }
});
await run("R03", async (size, opt) => { // a picture of a report, a PDF, saving blocked, and the page without the calculator files
  let c = await newCtx(big(size, opt)); await at(c, "2026-12-27T12:00"); let p = await open(c, "/"); await p.locator("#auL .rc").first().click(); await p.waitForTimeout(200);
  await p.setInputFiles("#rcFi", { name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 x") }); await p.waitForTimeout(200); check(size, "R03", "a PDF gets a plain message on what to do", /PDF cannot be read here yet/.test(await p.innerText("#rcM")), await p.innerText("#rcM"));
  const png = await p.evaluate(() => { const v = document.createElement("canvas"); v.width = 1000; v.height = 320; const g = v.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1000, 320); g.fillStyle = "#000"; g.font = "44px Arial"; ["Clutch slipping", "Windscreen cracked", "Engine noise when cold"].forEach((t, i) => g.fillText(t, 40, 80 + i * 90)); return v.toDataURL("image/png").split(",")[1]; });
  await p.setInputFiles("#rcFi", { name: "report.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }); await p.waitForFunction(() => /Check it, correct it/.test(rcM.textContent), null, { timeout: 90000 }); await p.click("#rcRead"); await p.waitForTimeout(300);
  check(size, "R03", "a picture of a report is read on the device and gives its three faults", await p.evaluate(() => ["clutch", "glass", "enoise"].every(f => document.querySelector(`[data-f=${f}]`))), await p.inputValue("#rcTa")); clean(size, "R03", p, "picture and PDF"); await c.close();
  c = await newCtx(big(size, opt)); p = await open(c, "/", () => { const no = () => { throw new DOMException("denied", "SecurityError"); }; Storage.prototype.setItem = no; Storage.prototype.getItem = no; }); await p.locator("#auL .austar").first().click(); await p.waitForTimeout(200);
  check(size, "R03", "with saving blocked the star works and a warning shows", await p.evaluate(() => document.querySelectorAll("#fvL .auc").length === 1 && !!fvNo.offsetParent), ""); clean(size, "R03", p, "saving blocked"); await c.close();
  c = await newCtx(big(size, opt)); await c.route(/\/repair[\w-]*\.js$/, r => r.abort()); p = await open(c, "/"); check(size, "R03", "without the calculator files the auction list still works and no empty section shows", await p.evaluate(() => document.querySelectorAll("#auL .auc").length > 0 && !fvBox.offsetParent), ""); clean(size, "R03", p, "calculator files missing"); await c.close();
});
await run("R04", async (size, opt) => { // must fix 2 of the review of 27 Dec 2026: what a box shows and what the total uses always agree
  for (const l of ["en", "ar"]) {
    const c = await newCtx(big(size, opt)), T = `${l}: `; await at(c, "2026-12-27T12:00"); const p = await open(c, "/"); await lang(p, l); await p.locator("#auL .rc").first().click(); await p.waitForTimeout(150);
    await p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; r.lines = []; BelyaRepairUI.render(); }); await p.fill("#rcTa", "2 tyres worn"); await p.click("#rcRead"); await p.waitForTimeout(150);
    const card = lineOf(p, "tyre"), box = { count: card.locator("input[inputmode=decimal]").nth(0), least: card.locator("input[inputmode=decimal]").nth(1), most: card.locator("input[inputmode=decimal]").nth(2), quote: card.locator("input[inputmode=decimal]").nth(3), qty: card.locator("input[inputmode=decimal]").nth(4), nw: card.locator("input[inputmode=decimal]").nth(5), wr: card.locator("input[inputmode=decimal]").nth(6), rate: p.locator("#rcBox .grid input[inputmode=decimal]").first() };
    const good = { count: "2", least: "1", most: "3", quote: "", qty: "2", nw: "150", wr: "60", rate: "100" }, top = { count: 99, least: 500, most: 500, quote: 1e6, qty: 99, nw: 1e6, wr: 1e6, rate: 2000 };
    const reset = async () => { for (const k in good) await box[k].fill(good[k]); };
    /* reads only what is on the screen, works the total out again, and compares */
    const agree = () => p.evaluate(() => {
      const card = document.querySelector('[data-f=tyre]'), I = [...card.querySelectorAll("input[inputmode=decimal]")], rate = document.querySelector("#rcBox .grid input[inputmode=decimal]"), clean = s => s.replace(/[\u2066\u2069]/g, "");
      const see = i => { const h = i.parentElement.querySelector(".bx").textContent; if (i.getAttribute("aria-invalid") === "true") { const m = /([\d.]+)\.$/.exec(h); return { n: m ? +m[1] : null, bad: true, h }; } const v = i.value.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[$,]/g, ""); if (v) return { n: +v, h }; const m = /([\d.]+)$/.exec(h); return { n: m ? +m[1] : null, empty: true, h, ph: i.placeholder }; };
      const [ct, a, b, q, n, nw, wr] = I.map(see), rt = see(rate), lab = q.n !== null ? [q.n, q.n] : rt.n !== null ? [Math.min(a.n, b.n) * rt.n, Math.max(a.n, b.n) * rt.n] : null;
      const m = x => "$" + Math.round(x).toLocaleString("en-AU"), want = price => { if (n.n > 0 && price === null || !lab) return null; const s = (n.n > 0 ? price * n.n : 0); const lo = m(s + lab[0]), hi = m(s + lab[1]); return lo === hi ? lo : lo + " – " + hi; };
      const shown = [...card.querySelectorAll(".rsum b")].map(e => clean(e.textContent)), tot = [...document.querySelectorAll("#rcTot .rsum b")].map(e => clean(e.textContent)), wn = want(nw.n), ww = want(wr.n ?? nw.n), guide = clean(card.innerText);
      return { ok: (wn === null ? /Built-in guide|No price yet, not in the total|دليل بلية|بلا سعر، غير محسوب/.test(guide) || /Only the prices typed so far|الأسعار المكتوبة حتى الآن فقط/.test(guide) && nw.n !== null && shown[0].endsWith(m(nw.n * n.n)) && shown[0] !== m(nw.n * n.n) : shown[0] === wn && tot[0] === wn) && (wr.n === null || n.n === 0 || ww === null || shown[1] === ww && tot[1] === ww), wn, ww, shown, tot, see: [ct, a, b, q, n, nw, wr, rt] }; });
    const wrong = [], hints = []; for (const k in box) for (const [name, v] of [["emptied", ""], ["zero", "0"], ["negative", "-5"], ["letters", "abc"], ["very large", "999999999999"], ["just too large", String(top[k] + 1)], ["pasted text", "about 5 to 10 hours"], ["two readings", "1.200,50"], ["Arabic digits", "٤"], ["spaces", "   "]]) {
      await reset(); await box[k].fill(v); const typing = await agree(); await box[k].blur(); const left = await agree(); if (!typing.ok || !left.ok) wrong.push([k, name, typing.ok ? left : typing]);
      const i = ["count", "least", "most", "quote", "qty", "nw", "wr", "rate"].indexOf(k), st = left.see[i], refuse = ["negative", "letters", "very large", "just too large", "pasted text", "two readings"].includes(name) || name === "zero" && k === "count"; if (!!st.bad !== refuse) hints.push([k, name, st]); if ((name === "emptied" || name === "spaces") && !(st.h || st.ph)) hints.push([k, name, "nothing said"]);
      if (name === "emptied" && ["count", "least", "most", "qty"].includes(k) && await box[k].inputValue() === "") hints.push([k, "the guide figure did not come back"]);
    }
    check(size, "R04", T + "8 boxes, 10 kinds of input each, while typing and after leaving: the total is the sum of what the screen shows", !wrong.length, JSON.stringify(wrong.slice(0, 2))); check(size, "R04", T + "each refused or empty box says so beside it", !hints.length, JSON.stringify(hints.slice(0, 3)));
    await reset(); await box.least.fill("1.25"); await box.most.fill("2.75"); await box.rate.fill("120.40"); await box.most.fill(""); await box.most.blur(); check(size, "R04", T + "the reviewer's case: emptying most hours brings back the guide figure (1 hour for two tyres), in the box and in the total", await box.most.inputValue() === "1" && (await agree()).ok, await box.most.inputValue());
    await noSide(size, "R04", p, T + "every box filled"); const est = await p.evaluate(() => [...document.querySelectorAll("#rcLines .rl")].every(e => /Estimate only\. Not a quote|تقدير فقط\. ليس عرض سعر/.test(e.querySelector(".est")?.textContent || ""))); check(size, "R04", T + "each repair's own total says it is an estimate, not a quote", est, ""); clean(size, "R04", p, T + "odd input in every box"); await c.close();
  }
});
await run("R05", async (size, opt) => { // finished work, no answers, and cars with no closing time
  for (const l of ["en", "ar"]) {
    const c = await newCtx(big(size, opt)), T = `${l}: `; await at(c, "2026-12-27T12:00"); const p = await open(c, "/"); await lang(p, l); await p.locator("#auL .rc").first().click(); await p.waitForTimeout(150); await p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; r.lines = []; BelyaRepairUI.render(); });
    await p.fill("#rcTa", l === "ar" ? "تم تغيير المحرك\nالصدأ: لا\nتسريب زيت: لا يوجد" : "Engine replaced 2022\nHail: no\nRust: none\nTiming belt replaced at 100,000 km\nWindscreen replaced 2024"); await p.click("#rcRead"); await p.waitForTimeout(200);
    const o = await p.evaluate(() => ({ lines: document.querySelectorAll("#rcLines .rl").length, done: document.querySelectorAll("#rcDone>div").length, tot: rcTot.innerText })); check(size, "R05", T + "finished work is shown in its own list and adds nothing to the total", o.lines === 0 && o.done === (l === "ar" ? 1 : 3) && !/\$/.test(o.tot), JSON.stringify(o));
    await p.locator("#rcDone select").first().selectOption("engrep"); await p.waitForTimeout(150); check(size, "R05", T + "the user can still say that one of them is a fault", await lineOf(p, "engrep").count() === 1, "");
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => { auPr.checked = false; auPr.dispatchEvent(new Event("change")); auHo.value = "gr"; auHo.dispatchEvent(new Event("change")); }); const n = () => p.evaluate(() => [document.querySelectorAll("#auL .auc").length, auL.innerText, auEnd.textContent]); const a = await n();
    check(size, "R05", T + "a car with no closing time says so", (l === "ar" ? /موعد الإغلاق غير معروف/ : /No closing time known/).test(a[1]), a[1].slice(0, 200)); await p.locator("#auL .austar").first().click(); await p.locator("#auL .auc .rlk").first().click(); await p.waitForTimeout(200); const b = await n();
    check(size, "R05", T + "marking it as ended takes it out of the list and moves the favourite to Ended", b[0] === a[0] - 1 && await p.evaluate(() => document.querySelectorAll("#fvE .auc").length) === 1, JSON.stringify([a[0], b[0]])); await p.reload(); await p.waitForTimeout(400); check(size, "R05", T + "it stays out after a reload", await p.evaluate(() => AUC.filter(x => x.src === "gr" && BelyaRepairUI.listed(x)).length) === 20, "");
    await p.locator("#auEnd .rlk").click(); await p.waitForTimeout(200); check(size, "R05", T + "one tap brings it back", await p.evaluate(() => AUC.filter(x => x.src === "gr" && BelyaRepairUI.listed(x)).length === 21 && !document.getElementById("fvE")), ""); await noSide(size, "R05", p, T + "after marking"); clean(size, "R05", p, T + "finished work and cars marked as ended"); await c.close();
  }
  const c = await newCtx(big(size, opt)); await at(c, "2026-12-27T12:00"); const p = await open(c, "/"); await p.locator("#auL .rc").first().click(); const q = await c.newPage(); await q.goto(S.base + "/"); await q.waitForTimeout(500); await p.bringToFront(); const nb = p.locator("#rcBox .grid input[inputmode=decimal]").first(); await nb.click(); await nb.type("9"); await q.evaluate(() => document.querySelectorAll("#auL .austar")[1].click()); await p.waitForTimeout(300); await nb.type("5"); check(size, "R05", "a change in another tab does not close the box in use, and both changes are kept", await nb.inputValue() === "95" && await p.evaluate(() => Object.keys(BelyaRepairUI.data.fav).length === 2 && Object.values(JSON.parse(localStorage.ccrepair).fav).some(r => r.rate === 95)), await nb.inputValue()); await c.close();
  { // the review's case: a price typed in one tab and a note in the other, letter by letter, on the same car
    const c = await newCtx(big(size, opt)); await at(c, "2026-12-27T12:00"); const a = await open(c, "/"); await a.locator("#auL .rc").first().click(); await a.waitForTimeout(150); await a.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; r.lines = []; BelyaRepairUI.render(); }); await a.fill("#rcTa", "Clutch slipping"); await a.click("#rcRead"); await a.waitForTimeout(150);
    const b = await open(c, "/"); await b.locator("#fvL [data-open]").first().click(); await b.waitForTimeout(150);
    const price = lineOf(a, "clutch").locator("input[inputmode=decimal]").nth(4), note = b.locator("#rcBox textarea:not(#rcTa):not(#rcMsg)"); await a.bringToFront(); await price.click(); await b.evaluate(() => document.querySelector("#rcBox textarea:not(#rcTa):not(#rcMsg)").focus());
    for (const [i, x] of [..."1115"].entries()) { await price.press(x); await note.press("abcd"[i]); } await a.waitForTimeout(400);
    const see = p => p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0], s = Object.values(JSON.parse(localStorage.ccrepair).fav)[0]; return [r.lines[0].parts?.[0].nw, r.note, s.lines[0].parts?.[0].nw, s.note].join("|"); }), va = await see(a), vb = await see(b);
    check(size, "R05", "a price typed in one tab and a note in the other are both kept, in both tabs and in what is saved", va === "1115|abcd|1115|abcd" && vb === va && await price.inputValue() === "1115" && await note.inputValue() === "abcd", va + " / " + vb);
    check(size, "R05", "the page says that the other tab's changes were added", /another tab were added/.test(await a.innerText("#rcM")), await a.innerText("#rcM"));
    await note.blur(); await b.waitForTimeout(400); check(size, "R05", "after the box is left, the other tab's price shows here too", await lineOf(b, "clutch").locator("input[inputmode=decimal]").nth(4).inputValue() === "1115", ""); await price.blur(); await a.waitForTimeout(400); check(size, "R05", "and the note shows in the first tab", await a.locator("#rcBox textarea:not(#rcTa):not(#rcMsg)").inputValue() === "abcd", "");
    clean(size, "R05", a, "two tabs, first"); clean(size, "R05", b, "two tabs, second"); await c.close(); }
  { // a car starred in one tab, then removed in another, must not stay listed as if it were saved
    const c = await newCtx(big(size, opt)); await at(c, "2026-12-27T12:00"); const a = await open(c, "/"); await a.locator("#auL .austar").first().click(); await a.waitForTimeout(150); const b = await open(c, "/"); await a.locator("#auL .austar").nth(1).click(); await b.waitForFunction(() => Object.keys(BelyaRepairUI.data.fav).length === 2, null, { timeout: 10000 });
    const gone = await b.evaluate(() => { const k = Object.keys(BelyaRepairUI.data.fav).at(-1); [...document.querySelectorAll("#auL .austar")].find(x => x.dataset.k === k).click(); return k; }); await a.waitForFunction(k => !BelyaRepairUI.data.fav[k], gone, { timeout: 10000 }).catch(() => {});
    const o = await a.evaluate(k => ({ fav: Object.keys(BelyaRepairUI.data.fav).length, cards: document.querySelectorAll("#fvL .auc").length, say: fvM.textContent, there: k in BelyaRepairUI.data.fav }), gone); check(size, "R05", "a car removed in another tab goes here too, and the page says so", o.fav === 1 && o.cards === 1 && !o.there && /removed in another tab/.test(o.say), JSON.stringify(o));
    await a.locator("#fvL select").first().selectOption("bid"); await a.waitForTimeout(200); check(size, "R05", "and the next change here does not bring it back", await b.evaluate(k => !(k in JSON.parse(localStorage.ccrepair).fav), gone), ""); clean(size, "R05", a, "car removed in another tab"); await c.close(); }
  { // the re-check's case: a note being typed in one tab while the car is removed in the other; Undo there must not bring back a shorter note
    const c = await newCtx(big(size, opt)); await at(c, "2026-12-27T12:00"); const a = await open(c, "/"); await a.locator("#auL .rc").first().click(); await a.waitForTimeout(150); const b = await open(c, "/"); await b.waitForTimeout(300);
    const note = a.locator("#rcBox textarea:not(#rcTa):not(#rcMsg)"); await a.bringToFront(); await note.click(); await note.press("i"); await b.waitForTimeout(150);
    await b.evaluate(() => document.querySelector("#auL .austar[aria-pressed=true]").click()); await b.waitForTimeout(100); await note.pressSequentially("mportant", { delay: 30 }); await a.waitForTimeout(500);
    await b.locator("#fvM button").click(); await b.waitForTimeout(400); await note.blur(); await a.waitForTimeout(300);
    const v = await b.evaluate(() => [Object.values(BelyaRepairUI.data.fav)[0]?.note, Object.values(JSON.parse(localStorage.ccrepair).fav)[0]?.note].join("|")); check(size, "R05", "Undo after a car was removed while another tab typed keeps the whole note", v === "important|important", v); await c.close(); }
  const d = await newCtx(big(size, opt)), z = await open(d, "/", () => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem("ccrepair", "{broken"); } }); await z.locator("#auL .austar").first().click(); check(size, "R05", "a saved list that cannot be read is copied before anything is written over it", await z.evaluate(() => localStorage.ccrepair_unreadable === "{broken"), ""); await d.close();
});
await run("R06", async (size, opt) => { // the lines that wait for the user, and the lines the user set aside
  for (const l of ["en", "ar"]) {
    const c = await newCtx(big(size, opt)), T = `${l}: `; await at(c, "2026-12-27T12:00"); const p = await open(c, "/"); await lang(p, l); await p.locator("#auL .rc").first().click(); await p.waitForTimeout(150); await p.evaluate(() => { const r = Object.values(BelyaRepairUI.data.fav)[0]; r.lines = []; BelyaRepairUI.render(); });
    const SIGN = ["Rear brake pads metal to metal", "LH ball joint excessive play"], rep = ["Clutch slipping", "Keys: 2", "No money owing", ...SIGN, ...Array.from({ length: 45 }, (_, i) => `Flurb number ${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"xyz"[i % 3]}${i}q glorp`)].join("\n"); await p.fill("#rcTa", rep); await p.click("#rcRead"); await p.waitForTimeout(250);
    const see = () => p.evaluate(() => ({ rows: document.querySelectorAll("#rcLeft>div").length, sign: document.querySelectorAll("#rcLeft>div[data-sign]").length, ticks: document.querySelectorAll("#rcLeft input[type=checkbox]").length, wait: document.getElementById("rcWait")?.textContent || "", aside: document.getElementById("rcAside")?.querySelector("summary").textContent || "", asideRows: document.querySelectorAll("#rcAside .rx>div").length, card: fvL.innerText, info: document.getElementById("rcInfo")?.querySelectorAll(".rx>div").length || 0, folded: !document.getElementById("rcInfo")?.open, lines: document.querySelectorAll("#rcLines .rl").length, focus: document.activeElement?.id || document.activeElement?.tagName, say: document.getElementById("rcM2")?.textContent || "", none: rcNone?.textContent || "" }));
    let o = await see(); check(size, "R06", T + "all 47 waiting lines are shown, and the total and the car's card say how many wait", o.rows === 47 && /47/.test(o.wait) && o.card.includes(o.wait), JSON.stringify(o).slice(0, 300)); check(size, "R06", T + "keys and money owing sit in a folded group of their own", o.info === 2 && o.folded, JSON.stringify(o).slice(0, 200)); await noSide(size, "R06", p, T + "waiting lines");
    check(size, "R06", T + "the two lines that may be faults are marked, have no tick box, and the button for all the rest counts only the other 45", o.sign === 2 && o.ticks === 45 && /45/.test(o.none), JSON.stringify(o).slice(0, 300));
    check(size, "R06", T + "nothing is ticked, so the button for ticked lines is off", await p.isDisabled("#rcTick"), ""); await p.locator("#rcLeft input[type=checkbox]").nth(0).check(); await p.locator("#rcLeft input[type=checkbox]").nth(2).check(); await p.click("#rcTick"); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "ticked lines go with one tap, and the total says they were set aside", o.rows === 45 && /45/.test(o.wait) && /2/.test(o.say) && o.focus === "rcM2" && /\b2\b/.test(o.aside), JSON.stringify(o).slice(0, 300));
    await p.locator("#rcM2 button").click(); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "Undo brings them back", o.rows === 47 && !o.say && !o.aside, JSON.stringify(o).slice(0, 200));
    await p.locator("#rcLeft>div:not([data-sign]) select").nth(0).selectOption("rust"); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "a line can be placed, and the keyboard goes to the next one", o.rows === 46 && o.lines === 2 && o.focus !== "BODY", JSON.stringify(o).slice(0, 200));
    await p.click("#rcNone"); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "one tap sets aside the 44 plain lines only; the two that may be faults still wait, and the total says both", o.rows === 2 && o.sign === 2 && /\b2\b/.test(o.wait) && /44/.test(o.aside), JSON.stringify(o).slice(0, 300));
    await p.click("#rcRead"); await p.waitForTimeout(200); o = await see(); check(size, "R06", T + "reading the same report again keeps what was set aside, and still shows it beside the total", o.rows === 2 && o.lines === 2 && /44/.test(o.aside), JSON.stringify(o).slice(0, 200));
    await p.reload(); await p.waitForTimeout(400); await p.locator("#fvL [data-open]").first().click(); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "and after a reload, the total and the car's card still say 44 were set aside", /44/.test(o.aside) && /44/.test(o.card), JSON.stringify(o).slice(0, 200));
    await p.evaluate(() => rcAside.open = true); await p.locator("#rcAside .rx>div button").first().click(); await p.waitForTimeout(150); o = await see(); check(size, "R06", T + "one line can be brought back from that list", o.rows === 3 && /43/.test(o.aside), JSON.stringify(o).slice(0, 200));
    await p.fill("#rcTa", rep.split("\n").slice(3).join("\n")); await p.click("#rcRead"); await p.waitForTimeout(200); o = await see(); check(size, "R06", T + "a different report shows every line again, except the one placed as a fault: what was set aside counts for its own report only", o.rows === 46 && o.lines === 2 && !o.aside, JSON.stringify(o).slice(0, 200));
    clean(size, "R06", p, T + "waiting lines"); await c.close(); }
});
await run("O01", async (size, opt) => { // no signal after the first visit
  const c = await newCtx(opt), p = await open(c, "/");
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(() => {});
  check(size, "O01", "the home page turns on offline saving", await p.evaluate(() => !!navigator.serviceWorker.controller), "no service worker took control after the first visit");
  await p.waitForTimeout(500); await c.setOffline(true); const off = p; off.errs.length = 0;
  for (const [path_, want] of [["/", /Check this car/], ["/inspect.html", /Check a used car, step by step/], ["/app.html", /home screen/i]]) {
    let ok = true, text = ""; try { await off.goto(S.base + path_, { waitUntil: "load", timeout: 8000 }); await off.waitForTimeout(700); text = await off.evaluate(() => document.body.innerText); } catch (e) { ok = false; text = e.message.split("\n")[0]; }
    check(size, "O01", `with no signal ${path_} still opens, never visited before in the case of the other two pages`, ok && want.test(text), text.slice(0, 120).replace(/\n+/g, " / "));
    check(size, "O01", `with no signal ${path_} has no script errors`, !off.errs.length, off.errs.join(" || ")); off.errs.length = 0;
  }
  await off.goto(S.base + "/").catch(() => {}); await off.waitForTimeout(500);
  let v = null; try { await pick(off, "Mazda", "CX-5", 2015, 138000, 9500); v = await verdict(off); } catch {} check(size, "O01", "with no signal a price check still works", v && v.shown && v.rows >= 3, "");
  await off.goto(S.base + "/inspect.html").catch(() => {}); await off.waitForTimeout(400);
  try { await startCar(off, "2015 Mazda CX-5"); await off.waitForTimeout(1200); const g = await off.evaluate(() => document.querySelector("[data-cf=mkt]")?.options.length || 0); check(size, "O01", "with no signal the guide still has the car list for the worth estimate", g > 200, `${g} cars in the list`); } catch (e) { check(size, "O01", "with no signal the guide still starts a car", false, e.message.split("\n")[0]); }
  check(size, "O01", "with no signal the guide has no script errors", !off.errs.length, off.errs.join(" || "));
  await c.close();
});
await run("O02", async (size, opt) => { // first visit lands on the guide or the app page, not the home page
  for (const first of ["/inspect.html", "/app.html"]) {
    const c = await newCtx(opt), p = await open(c, first);
    const has = await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r)); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 6000 }).catch(() => {});
    check(size, "O02", `a first visit to ${first} turns on offline saving`, has, "");
    await c.setOffline(true); let text = ""; try { await p.goto(S.base + "/", { timeout: 8000 }); await p.waitForTimeout(500); text = await p.evaluate(() => document.body.innerText); } catch (e) { text = e.message.split("\n")[0]; }
    check(size, "O02", `after a first visit to ${first}, the home page opens with no signal`, /Check this car/.test(text), text.slice(0, 100)); await c.close();
  }
});

await browser.close(); S.srv.close();
const fails = results.filter(r => !r.ok); const ids = [...new Set(results.map(r => r.id))];
fs.writeFileSync(path.join(process.env.RESULTS_DIR || path.dirname(fileURLToPath(import.meta.url)), "pages-results.json"), JSON.stringify({ when: new Date().toISOString(), checks: results.length, failed: fails.length, results }, null, 1));
console.log(`\n${results.length} checks in ${ids.length} scenarios at ${SIZES.length} sizes: ${results.length - fails.length} passed, ${fails.length} failed.`);
process.exit(fails.length ? 1 : 0);
