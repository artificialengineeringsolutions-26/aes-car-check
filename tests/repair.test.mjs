// The repair calculator without a browser: report reader, sums, saving, export and import, ended auctions. Run: node --test
// Every report here is invented, written in the style of a condition report. No real person, business or car.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
import { REPORTS10, LATER } from "./reports.mjs"; import { NAMED, MORE } from "./report-lines.mjs"; import { GOODNEWS, LIMITS, HIDDEN, CLASS_GOOD, COST_LINES, TINT, TROUBLED } from "./good-news.mjs"; import { labelled, measure } from "./labelled.mjs"; import { noLists, AFTER, HEADS } from "./no-lists.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), text = f => fs.readFileSync(path.join(root, f), "utf8");
function boot(keep = {}) {
  const localStorage = { getItem: k => k in keep ? keep[k] : null, setItem: (k, v) => { keep[k] = String(v); } };
  const box = { window: {}, localStorage }; vm.createContext(box); box.BelyaRepair = undefined;
  vm.runInContext(text("prices.js"), box); vm.runInContext(text("repair.js"), box); box.BelyaRepair = box.window.BelyaRepair; vm.runInContext(text("repair-text.js"), box); return box.window.BelyaRepair;
}
const R = boot(), page = text("index.html"), AUC = JSON.parse(/id="aucseed" type="application\/json">([\s\S]*?)<\/script>/.exec(page)[1]);
const ids = o => [...o.hits].map(h => h.f + (h.n > 1 ? "*" + h.n : "")).sort().join(" "), J = x => JSON.parse(JSON.stringify(x));
const W = { read: AUC.read, ...AUC.when }, T = s => Date.parse(s + "+10:00");

/* ---------- ten sample reports ---------- */
const LONG = Array.from({ length: 3000 }, (_, i) => `Item ${i}: panel ${i} looks normal`).join("\n") + "\nGearbox slipping";
const REPORTS = [
  ["1 plain list", "Front brake pads worn\nWindscreen cracked\nBattery flat\n2 tyres worn", "bat brakep glass tyre*2", 0],
  ["2 sentences and commas", "LF door dented, RR door dented. Front bumper cracked; oil leak from engine, coolant leak", "bumper cool oil pdr*2", 0],
  ["3 empty", "", "", 0],
  ["4 only spaces and signs", "  \n - \n ... \n\t", "", 0],
  ["5 Arabic", "صوت في المحرك. تسريب زيت، ٣ إطارات تالفة\nالتكييف لا يعمل\nلا يوجد صدأ\nالزجاج الأمامي مشروخ\nمفتاح واحد", "ac enoise glass key oil tyre*3", 0],
  ["6 only vague lines", "Engine noise\nMechanical fault\nWarning light on\nSuspension clunk\nGearbox requires attention", "enoise gbx other susp warn", 0],
  ["7 nothing wrong", "Tyres good. No oil leaks. No warning lights on. Runs and drives, brakes ok. No accident damage", "", 0],
  ["8 headings and mixed good and bad", "Condition report\nOdometer: 145,000 km\nTransmission: Automatic\nColour: white\nTyres good, brakes worn\nAir con not cold\nCheck engine, ABS and airbag lights on", "abs ac brakev cel srs", 0],
  ["9 words Belya does not know", "Tow bar wiring plug bent\nRoof racks absent\nClutch slipping", "clutch elec", 1],
  ["10 very long", LONG, "", 0],
];
for (const [name, txt, want, left] of REPORTS) test("report " + name, () => {
  const t0 = performance.now(), o = R.read(txt); assert.ok(performance.now() - t0 < 3000, "fast enough");
  if (name.startsWith("10")) { assert.equal(o.cut, true, "a very long report says it was cut"); return; }
  assert.equal(ids(o), want.split(" ").sort().join(" ").trim(), JSON.stringify(o)); assert.equal(o.left.length, left, JSON.stringify(o.left)); assert.equal(o.cut, false);
});
test("a long report inside the limit is read to its last line", () => { const o = R.read(Array.from({ length: 900 }, (_, i) => `Panel ${i} looks normal`).join("\n") + "\nGearbox slipping"); assert.equal(o.cut, false); assert.equal(ids(o), "gbx"); });
test("nothing in a report is lost: each piece is a fault, a line to place, or a line with no fault", () => {
  const o = R.read("Zebra crossing paint. Tyres good. Clutch slipping. VIN: JM0TEST00123"); assert.deepEqual([o.hits.length, o.left.length, o.fine.length, o.info.length], [1, 1, 1, 1]);
});
test("a line that names a fault is never put aside as no fault", () => {
  for (const t of ["No reverse gear", "Works well except power steering", "No cooling from aircon", "Key: missing", "Vehicle not been tested, major problem at rear", "Gearbox ok but whining", "Body: rear corner damaged", "Good car, broken something"]) { const o = R.read(t); assert.ok(o.hits.length + o.left.length > 0, t + " " + JSON.stringify(o)); }
  assert.equal(ids(R.read("Tyres: 2 bald")), "tyre*2");
});
test("the calculator starts from the same repair figures as the auction card", () => {
  let n = 0; for (const r of AUC.rows) { if (!r[17]) continue; const a = R.cleanCar({ src: r[0], id: r[1], y: r[2], mk: r[3], md: r[4], g: r[7], f: r[9], st: r[13], com: r[14], fx: r[17] }), t = R.total(R.seed(a, []).filter(l => l.g), [], a, null, "nw"); assert.deepEqual([t.lo, t.hi], [r[17].lo, r[17].hi], r[1]); n++; } assert.equal(n, 190);
});
test("an old file does not come back already cleared", () => { const o = R.empty(), t = T("2027-03-01T10:00"); o.fav["mh:TEST-1"] = favOf({ seen: T("2026-12-27T18:30") }); const d = R.empty(); R.importInto(d, R.exportText(o)); assert.equal(R.sweep(d, W, t).cleared.length, 0); assert.ok(d.fav["mh:TEST-1"]); });
test("odd input does not break the reader", () => { for (const x of [null, undefined, 5, {}, "<img src=x onerror=alert(1)>", "(((", "\u0000\u0001", "x".repeat(200000), "no ".repeat(15000), "a,".repeat(30000)]) { const t0 = performance.now(); R.read(x); assert.ok(performance.now() - t0 < 4000, String(x).slice(0, 10)); } });
test("reading the same report twice does not count it twice, and typed prices stay", () => {
  const t = "2 tyres worn. Engine noise", L = []; assert.equal(R.merge(L, R.read(t).hits), 2); L[0].parts = [{ en: "Tyre", ar: "", q: 2, nw: 150, wr: null }];
  assert.equal(R.merge(L, R.read(t).hits), 0); assert.equal(L[0].n, 2); assert.equal(L[0].parts[0].nw, 150); R.merge(L, R.read("3 tyres bald").hits); assert.equal(L[0].n, 5);
});
test("a fault the user adds is found in the next report", () => { const own = [{ id: "u1", en: "Roof rack", words: ["roof rack"], parts: [], h: [1, 4], g: { open: 1 }, v: false }]; assert.equal(ids(R.read("Roof racks absent", own)), "u1"); });

