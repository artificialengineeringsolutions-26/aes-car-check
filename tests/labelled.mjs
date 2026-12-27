// The labelled set: report lines with what they really say. Every line is invented. It is run on every test run (tests/repair.test.mjs), and
// `node tests/labelled.mjs [folder ...]` prints the table for one or more copies of the site.
//   none   nothing is wrong, or the work was done. Any fault listed is an error.
//   fault  there is a real fault. It must be listed, or the line must be with the user. `ok` names the faults that may be listed.
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath, pathToFileURL } from "node:url";
import { GOODNEWS, LIMITS, LATE_GOOD, LATE_BAD, CLASS_GOOD, CLASS_LATE, COST_LINES, TINT, TROUBLED } from "./good-news.mjs"; import { REPORTS10, LATER } from "./reports.mjs";
import { NAMED, MORE } from "./report-lines.mjs"; import { noLists, AFTER, HEADS } from "./no-lists.mjs";
const none = (from, a) => a.map(t => ({ from, t, want: "none" })), bad = (from, a, ok) => a.map(t => ({ from, t, want: "fault", ok }));
const L = s => s.trim().split("\n").map(x => x.trim()).filter(Boolean);
/* ---- plain lines, sentence and form style ---- */
const GOODLINES = L(`
No accident damage
No structural damage found
No signs of flood damage
Nil hail damage
No rust noted
No visible rust underneath
Engine runs smoothly
Engine starts and runs well
Gearbox shifts smoothly
Transmission operates correctly
Brakes work well
Brakes in good condition
All tyres good
Tyres in excellent condition
Battery ok
Air con cold
Air con working
Steering straight
Suspension quiet
No knocks from suspension
No warning lights
No warning lights on dash
No fault codes
No codes found
No oil leaks found
No coolant leaks
No leaks
No smoke
No smoke from exhaust
Does not smoke
Does not leak
Not leaking
Not rusty
Not smoking
Has no rust
Car has no leaks
There are no dents
There is no rust
Without damage
Free of rust
Free from dents
Free of hail damage
Interior clean
Interior in good condition
Seats clean, no tears
No tears in seats
No smells
No odours
Paint in good condition
Paint good, no scratches
Body straight
Body straight and clean
Windscreen clean, no chips
No chips or cracks in windscreen
No repairs needed
No repairs required
No work needed
No attention required
Never been in an accident
Never flooded
No noise from gearbox
No noise from engine or gearbox
No damage to bonnet, doors or roof
No vibration at highway speed
No play in steering
No wear on tyres
No overheating
No misfire
Hail: no
Hail: none
Hail damage: nil
Rust: no
Rust: none
Rust: nil
Rust - none
Rust: N
Rust: n/a
Structural damage: no
Structural damage: none noted
Flood damage: no
Accident damage: none
Accident history: none
Accident history: nil
Warning lights: none
Warning lights: no
Warning lights: 0
Fault codes: none
Oil leaks: no
Oil leaks: nil
Coolant leaks: none
Smoke: no
Smoke: none
Engine noise: none
Engine noise: no
Gearbox noise: none
Suspension noise: no
Dents: none
Dents: 0
Scratches: none
Scratches: nil
Engine: ok
Engine: good
Engine: runs well
Gearbox: ok
Gearbox: good
Brakes: ok
Brakes: good
Tyres: good
Tyres: ok
Battery: good
Air con: working
Air con: cold
Steering: ok
Suspension: ok
Exhaust: ok
Interior: clean
Interior: good
Body: straight
Paint: good
Windscreen: ok
Clutch: ok
Clutch: good
Overall condition: good
Faults: none
Damage: none
Issues: nil
Problems: none
Repairs needed: none
Odometer: 145000 km
Transmission: automatic
Fuel: diesel
Colour: white
Year: 2015
Doors: 5
Keys: 2
Starts: yes
Air con working: yes
Accident free: yes
Rust free
Accident free
No rust, no dents, no leaks
No rust, hail or accident damage
No dents, scratches or rust
No engine, gearbox or diff noise
No brake, clutch or gearbox issues
No airbag, ABS or engine lights
No oil, coolant or fuel leaks
لا يوجد صدأ
لا توجد تسريبات
لا يوجد دخان
لا يوجد صوت في المحرك
بدون خدوش
بدون حوادث
المحرك سليم
الفرامل جيدة
الإطارات جيدة
الصدأ: لا
البرد: لا
الدخان: لا يوجد
تسريب زيت: لا
لا يوجد صدأ أو خبطات
Engine replaced 2022
Gearbox rebuilt 2021
Clutch replaced at 120,000 km
Timing belt replaced last year
Brake pads replaced recently
New battery fitted
New tyres fitted 2025
Windscreen replaced
Radiator replaced 2023
Alternator replaced
Head gasket repaired 2020
Rust repaired
Dents repaired
Dents removed by PDR
Hail damage repaired
Oil leak repaired
Water pump replaced last service
Bumper resprayed
Air con regassed
Serviced March 2025
Starter motor replaced
Shocks replaced 2024
Previous hail damage, repaired
None sighted: rust
Flood damaged? N
WOVR status: Not recorded
No damage noted: mirror, air con, timing chain
No defects found: engine, brakes
تم تغيير المحرك
تم تغيير الإطارات
تم إصلاح الصدأ
بطارية جديدة`);
const FAULTLINES = L(`
Engine noise
Engine knocking
Engine knocks when cold
Engine misfires
Engine smoking
Engine smokes on start
Engine overheats
Engine light on
Check engine light on
Engine oil leak
Oil leak from rocker cover
Oil leaking from engine
Leaks oil
Loses coolant
Coolant leak
Radiator leaking
Water pump leaking
Head gasket blown
Timing chain noisy
Timing belt overdue
Drive belt squealing
Engine mount broken
Engine down on power
Loss of power
Rough idle
Turbo whine
Turbo failed
Injectors faulty
Fuel pump noisy
Fuel leak
DPF blocked
DPF light on
Exhaust blowing
Exhaust leaking
Exhaust hanging off
Blue smoke from exhaust
Gearbox slipping
Gearbox jerks into second
Gearbox noisy
Gearbox leaking
Transmission shudders
No reverse
No reverse gear
No drive
Won't go into reverse
Crunches into third
Clutch slipping
Clutch worn
Clutch heavy
Diff whine
Diff noisy
Driveshaft clicking
CV boot split
CV joint noisy
Wheel bearing noisy
Wheel bearing worn
Brakes worn
Brakes squeal
Brake pads worn
Brake pads low
Front discs scored
Brake fluid leak
No brakes
Handbrake not working
ABS light on
Airbag light on
Airbags deployed
Traction control light on
Battery flat
Battery weak
Battery dead
Not charging
Alternator faulty
Starter motor faulty
Does not start
Won't start
Hard to start
Not running
No start
No spark
No compression
No oil pressure
No spare key
One key only
Key missing
Tyres worn
Tyres bald
Two tyres bald
Tyres worn on inside edge
Tyre puncture
Wheels kerbed
Alloy cracked
Shocks leaking
Struts worn
Suspension knocks
Suspension arm bent
Bushes worn
Ball joint worn
Steering heavy
Steering rack leaking
Steering wheel vibrates
Pulls to the left
Needs wheel alignment
Windscreen cracked
Windscreen chipped
Rear window smashed
Power window not working
Window stuck down
Central locking faulty
Door handle broken
Door won't close
Mirror broken
Headlight cracked
Headlight not working
Tail light broken
Bumper cracked
Bumper hanging off
Rear bumper dented
Door dented
Bonnet dented
Roof dented
Hail damage
Hail damage to roof
Hail damage: yes
Rust in sills
Rust under doors
Rusty floor
Paint faded
Paint peeling
Clear coat peeling
Deep scratch on door
Scratched bumper
Scratches down left side
Panel damage
Guard damaged
Front end damage
Structural damage
Chassis bent
Accident damage
Flood damage
Water damage
WOVR
Repairable write-off
Seat torn
Seats stained
Dash cracked
Headlining sagging
Smells of smoke
Bad smell inside
Water leak into boot
Air con not working
Air con not cold
No air con
Air con noisy
Radio not working
Horn not working
Wipers not working
Sunroof stuck
Speedo not working
Electrical fault
Warning light on
Hybrid battery faulty
Service overdue
No service history
Needs service
Needs new tyres
Needs brakes
Needs clutch
Requires gearbox repair
Gearbox needs rebuild
Engine needs replacing
Engine seized
Battery needs replacing
Replace battery
Rust: yes
Rust: minor
Rust: surface rust on underbody
Oil leaks: yes
Oil leak: minor
Warning lights: engine
Warning lights: ABS
Engine: noisy
Engine: knocking
Gearbox: slipping
Gearbox: poor
Brakes: worn
Brakes: poor
Tyres: bald
Tyres: 2 worn
Battery: flat
Battery: dead
Clutch: worn
Air con: not working
Air con: faulty
Air con working: no
Starts: no
Steering: pulls left
Suspension: worn
Exhaust: leaking
Windscreen: cracked
Interior: torn seat
Body: dents x3
Body: rear guard damaged
Paint: peeling
Dents: 4
Scratches: 2
Structural damage: yes
Accident damage: yes
Faults: gearbox
Engine replaced 2022, now knocking
Gearbox rebuilt but slipping
Radiator replaced, still leaking
Tyres good but brakes worn
Tyres good, brakes worn
Engine good, gearbox slipping
Interior clean, roof dented
No rust except rear arches
No leaks other than rocker cover
No damage except dented door
Not free of rust
Not without faults
Not rust free
Not undamaged
Not free from damage
Never without a warning light
Not a clean body
Engine, gearbox and diff noisy
Tyres, brakes and battery need replacing
Oil, coolant and transmission leaks
Rust, hail and accident damage
No rust gearbox slipping
No rust with gearbox slipping
No rust work needed on clutch
No rust, but exhaust blowing
No rust, but rear bumper hanging off
No oil leaks, loses coolant
No rust or hail - worn brakes
No hail; exhaust blowing
No rust. Exhaust blowing
Engine knocks, no oil pressure
No compression on cylinder 3
No air con, no power steering
Won't go into reverse, no other gearbox faults
Does not run
Doesn't drive
Drives a bit funny
Works intermittently
صوت في المحرك
تسريب زيت
الفرامل ضعيفة
الإطارات تالفة
البطارية ضعيفة
التكييف لا يعمل
السيارة لا تشتغل
الزجاج مشروخ
الصدام مكسور
يوجد صدأ
الصدأ: نعم
خبطات في الباب
مفتاح واحد
لا يوجد مفتاح احتياطي
الفتيس بيزحلق
لا يوجد صدأ ولا يعمل التكييف
لا يوجد صدأ لكن المحرك فيه صوت`);
/* written after the rule was finished, to see whether it holds on lines it was not made for */
const LATE = ["Runs well when cold", "No engine codes, no reverse, some rust", "Good runner no reverse", "Clean car, no first gear", "Tidy, gearbox crunches", "No rust. No brakes.", "Goes well stops badly", "All good except clutch", "Engine good, no power", "Tyres good no tread left", "No issues, needs tyres", "No issues needs tyres", "No problems other than flat battery", "Excellent condition, no keys", "Good car, no reverse", "No faults, ABS light on", "No smoke, no oil pressure, no rust", "Gearbox good but no third gear", "Engine starts but dies", "Engine starts then stops", "Not leaking but smokes", "No visible damage, doors do not open", "No damage, windows do not work", "No dents nor working horn", "No lights", "No indicators", "No mirrors", "No windscreen", "No bumper", "No seats", "No rear seat", "No engine", "No gearbox", "Without engine", "Without battery", "Rust free apart from tailgate", "Rust: no. Brakes: no", "Body good, paint off", "Clear title, no rust, chain noise", "No oil in engine", "No coolant", "No fuel", "No grip on tyres", "No cooling", "Good, no cold air", "No record of service", "Doors ok locks not ok", "لا يوجد صدأ ولا فرامل", "المحرك جيد لكن لا يوجد زيت", "السيارة نظيفة بدون بطارية"], LATEOK = ["Free of charge", "No water in oil", "No history of accidents"];
/* ---- generated, in the way the independent review describes ---- */
const cross = (a, b, f) => a.flatMap(x => b.map(y => f(x, y)));
const three = (W, E) => { const o = []; for (let a = 0; a < W.length; a++) for (let b = 0; b < W.length; b++) for (let c = b + 1; c < W.length; c++) if (a !== b && a !== c) o.push(`No ${W[a]}, ${W[b]} or ${W[c]} ${E}`); return o; };
const LISTS224 = [...three(["engine", "gearbox", "diff", "brake", "clutch"], "noise").slice(0, 28), ...["issues", "leaks", "faults", "problems", "damage", "concerns", "defects"].flatMap(e => three(["oil", "coolant", "fuel", "transmission", "brake"], e).slice(0, 28))];
const FORMS30 = L(`No X
Nil X
No visible X
No signs of X
No sign of X
No evidence of X
No obvious X
No X found
No X noted
No X seen
No X detected
No X present
No X reported
No X observed
X: no
X: none
X: nil
X: n/a
X: N/A
X: none noted
X: none found
X: not present
X: 0
X - none
X - no
Without X
Free of X
There is no X
Car has no X
Does not have X`), DEFECTS18 = ["rust", "hail damage", "oil leaks", "coolant leaks", "engine noise", "gearbox noise", "warning lights", "structural damage", "accident damage", "flood damage", "dents", "scratches", "smoke", "fault codes", "suspension noise", "brake noise", "paint damage", "cracks"];
const PARTS15 = ["Engine", "Gearbox", "Clutch", "Battery", "Alternator", "Starter motor", "Radiator", "Water pump", "Windscreen", "Timing belt", "Brake pads", "Tyres", "Shocks", "Steering rack", "Exhaust"], DONE18 = ["replaced", "replaced 2024", "replaced last year", "replaced at 120,000 km", "replaced last service", "recently replaced", "renewed", "renewed 2023", "repaired", "repaired 2022", "reconditioned", "rebuilt", "has been replaced", "was replaced in 2021", ": replaced", ": replaced 2023", "replaced under warranty", "changed last year"];
const STATE30 = ["faulty", "worn", "damaged", "leaking", "noisy", "broken", "needs replacing", "needs repair", "requires attention", "requires replacement", "to be replaced", "is worn", "is faulty", "is leaking", "are damaged", "needs attention", "needs to be replaced", ": faulty", ": worn", ": needs replacing", ": requires attention", "poor", ": poor", "cracked", "failed", "has failed", "is noisy", "needs work", "must be replaced", "problem"];
const HAVE29 = ["no reverse gear", "no spare key", "no air con", "does not start", "no brakes", "no reverse", "no drive", "no start", "no compression", "no oil pressure", "no charge", "no power", "no spark", "no service history", "no heater", "no power steering", "not charging", "not starting", "not running", "won't start", "doesn't start", "will not start", "air con not working", "windows not working", "radio not working", "does not drive", "does not run", "no log book", "no compression on cylinder 3"];
const OPEN15 = ["No oil leaks", "No rust", "No faults", "No engine noise", "No warning lights", "No dents", "No leaks", "No hail damage", "No accident damage", "No smoke", "No scratches", "No visible rust", "No gearbox noise", "No structural damage", "No signs of rust"];
const UNKNOWN = ["exhaust blowing", "rear bumper hanging off", "loses coolant", "worn brakes", "clutch slipping", "gearbox whines", "tow bar bent", "sump weeping", "tyres bald", "windscreen cracked", "boot will not close", "pulls hard left"];
const JOIN = [" and ", " & ", " or ", " nor ", " / ", " with ", ", ", ", and ", " but ", ", but ", " - ", "; ", ". ", " however ", " – "];
const ENDS = ["noisy", "leaking", "faulty", "worn", "damaged"], ENDP = ["Engine", "Gearbox", "Diff", "Transmission", "Brakes", "Clutch", "Body", "Interior", "Seats"];
const listEnd = []; for (const a of ENDP) for (const b of ENDP) for (const c of ENDP) if (a !== b && b !== c && a !== c) for (const e of ENDS) listEnd.push({ from: "lists of parts with one fault word at the end", t: `${a}, ${b.toLowerCase()} and ${c.toLowerCase()} ${e}`, want: "fault", each: [a, b, c].map(x => `${x} ${e}`) });
const GONE = ["spare key", "service history", "brakes", "air con", "reverse gear", "power steering", "compression", "power"], gone = []; for (const a of GONE) for (const b of GONE) if (a !== b) for (const j of [" or ", ", ", " and ", ", no ", " and no ", " nor "]) gone.push({ from: "two missing things in one line", t: `No ${a}${j}${b}`, want: "fault", each: [`No ${a}`, `No ${b}`] });
const pairs = []; for (const a of ["Engine noisy", "Clutch slipping", "Tyres bald", "Windscreen cracked", "Battery flat", "Door dented", "Brakes worn", "Radiator leaking", "No spare key", "Does not start"]) for (const b of ["engine noisy", "clutch slipping", "tyres bald", "windscreen cracked", "battery flat", "door dented", "brakes worn", "radiator leaking", "no spare key", "does not start"]) if (a.toLowerCase() !== b) for (const j of [", ", " and ", "; ", " / ", " - ", " but ", " with ", " plus "]) pairs.push({ from: "two faults in one line", t: a + j + b, want: "fault", each: [a, b] });
const CONCERN = cross(["No air con", "No battery", "No brake", "No gearbox", "No clutch", "No steering", "No power steering", "No heater"], ["concerns", "movement", "noise", "faults", "issues", "problems", "damage", "leaks", "wear", "smell"], (a, b) => `${a} ${b}`).concat(cross(["mirror", "air con", "timing chain", "engine", "brakes", "gearbox", "battery"], ["mirror", "air con", "timing chain", "engine", "brakes", "gearbox", "battery"], (a, b) => a === b ? "" : [`No damage noted: ${a}, ${b}`, `No defects found: ${a}, ${b}`]).flat().filter(Boolean));
export function labelled() {
  const mine = NAMED.concat(MORE).filter(([t, k]) => !["left", "safe"].includes(k)).map(([t, k]) => ["fine", "done"].includes(k) ? { from: "report-lines.mjs", t, want: "none" } : { from: "report-lines.mjs", t, want: "fault" });
  return [
    ...none("plain lines, nothing wrong or work done", GOODLINES), ...bad("plain lines, real faults", FAULTLINES), ...mine, ...none("good news", GOODNEWS.concat(LATE_GOOD)), ...none("colours, equipment, Arabic quiet", CLASS_GOOD.concat(CLASS_LATE, TINT)), ...bad("trouble the reader cannot price", TROUBLED), ...bad("keys, papers and counts that cost money", COST_LINES), ...bad("plain faults made of words that also praise", LATE_BAD), ...bad("praise with a limit", LIMITS), ...REPORTS10.concat(LATER).flatMap(r => r.lines.map(([k, t]) => ({ from: "whole reports", t, want: k === "-" ? "fault" : "none" }))),
    ...bad("written after the rule, real faults", LATE), ...none("written after the rule, nothing wrong", LATEOK),
    ...none("224 lists behind one no", LISTS224), ...none("30 forms of no x 18 defects", cross(FORMS30, DEFECTS18, (f, d) => { const t = f.replace("X", d); return t[0].toUpperCase() + t.slice(1); })), ...none("15 parts x 18 ways to say done", cross(PARTS15, DONE18, (p, d) => d[0] === ":" ? p + d : p + " " + d)),
    ...none("no-lists.mjs, generated", noLists()), ...none("no + part + kind of defect", CONCERN),
    ...bad("15 parts x 30 states", cross(PARTS15, STATE30, (p, d) => d[0] === ":" ? p + d : p + " " + d)),
    ...bad("435: no ... and a fault that starts with no", cross(OPEN15, HAVE29, (o, h) => `${o} and ${h}`)),
    ...bad("the same with 15 joining words", JOIN.flatMap(j => cross(OPEN15, HAVE29, (o, h) => o + j + h))),
    ...bad("no ..., then a fault or a word not known", JOIN.flatMap(j => cross(OPEN15.concat(HEADS), UNKNOWN, (o, h) => o + j + h))),
    ...HEADS.flatMap(h => AFTER.flatMap(([a, f]) => [", ", " but ", ". ", "; ", " and ", " - "].map(j => ({ from: "a fault after a no list", t: h + j + a, want: "fault", ok: [f] })))),
    ...listEnd, ...gone, ...pairs]; }
