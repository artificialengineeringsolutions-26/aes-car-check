// Generated "no" lists: every pair and triple of fault words behind each no-word. Nothing in any of them may get a price or be listed as a fault.
const PARTS = ["engine", "gearbox", "diff", "brake", "clutch", "oil", "coolant", "transmission", "fuel", "airbag", "ABS", "suspension", "steering", "turbo", "exhaust", "battery"];
const ENDS = ["noise", "issues", "leaks", "faults", "lights", "problems", "damage"], ALONE = ["rust", "hail", "dents", "scratches", "accident damage", "smoke", "leaks", "knocks", "rattles", "cracks"];
const NOS = ["No", "Nil", "Without", "Free of", "No signs of", "There is no", "Does not have", "None of the usual", "No visible", "Car has no"], JOINS = ["or", "and", "nor"];
const AR_PARTS = ["المحرك", "الفتيس", "الفرامل", "الكلتش", "العفشة", "الدركسيون"], AR_ALONE = ["صدأ", "خدوش", "خبطات", "دخان", "تسريب"], AR_NOS = ["لا يوجد", "لا توجد", "بدون", "مفيش"];
export function noLists() {
  const out = new Set(), three = (W, f) => { for (let a = 0; a < W.length; a++) for (let b = 0; b < W.length; b++) if (a !== b) { f([W[a], W[b]]); for (let c = b + 1; c < W.length; c++) if (c !== a) f([W[a], W[b], W[c]]); } };
  let i = 0;
  three(PARTS, w => { for (const e of ENDS) { const n = NOS[i++ % NOS.length], j = JOINS[i % JOINS.length]; out.add(`${n} ${w.slice(0, -1).join(", ")} ${j} ${w.at(-1)} ${e}`); } });
  for (const n of NOS) for (const j of JOINS) three(ALONE, w => { out.add(`${n} ${w.slice(0, -1).join(", ")} ${j} ${w.at(-1)}`); if (j === "or") { out.add(`${n} ${w.join(", ")}`); out.add(`${n} ${w.join(" or ")}`); } });
  three(PARTS.slice(0, 8), w => { for (const e of ENDS) { out.add(`No ${w.join(", ")} ${e}`); out.add(`No ${w.map(x => x + " " + e).join(" or ")}`); out.add(`No ${w.map(x => x + " " + e).join(", ")}`); out.add(`No ${w.join("/")} ${e}`); out.add(`No ${e} from ${w.slice(0, -1).join(", ")} or ${w.at(-1)}`); } });
  for (const n of AR_NOS) { three(AR_ALONE, w => { for (const g of [" أو ", "، ", " ولا "]) out.add(`${n} ${w.join(g)}`); out.add(`${n} ${w.slice(0, -1).join("، ")} أو ${w.at(-1)}`); out.add(`${n} ${w.join(" و")}`); }); three(AR_PARTS, w => { out.add(`${n} صوت في ${w.slice(0, -1).join("، ")} أو ${w.at(-1)}`); out.add(`${n} مشاكل في ${w.join(" و")}`); }); }
  return [...out]; }
// a real fault after a "no" list: the fault must be found, and nothing the "no" covers
export const AFTER = [["front bumper cracked", "bumper"], ["clutch slipping", "clutch"], ["tyres are worn", "tyre"], ["brakes need attention", "brakev"], ["windscreen is cracked", "glass"], ["battery flat", "bat"], ["left door dented", "pdr"]];
export const HEADS = ["No rust", "No rust, hail or dents", "No oil, coolant or fuel leaks", "No engine, gearbox or diff noise", "Free of rust, dents and scratches", "Without rust or hail", "No accident damage"];