/* ---------- finished work and "no" answers are never a priced line ---------- */
const where = (t, k) => { const o = R.read(t), h = [...o.hits].map(x => x.f); return k === "safe" ? !h.length : ["fine", "done", "left"].includes(k) ? !h.length && (o[k].length > 0 || k === "fine" && o.info.length > 0) : h.includes(k); };
for (const [t, k] of NAMED) test(`line from the review: ${JSON.stringify(t)} is ${k}`, () => assert.ok(where(t, k), JSON.stringify(R.read(t))));
test(`${MORE.length} more invented lines, sentences and forms, English and Arabic`, () => { assert.ok(MORE.length > 150); assert.deepEqual(MORE.filter(([t, k]) => !where(t, k)).map(([t, k]) => [t, k, JSON.stringify(R.read(t))]), []); });
test("one no covers a whole list: no fault in any generated list, and what is unclear is handed over whole", () => {
  const all = noLists(), wrong = [], cut = []; assert.ok(all.length > 40000, String(all.length)); let left = 0;
  for (const t of all) { const o = R.read(t); if (o.hits.length || !(o.left.length + o.fine.length) || o.done.length) wrong.push(t); if (o.left.length) { left++; if (o.left.length > 1 || o.left[0] !== t) cut.push(t); } }
  assert.deepEqual(wrong.slice(0, 10), [], wrong.length + " wrong"); assert.deepEqual(cut.slice(0, 5), []); assert.ok(left < all.length * .1, left + " of " + all.length + " left to the user");
});
test("the labelled set: nothing priced in error, nothing vanished", () => {
  const m = measure(R); assert.ok(m.n > 60000, String(m.n)); assert.deepEqual(m.ex.error.slice(0, 10), [], m.all.error + " priced or listed in error"); assert.deepEqual(m.ex.vanished.slice(0, 10), [], m.all.vanished + " vanished"); assert.ok(m.all.right > m.n * .85, JSON.stringify(m.all));
});
test("no line is no fault with a word in it that the reader does not know", () => {
  for (const t of ["No flurbs", "No rust or flurbs", "Rust: no flurbs", "Brakes good flurb", "Engine runs well, flurb", "No oil leaks, flurbing", "Flurb: no", "Interior: flurb", "No rust and flurb", "Gearbox shifts fine flurb", "لا يوجد فلرب"]) { const o = R.read(t); assert.deepEqual(J(o.left), [t]); assert.equal(o.hits.length, 0, t); }
});
test("what follows no is a defect, or something the car should have", () => {
  for (const [t, f] of [["No oil leaks and no reverse gear", "gbx"], ["No dents and no start", "nostart"], ["No warning lights and no brakes", "brakev"], ["No leaks and not charging", "alt"], ["No rust and no spare key", "key"], ["No faults and no air con", "ac"], ["No engine noise and does not start", "nostart"], ["No rust and no compression on cylinder 3", "engfault"], ["No rust or hail - worn brakes", "brakev"], ["No rust — worn brakes", "brakev"]]) assert.equal([...R.read(t).hits].map(h => h.f).join(), f, t);
  for (const t of ["No rust, but exhaust blowing", "No rust, but rear bumper hanging off", "No oil leaks, loses coolant", "No oil pressure", "Not free of rust", "Not without faults", "Not rust free", "Not undamaged", "Brakes: no", "No battery, brake or clutch noise", "No rust or camera", "No leaks or logbook"]) { const o = R.read(t); assert.deepEqual([o.hits.length, J(o.left)], [0, [t]], t); }
});
test("a part after except goes to the user with its whole line, and gets no price", () => { for (const t of ["No damage except dented door", "No rust except rear arches", "No dents apart from left guard", "No scratches except for deep scratch on bonnet", "Hail: no, except roof dents"]) { const o = R.read(t); assert.deepEqual([o.hits.length, J(o.left)], [0, [t]], t); } });
test("lists of parts with one fault word at the end lose no part", () => { for (const [t, f] of [["Engine, gearbox and diff noisy", "enoise gbx"], ["Transmission, brakes and clutch worn", "brakev clutch gbx"], ["Seats, body and battery damaged", "bat bodyq int"]]) { const o = R.read(t); assert.ok(o.left.length || f.split(" ").every(x => [...o.hits].some(h => h.f === x)), t + " " + JSON.stringify(o)); } });
test("two tabs: a new car starred in one and removed in the other goes, whatever the order of its fields", () => { const f = J(favOf()), back = Object.fromEntries(Object.entries(f).reverse()), d = { fav: { x: f } }, was = { fav: { x: back } }; R.join(d, was, { fav: {} }); assert.deepEqual(Object.keys(d.fav), []); });
test("no word hides inside another", () => {
  const P = ["Engine", "Gearbox", "Brakes", "Bumper", "Paint", "Door", "Wheel", "Seat", "Exhaust", "Window", "Steering", "Radiator", "Tyres", "المحرك"], bad = [];
  for (const [w] of HIDDEN) for (const p of P) for (const t of [`${p} ${w}`, `${w} ${p.toLowerCase()}`, `${p}: ${w}`]) if (R.read(t).hits.length) bad.push(t); assert.deepEqual(bad.slice(0, 8), [], bad.length + " lines");
  /* the patterns themselves, before any other rule can cover for them */
  for (const [f, t] of [["enoise", "sticky engine"], ["enoise", "engine through"], ["enoise", "engine sticker"], ["sm", "wheel trash"], ["sm", "alloy remarkable"], ["bodyq", "door absent"], ["bodyq", "panel whole"], ["bumper", "bumper whole"], ["rp", "paint unfaded"], ["heat", "backrunning hot"], ["cool", "anticoolant"], ["exh", "inexhaustible"], ["turbo", "nonturbo"], ["lamp", "blens"]]) assert.ok(!R.BY[f].re.test(t), f + " matches inside a word: " + t);
});
test("good news is never a fault; praise with a limit is never no fault", () => {
  for (const t of GOODNEWS) assert.equal(R.read(t).hits.length, 0, t);
  for (const t of LIMITS) { const o = R.read(t); assert.ok(o.hits.length || o.left.length, t); assert.equal(o.fine.length + o.info.length, 0, t); }
  for (const [t, f] of [["Gearbox works in 1st and 2nd only", "gbx"], ["Air con works only when cold", "ac"], ["Tyres good on front only", "tyre"], ["Two of four windows working", "win"]]) assert.equal([...R.read(t).hits].map(h => h.f).join(), f, t);
});
test("harmless names by class are never a fault, and lines that cost money never go in the folded group", () => {
  for (const t of CLASS_GOOD) assert.equal(R.read(t).hits.length, 0, t);
  for (const t of COST_LINES) { const o = R.read(t); assert.ok(o.hits.length || o.left.length, t); assert.equal(o.info.length + o.fine.length, 0, t); }
  for (const [t, f] of [["Lane departure warning light on", "warn"], ["Smoke from exhaust, grey", "smoke"], ["Limited slip diff noisy", "gbx"], ["Immobiliser fault, does not start", "nostart"], ["Kerbed wheels", "sm"], ["صوت المحرك عالي", "enoise"]]) assert.ok([...R.read(t).hits].some(h => h.f === f) || R.read(t).left.length, t);
});
test("smoke as a tint is no fault; trouble the reader cannot price is marked, so it is never set aside with others", () => {
  for (const t of TINT) assert.equal(R.read(t).hits.length, 0, t);
  for (const t of TROUBLED) { const o = R.read(t); assert.ok(o.hits.length || o.left.length, t); if (!o.hits.length) assert.ok(R.sign(t), "no mark: " + t); }
  for (const t of ["Smoke from headlights", "Smoke in cabin", "Smoke tinted headlights cracked", "Blue haze on start", "White haze from exhaust"]) assert.ok(R.read(t).hits.length, t);
  for (const t of ["Wipers smear", "Aerial snapped", "Uneven ride height"]) { const o = R.read(t); assert.ok(o.hits.length || o.left.length && R.sign(t), "the reviewer's line: " + t); }
});
test("every real fault that waits for the user carries the mark, so it can never be set aside with others", () => {
  const seen = new Set(), um = []; for (const x of labelled()) { if (x.want !== "fault" || seen.has(x.t)) continue; seen.add(x.t); const o = R.read(x.t); if (!o.hits.length && o.left.length && !R.sign(x.t)) um.push(x.t); }
  assert.deepEqual(um, []); assert.ok(seen.size > 4000);
});
test("the reviewer's line \"Blue haze on start\" is smoke, with a price", () => { const o = R.read("Blue haze on start"); assert.deepEqual([...o.hits].map(h => h.f), ["smoke"]); });
test("the reviewer's line \"Wipers smear\" waits for the user with the mark", () => { const o = R.read("Wipers smear"); assert.deepEqual(J(o.left), ["Wipers smear"]); assert.ok(R.sign("Wipers smear")); });
test("the reviewer's line \"Aerial snapped\" waits for the user with the mark", () => { const o = R.read("Aerial snapped"); assert.deepEqual(J(o.left), ["Aerial snapped"]); assert.ok(R.sign("Aerial snapped")); });
test("the reviewer's line \"Uneven ride height\" waits for the user with the mark", () => { const o = R.read("Uneven ride height"); assert.deepEqual(J(o.left), ["Uneven ride height"]); assert.ok(R.sign("Uneven ride height")); });
test("lines that are not about condition have a group of their own, and no fault gets into it", () => {
  for (const t of ["One owner from new", "No money owing", "Registered until March 2027", "Keys: 2", "Full service history with receipts", "Selling as we are moving overseas", "Odometer: 145,000 km", "دفتر الصيانة موجود"]) { const o = R.read(t); assert.deepEqual([J(o.info), o.left.length, o.hits.length], [[t], 0, 0], t); }
  for (const t of ["No spare key", "Selling because gearbox slips", "One owner, brakes worn", "Owner says engine knocks", "Spare key missing", "Car does not start", "Registered but engine noisy", "Second key: no", "No books", "Keys: 2, clutch heavy", "Keys: 0", "Keys: 1", "Key x1", "Spare wheel gone", "Finance owing", "Money owing", "Encumbered", "Unregistered", "Rego expired", "No RWC", "Smokers car"]) { const o = R.read(t); assert.ok(o.hits.length || o.left.length, t); }
});
test("a second no in the same breath is never good news", () => { for (const t of ["Engine no longer leaks", "Not free of leaks", "Never without noise", "Gearbox not without noise", "Not yet free of rust", "Not a clean engine", "No longer smokes", "Never free of leaks", "Not entirely free of rust"]) { const o = R.read(t); assert.deepEqual([o.hits.length, o.fine.length, J(o.left)], [0, 0, [t]], t); } });
test("ten whole reports: no fault lost, no good news listed, few lines left to the user", () => {
  let n = 0, hand = 0; for (const r of REPORTS10.concat(LATER)) for (const [k, t] of r.lines) { const o = R.read(t); n++; if (o.left.length) hand++; if (k === "-") assert.ok(o.hits.length || o.left.length, t); else assert.equal(o.hits.length, 0, t); } assert.ok(hand / n < .22, hand + " of " + n);
  for (const r of REPORTS10) { const o = R.read(r.lines.map(x => x[1]).join("\n")); for (const h of o.hits) for (const x of h.txt) assert.ok(r.lines.some(([k, t]) => k === "-" && t.includes(x.slice(0, 12))), r.name + ": " + x); }
});
test("a real fault after a no list is found, and nothing else on the line", () => { for (const h of HEADS) for (const [a, f] of AFTER) for (const s of [", ", " but ", ". ", "; ", " and "]) assert.equal([...R.read(h + s + a).hits].map(x => x.f).join(), f, h + s + a); });
test("place by hand carries the whole line", () => { for (const t of ["No rust except rear arches", "No leaks other than rocker cover", "No rust, engine noise", "Front guard, roof racks absent, some odd thing", "Tyres good, tow hook absent", "Rust, hail: none", "No oil leaks and engine noise", "لا يوجد صدأ إلا في الأبواب", "Second key: no"]) assert.deepEqual(J(R.read(t).left), [t]); });
test("two tabs: what each one changed is kept", () => {
  const A = J(favOf()), b = J(A), t = J(A); A.lines[0].parts[0].nw = 1115; t.note = "from the other tab"; t.lines.push({ ...J(A.lines[0]), id: "l2", f: "bat" }); const line = A.lines[0]; R.join(A, b, t);
  assert.deepEqual([A.lines[0].parts[0].nw, A.note, A.lines.length, A.lines[0] === line], [1115, "from the other tab", 2, true]);
  const d = { fav: { x: J(b), y: J(b) }, mech: [] }, was = J(d), other = J(d); delete other.fav.x; other.mech.push({ id: "m1", name: "S" }); d.fav.y.note = "mine"; R.join(d, was, other); assert.deepEqual([Object.keys(d.fav).join(), d.fav.y.note, d.mech.length], ["y", "mine", 1]);
  const e = { fav: { x: J(b) } }, w2 = J(e), o2 = J(e); e.fav.x.note = "typed here"; delete o2.fav.x; R.join(e, w2, o2); assert.equal(e.fav.x.note, "typed here", "a car removed in one tab but changed in the other stays");
});
test("a clean form gives no fault and no price, in both languages", () => {
  for (const t of ["Hail: no\nRust: none\nStructural damage: nil\nAccident damage: no\nSmoke: none\nOil leaks: nil\nWarning lights: none\nEngine noise: no", "برد: لا\nالصدأ: لا يوجد\nحادث: لا\nدخان: لا\nتسريب زيت: لا يوجد\nصوت في المحرك: لا", "Hail\tNo\nRust\tNo\nSmoke\tNo", "Hail | No | Rust | None | Smoke | N/A", "Hail\nNo\nRust\nNone"]) { const o = R.read(t); assert.equal(o.hits.length, 0, JSON.stringify(o)); assert.equal(o.left.length, 0, JSON.stringify(o.left)); }
});
test("in every sample report, no priced line comes from a no answer or from finished work", () => {
  const all = [...REPORTS.map(r => r[1]), ...NAMED.map(r => r[0]), ...MORE.map(r => r[0]), NAMED.concat(MORE).map(r => r[0]).join("\n"), NAMED.concat(MORE).map(r => r[0]).filter(t => !/[:.\n\t|]/.test(t)).join(". ")];
  const no = /[:=|\t]\s*(no|none|nil|n\/a|0|-|not applicable|clear|pass|ok|good|لا|لا يوجد)\s*$/i, done = /\b(replaced|renewed|rebuilt|reconditioned|repaired|resprayed|fixed|serviced)\b|(^|\s)تم(ت)? /i, still = /\b(needs?|to be|requires?|not|now|still|but|slips)\b|الآن|لكن/i, badNo = /working|history|key|starts/i; let priced = 0;
  for (const t of all) for (const h of R.read(t).hits) for (const x of h.txt) { priced++; assert.ok(!(no.test(x) && !badNo.test(x)), `${h.f} priced from "${x}"`); assert.ok(!(done.test(x) && !still.test(x)), `${h.f} priced from "${x}"`); }
  assert.ok(priced > 150, String(priced));
});
test("the auction list's own report texts give the faults they gave before", () => { const t = { "QLD police service sold as is no RWC fuel pump requires attention": "fuel", "WOVR - Inspected": "crash", "Check engine, ABS and airbag lights on": "abs cel srs", "Clutch requires attention. Check engine light on. Hail": "cel clutch hail" }; for (const k in t) assert.equal(ids(R.read(k)), t[k]); });
test("very long lines are quick and do not reach the page whole", () => { for (const x of ["x".repeat(60000), "engine noise ".repeat(4500), "   a".repeat(15000), "| ".repeat(30000)]) { const t0 = performance.now(), o = R.read(x); assert.ok(performance.now() - t0 < 1500); for (const y of [...o.left, ...o.done, ...o.fine, ...o.hits.flatMap(h => h.txt)]) assert.ok(y.length <= 300); } });
test("characters that turn text round are taken out", () => { const o = R.read("Clutch \u202eslipping\u202c"); assert.equal(o.hits[0].txt[0], "Clutch slipping"); });
test("the rule for a box: empty means the guide figure, and zero means zero", () => {
  const car = { mk: "Mazda", md: "CX-5", g: "A", f: "P" }, b = R.line("brakep"), h = () => J(R.hours(b, R.BY.brakep)); b.parts = [P(100)]; b.h = [null, 9]; assert.deepEqual(h(), [1, 9]); b.h = [null, null]; assert.deepEqual(h(), [1, 2.5]); b.h = [0, 0]; assert.deepEqual(h(), [0, 0]);
  assert.deepEqual(pick(R.total([b], [], car, 100, "nw")), [100, 100, false]); b.h = null; assert.deepEqual(pick(R.total([b], [], car, 0, "nw")), [100, 100, false], "a rate of 0 is 0, not missing");
  const t = R.line("tyre", { n: 3 }); assert.equal(R.partsOf(t, R.BY.tyre)[0].q, 3); t.nt = 2; assert.equal(R.partsOf(t, R.BY.tyre)[0].q, 2);
});