const OPENERS = /rust|crash|hail|pdr|scratch|smoke|oil|cool|enoise|cel|other|warn/;
export function judgeLine(R, x) {
  const o = R.read(x.t), h = [...o.hits].map(z => z.f), left = [...o.left].length > 0, lost = !h.length && !left;
  if (x.want === "none") return h.length ? "error" : left ? "hand" : "right";
  if (x.ok && h.some(f => !x.ok.includes(f))) return "error";
  /* "No oil leaks and no brakes": what the first no denies must not be listed */
  if (/^No (oil leaks|rust|faults|engine noise|warning lights|dents|leaks|hail damage|accident damage|smoke|scratches|visible rust|gearbox noise|structural damage|signs of rust)( and | & | or | nor | \/ | with |, | but | - |; |\. | however | – )/.test(x.t)) { const deny = { "oil leaks": /^(oil|cool)$/, rust: /^rust$/, "engine noise": /^enoise$/, "warning lights": /^(cel|abs|srs|warn)$/, dents: /^pdr/, "hail damage": /^hail$/, "accident damage": /^crash$/, smoke: /^smoke$/, scratches: /^scratch$/, "structural damage": /^crash$/ }; for (const k in deny) if (x.t.startsWith("No " + k) && h.some(f => deny[k].test(f))) return "error"; }
  /* every fault in the line must be there, or the line must be with the user */
  if (x.each && !left) for (const t of x.each) { const one = [...R.read(t).hits].map(z => z.f); if (one.length && !one.some(f => h.includes(f))) return "vanished"; }
  return lost ? "vanished" : h.length ? "right" : "hand"; }
export const load = root => { const box = { window: {}, localStorage: { getItem: () => null, setItem() {} } }; vm.createContext(box); for (const f of ["prices.js", "repair.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), box); return box.window.BelyaRepair; };
export function measure(R, set = labelled()) { const all = { error: 0, vanished: 0, hand: 0, right: 0 }, by = {}, ex = { error: [], vanished: [] }; for (const x of set) { const k = judgeLine(R, x); all[k]++; (by[x.from] ??= { error: 0, vanished: 0, hand: 0, right: 0 })[k]++; if (ex[k]) ex[k].push(x.t); } return { n: set.length, all, by, ex }; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dirs = process.argv.slice(2); if (!dirs.length) dirs.push(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
  for (const d of dirs) { const m = measure(load(d)); console.log(`\n${d}: ${m.n} lines`, m.all); for (const k in m.by) console.log("  ", JSON.stringify(m.by[k]).padEnd(58), k); if (dirs.length === 1) for (const k in m.ex) { const a = m.ex[k]; if (a.length) console.log(k, a.length, a.filter((_, i) => i % Math.ceil(a.length / 40) === 0)); } }
}
