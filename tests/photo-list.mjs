// Lists every photo on the site that AES did not take or draw, with its source, as CSV.
// Run: node tests/photo-list.mjs > photo-list.csv
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
const seed = JSON.parse(/id="seed" type="application\/json">([\s\S]*?)<\/script>/.exec(read("index.html"))[1]);
const SITE = { cs: "carsales.com.au", fb: "Facebook Marketplace", gt: "gumtree.com.au", mh: "Manheim", c24: "cars24.com.au", web: "web" }, SELLER = { p: "private seller", d: "dealer", a: "auction house" };
const rows = [];
for (const [y, mk, md, , km, p, , , s, , src, loc, url, img] of seed) if (img) { const linked = /^https:/.test(img);
  rows.push([linked ? "B. linked advert photo" : "A. copied advert photo", linked ? img : "img/" + img, "index.html", `${y} ${mk} ${md}, ${km} km, $${p}`, SITE[src] || src, SELLER[s] || s, loc || "", url || "", "none recorded", "off"]); }
const auc = JSON.parse(/id="aucseed" type="application\/json">([\s\S]*?)<\/script>/.exec(read("index.html"))[1]).rows;   // Manheim's photo address is built from the lot number, as aucCard() does
for (const [src, id, y, mk, md, , km] of auc) if (src === "mh") rows.push(["D. linked auction photo", `https://img.manheim.com.au/FP1300/AUB01MANF/item/${id.slice(0, 5)}/${id}1F.JPG`, "index.html (Auctions)", `${y} ${mk} ${md}, ${km} km`, "Manheim", "auction house", "", `https://www.manheim.com.au/passenger-vehicles/${id}/lot`, "none recorded", "off"]);
const code = /const REAL=(\{[\s\S]*?\}\});?\nconst FIND=/.exec(read("inspect.html")); const REAL = vm.runInNewContext("(" + code[1] + ")");
for (const [step, o] of Object.entries(REAL)) for (const [k, [cap, who, lic, , page]] of Object.entries(o)) rows.push(["C. openly licensed example photo", `inside inspect.html (step ${step}, picture ${k})`, "inspect.html", cap, "Wikimedia Commons", who, "", page, lic, "off"]);
rows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
const q = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
console.log(["group", "photo", "page", "what it shows", "source site", "seller or author", "suburb", "address of the advert or source page", "licence", "switch default"].join(","));
for (const r of rows) console.log(r.map(q).join(","));