/* ---------- the sums, worked out by hand ---------- */
const P = (nw, wr = null, q = 1) => ({ en: "p", ar: "p", q, nw, wr }), pick = t => J([t.lo, t.hi, t.open]);
test("car 1 by hand: 2015 Mazda CX-5, rate $100", () => {
  const car = { mk: "Mazda", md: "CX-5", g: "A", cvt: 0, f: "D" }, b = R.line("brakep"), t = R.line("tyre", { n: 2 }), e = R.line("enoise");
  b.parts = [P(80), P(120, 50)]; t.parts = [P(150, 60, 2)];
  // brakes: 200 + 1 to 2.5 h x 100 = 300 to 450; wrecker discs: 80 + 50 + 100 to 250 = 230 to 380
  // two tyres: 300 + (0.25 to 0.5 h) x 2 x 100 = 350 to 400; wrecker: 120 + 50 to 100 = 170 to 220
  // engine noise, no prices: guide from a drive belt ($95) to an engine ($11,886)
  assert.deepEqual(pick(R.total([b], [], car, 100, "nw")), [300, 450, false]); assert.deepEqual(pick(R.total([b], [], car, 100, "wr")), [230, 380, false]);
  assert.deepEqual(pick(R.total([b, t, e], [], car, 100, "nw")), [300 + 350 + 95, 450 + 400 + 11886, false]);
  const w = R.total([b, t, e], [], car, 100, "wr"); assert.deepEqual(pick(w), [230 + 170 + 95, 380 + 220 + 11886, false]); assert.equal(w.useNew, 1); assert.equal(w.used, 2); assert.equal(w.vague, 1); assert.equal(w.typed, 2); assert.equal(w.guide, 1);
});
test("car 2 by hand: 2012 Toyota Corolla manual, no hourly rate", () => {
  const car = { mk: "Toyota", md: "Corolla", g: "M", cvt: 0, f: "P" }, c = R.line("clutch"), b = R.line("bat"), k = R.line("key"); b.parts = [P(200)]; b.qt = 50;
  // clutch guide 661 to 957; battery 200 + 50 the mechanic asks = 250; key: no price, so a plus sign
  const t = R.total([c, b, k], [], car, null, "nw"); assert.deepEqual(pick(t), [911, 1207, true]); assert.deepEqual([t.guide, t.typed, t.none], [1, 1, 1]);
  c.parts = [P(1500)]; assert.deepEqual(pick(R.total([c], [], car, null, "nw")), [1500, 1500, false], "a typed part dearer than the guide lifts the total");
});
test("a vague fault never becomes one confident figure", () => {
  for (const f of R.F.filter(f => f.v)) for (const car of [{ mk: "Mazda", md: "CX-5", g: "A", f: "P" }, { mk: "No", md: "Such", g: "M", f: "E" }]) { const l = R.line(f.id); l.parts = []; l.qt = 100; const c = R.cost(l, f, car, 90, "nw"); assert.ok(c.hi > c.lo || c.open, f.id); assert.ok(c.vg, f.id); const g = R.cost(R.line(f.id), f, car, null, "nw"); assert.ok(g.hi > g.lo || g.open, f.id + " with nothing typed"); }
});
test("guide prices are the ones in prices.js, and every fault is complete in both languages", () => {
  const car = { mk: "Mazda", md: "CX-5", g: "A", f: "P" }, g = id => { const x = R.guide(R.line(id), R.BY[id], car); return [x.lo, x.hi]; };
  assert.deepEqual(g("brakep"), [421, 641]); assert.deepEqual(g("clutch"), [964, 1222]); assert.deepEqual(g("tyre"), [167, 365]); assert.deepEqual(g("gearrep"), [4000, 8000]);
  assert.equal(new Set(R.F.map(f => f.id)).size, R.F.length);
  for (const f of R.F) { assert.ok(/[a-z]/i.test(f.en) && /[\u0621-\u064a]/.test(f.ar), f.id); assert.ok(f.h[0] > 0 && f.h[1] > f.h[0], f.id + " hours are a range"); for (const p of f.parts) assert.ok(p[0] && /[\u0621-\u064a]/.test(p[1]) && p[2] > 0, f.id); }
});
test("typed numbers: Arabic digits and commas are read, anything else is refused", () => { assert.deepEqual(["1,250", "$90", "٣٥٠", "12.5", "1.200,50", "12,5", "5 to 10", "2h", "", "abc", "-5", "1e9", "9999999"].map(x => R.num(x)), [1250, 90, 350, 12.5, null, null, null, null, null, null, null, null, null]); });
test("every auction car opens in the calculator with sound figures", () => {
  let withFaults = 0; for (const r of AUC.rows) { const a = R.cleanCar({ src: r[0], id: r[1], y: r[2], mk: r[3], md: r[4], b: r[5], km: r[6], g: r[7], cvt: r[8], f: r[9], p: r[10], fee: r[11], gr: r[12], st: r[13], com: r[14], ty: r[15], loc: r[16] || "", fx: r[17] || null }); assert.ok(a, r[1]); const L = R.seed(a, []); if (L.length) withFaults++; const t = R.total(L, [], a, 100, "nw"); assert.ok(Number.isFinite(t.lo) && t.hi >= t.lo, r[1]); }
  assert.ok(withFaults > 100, String(withFaults));
});

/* ---------- saving ---------- */
function favOf(over = {}) { return favOf_(over); }
const favOf_ = (over = {}) => { const a = R.cleanCar({ src: "mh", id: "TEST-1", y: 2015, mk: "Mazda", md: "CX-5", b: "Test", km: 100000, g: "A", f: "P", p: 5000, st: "e", com: "", ty: "suv" }); const l = R.line("clutch"); l.parts = [P(400, 150)]; l.qt = 300; return { a, t: 5, st: "quote", note: "ask about <b>keys</b>", end: "", keep: false, seen: null, gone: false, rate: 95, mech: "", rep: "Clutch slipping", left: [], skip: [], lines: [l], ...over }; };
test("favourites survive a reload, and an export then an import into an empty browser", () => {
  const disk = {}, a = boot(disk), d = a.empty(); d.fav["mh:TEST-1"] = favOf(); d.mech.push({ id: "m1", t: 1, name: "Sample Mechanic", ph: "0400 000 000", sub: "Brendale", rate: 95, stars: 4, note: "fair" }); d.own.push({ id: "u1", en: "Roof rack", ar: "Roof rack", words: ["roof rack"], v: false }); assert.equal(a.save(d), true);
  const b = boot(disk).load(); assert.equal(b.ok, true); const r = b.d.fav["mh:TEST-1"]; assert.deepEqual([r.st, r.note, r.rate, r.lines[0].qt, r.lines[0].parts[0].wr], ["quote", "ask about <b>keys</b>", 95, 300, 150]); assert.equal(b.d.mech[0].name, "Sample Mechanic");
  const other = boot({}), e = other.empty(), res = other.importInto(e, a.exportText(d)); assert.deepEqual(J(res), { add: 1, upd: 0, same: 0, mech: 1 }); assert.deepEqual(J(e.fav), J(b.d.fav)); assert.deepEqual(J(e.mech), J(b.d.mech)); assert.equal(e.own[0].words[0], "roof rack");
  assert.deepEqual(J(other.importInto(e, a.exportText(d))), { add: 0, upd: 0, same: 1, mech: 0 }); // twice changes nothing
});
test("import keeps the newer of two copies, and refuses other files", () => {
  const d = R.empty(); d.fav["mh:TEST-1"] = favOf({ t: 9, note: "newer" }); const old = R.empty(); old.fav["mh:TEST-1"] = favOf({ t: 5, note: "older" }); R.importInto(d, R.exportText(old)); assert.equal(d.fav["mh:TEST-1"].note, "newer");
  old.fav["mh:TEST-1"].t = 20; assert.equal(R.importInto(d, R.exportText(old)).upd, 1); assert.equal(d.fav["mh:TEST-1"].note, "older");
  for (const bad of ["", "{", "[]", "null", "5", '{"a":1}']) assert.equal(R.importInto(d, bad), null);
  const nasty = { belya: "repair", fav: { __proto__: 1, x: { a: { src: "mh", id: "../../x", y: 2015, mk: "A", md: "B" } }, y: { a: { src: "evil", id: "1", y: 2015, mk: "A", md: "B" } }, z: favOf({ rate: "abc", st: "zzz", lines: [{ f: "__proto__" }, { f: "clutch", n: -4, qt: "1", h: [1], parts: [{ nw: 1e99 }] }] }) }, mech: "no", own: [{ id: "clutch", en: "x" }] };
  const n = R.empty(); R.importInto(n, JSON.stringify(nasty)); assert.deepEqual(Object.keys(n.fav), ["mh:TEST-1"]); const f = n.fav["mh:TEST-1"]; assert.deepEqual([f.rate, f.st, f.lines.length, f.lines[0].n, f.lines[0].qt, f.lines[0].parts[0].nw, n.own.length], [null, "watch", 1, 1, null, null, 0]);
});
test("storage that is blocked or damaged does not stop the page", () => {
  const box = { window: {}, localStorage: { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } } }; vm.createContext(box); vm.runInContext(text("repair.js"), box); const B = box.window.BelyaRepair; assert.equal(B.load().ok, false); assert.equal(B.save(B.empty()), false);
  assert.equal(boot({ ccrepair: "{broken" }).load().bad, true);
});

/* ---------- ended auctions ---------- */
const st = (a, now, typed) => { const w = R.when(a, W, typed); return R.ended(w, now) ? "ended" : R.started(w, now) ? "started" : "ahead"; };
test("an auction with a closing time: ahead one minute before, ended at that minute, in Brisbane time", () => {
  const a = { src: "mh", st: "e" }; assert.equal(st(a, T("2026-12-27T17:59")), "ahead"); assert.equal(st(a, T("2026-12-27T18:00")), "ended"); assert.equal(st(a, Date.parse("2026-12-27T07:59:59Z")), "ahead"); assert.equal(st(a, Date.parse("2026-12-27T08:00:00Z")), "ended");
});
test("only an opening time: never called ended. A live sale ends with its day. No date: nothing is guessed", () => {
  assert.equal(st({ src: "mh", st: "s" }, T("2026-12-28T16:59")), "ahead"); assert.equal(st({ src: "mh", st: "s" }, T("2027-03-01T00:00")), "started");
  assert.equal(st({ src: "mh", st: "q" }, T("2027-01-12T15:00")), "started"); assert.equal(st({ src: "mh", st: "q" }, T("2027-01-13T00:00")), "ended");
  assert.equal(R.when({ src: "pk", st: "" }, W).kind, "none"); assert.equal(st({ src: "pk", st: "" }, T("2030-01-01T00:00")), "ahead");
  assert.equal(R.when({ src: "pk", st: "07/01" }, W).at, T("2027-01-07T00:00")); assert.equal(R.when({ src: "pk", st: "24/12" }, W).at, T("2026-12-24T00:00"));
  assert.equal(st({ src: "pk", st: "" }, T("2027-01-05T12:00"), "2027-01-05T11:00"), "ended"); // the user typed the closing time
});
test("the times beside the list say the same as the words on the cards", () => {
  const w = AUC.when, say = (iso, re) => { const d = new Date(T(iso)), o = { timeZone: "Australia/Brisbane" }; const day = d.toLocaleString("en-AU", { ...o, weekday: "short" }), n = d.toLocaleString("en-AU", { ...o, day: "numeric" }), m = d.toLocaleString("en-AU", { ...o, month: "short" }), h = (d.toLocaleString("en-US", { ...o, hour: "numeric", minute: "2-digit" })).toLowerCase().replace(/\s/g, " "); const s = new RegExp(re + ":'([^']+)'").exec(page)[1]; for (const x of [day, n, m, h]) assert.ok(s.toLowerCase().includes(x.toLowerCase()), `${re}: "${s}" should hold ${x}`); };
  say(w.mh.e.end, "auE"); say(w.mh.s.start, "auS"); say(w.mh.q.live, "auQ"); say(w.gr.a.start, "auGa"); say(w.gr.b.start, "auGb"); assert.ok(page.includes("Catalogues read on 25 December 2026") && AUC.read === "2026-12-25");
  for (const r of AUC.rows) assert.ok(r[0] === "pk" ? r[13] === "" || /^\d\d\/\d\d$/.test(r[13]) : AUC.when[r[0]][r[13]], "no time for " + r[1]);
});
test("an ended favourite waits seven days from the first time it is seen, unless kept or bought", () => {
  const d = R.empty(), k = "mh:TEST-1", t = T("2026-12-27T18:30"), D = 864e5; d.fav[k] = favOf(); R.sweep(d, W, T("2026-12-27T17:00")); assert.equal(d.fav[k].seen, null); R.sweep(d, W, t); assert.equal(d.fav[k].seen, t);
  assert.equal(R.sweep(d, W, t + 7 * D - 1).cleared.length, 0); assert.ok(d.fav[k]); assert.equal(R.sweep(d, W, t + 7 * D).cleared.length, 1); assert.ok(!d.fav[k]);
  for (const o of [{ keep: true }, { st: "bought" }]) { d.fav[k] = favOf(o); R.sweep(d, W, t); R.sweep(d, W, t + 90 * D); assert.ok(d.fav[k], JSON.stringify(o)); }
  d.fav[k] = favOf(); R.sweep(d, W, t + 60 * D); assert.ok(d.fav[k], "back after two months: the message is shown first"); 
  d.fav[k] = favOf({ st: "watch" }); R.sweep(d, W, t); d.fav[k].end = "2027-02-01T10:00"; R.sweep(d, W, t + D); assert.equal(d.fav[k].seen, null, "a later closing time brings it back");
});
test("every new string exists in English and Arabic, with the same places for numbers, and replaces no older string", () => {
  const { en, ar } = R.T; assert.deepEqual(Object.keys(en).sort(), Object.keys(ar).sort()); const marks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k in en) { assert.equal(marks(en[k]), marks(ar[k]), k); assert.ok(/[\u0621-\u064a]/.test(ar[k]), k + " is Arabic"); }
  const old = /const T=\{en:[\s\S]*?\nconst BR=/.exec(page)[0]; for (const k in en) assert.ok(!new RegExp("[,{\\n]" + k + ":").test(old), k + " is already used");
  const ui = text("repair-ui.js"); for (const [, k] of ui.matchAll(/\bl\.((?:rq|fv|rc|mc)[A-Za-z0-9_]+)/g)) if (!k.endsWith("_")) assert.ok(k in en, k + " has no words");
});
test("the calculator asks nothing from another site by itself", () => { for (const f of ["repair.js", "repair-ui.js", "repair-text.js", "prices.js"]) assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|\.innerHTML=[^']|innerHTML='[^']/.test(text(f)), f); });
