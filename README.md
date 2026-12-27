# بلية (Belya): car price and safety check, website version

Static website, no build step. Host on Vercel (free Hobby plan).

## What's in it
- `index.html`: the whole app (English and Arabic), with 5,594 cars and the Marketplace guide built in.
- `inspect.html`: the step-by-step inspection guide (English only), with a full report, a worth estimate, a comparison of inspected cars and Belya Scan reports pasted in as text. It reads its prices from the car list inside `index.html` (`#seed`), so keep that element and its column order.
- `ocr/`: Tesseract.js 7 (Apache 2.0) with English data. It reads a VIN from the camera on the phone. Loaded only when someone scans.
- `photos.js`: the switch for every photo AES did not take or draw. **Both sets are off** until Mohamed decides. See "Photos" below.
- `img/`: 23 photos copied from adverts. Not shown, and kept out of the website by `.vercelignore`, while `adverts` is off.
- `icon-*.png`, `manifest.webmanifest`: home screen icon for iPhone and Android.

## Differences from the Claude app version
- **Not on the website:** Snap a car (reading photos) and the web price search. Both need an AI key, so they only work in the Claude app version.
- **Saved checks:** kept in the phone's browser, on that phone only. They have no photos.
- **Works the same:** the price check, the deal groups, the review list with its filters and price order, the search circle, the photos, the ad links, the official check links and the checklist.

- **Inspection guide:** the VIN is read on the phone, and the model comes from VIN starts seen in the car list, so some cars must be chosen by hand. Quote requests open the visitor's own email app. Asking Claude about photos works only in the Claude version.

## Photos
| Set in `photos.js` | What it covers | When off |
|---|---|---|
| `adverts` | 23 photos copied from adverts (`img/`) 1,598 shown straight from Gumtree's image server, and 190 auction photos shown from Manheim's | Every car shows a drawing made for Belya, with "Photo in ad" where the advert has a photo. Nothing is asked from Gumtree or Manheim. Prices, ranking and filters give the same answers |
| `guide` | 16 example photos in the inspection guide, from Wikimedia Commons, each with its author and licence | Each step keeps its own drawings and its link to look for real photos |

To turn a set on, change its word to `true` in `photos.js`. For `adverts`, also delete the line `img/` from `.vercelignore`. `node --test` checks that the two agree.
`node tests/photo-list.mjs` lists every photo with its source.

## Go live on Vercel
1. Put these files in a GitHub repository, for example `aes-car-check`.
2. On vercel.com, choose **Add New → Project** and import the repository. Framework preset: **Other**. No build command.
3. Choose **Deploy**. The address will be `https://<project-name>.vercel.app`.

## Update the car list
Replace `index.html` in the repository. Once the repository is imported into Vercel, Vercel puts the new version live within a minute.

## Ranking

Each car scores out of 100: price in range 40, time online 25, kilometres 15, age 10, how sure we are 10. Warning signs (too cheap, impossible kilometres, very old advert, cheaper elsewhere, too few similar cars) put a ceiling on the score. See `rankCalc` in `index.html`.

## Deep report and compare

Every check opens a deep report: price against kilometres, what to offer, first-year cost, known problems, later worth and a message to the seller. Up to 4 cars can be compared; they stay in the phone's browser (`cccmp`).

- `FAULTS` in `index.html` holds the known problems, read from CarsGuide on 26 December 2026.
- `QC` holds the Queensland fees, the RACQ inspection price and the fuel prices. Check them each July and October.
- Car list columns 21 and 22 are a warning from the advert (`wo`, `el`, `pj`, `pm`, `hd`) and a mark for a guessed fuel type.

## Repair calculator, my auction cars and ended auctions

- `repair.js`: the faults Belya knows, the report reader, the sums, saving, export and import, and when an auction ends. No page code.
- `repair-text.js`: the words, English and Arabic. `repair-ui.js`: draws it on the home page. Without these three files the rest still works.
- `prices.js`: the repair price guide, shared with `inspect.html`. `reader.js`: loads the text reader in `ocr/`, shared too.
- **Every built-in figure is a rough guide.** Prices: from `prices.js` (its sources are in the file) and the body prices in the Manheim condition guide. Part lists and hours: Belya's own, with no published source and not checked by a mechanic.
- **The report reader's rule** (in full at the top of the reader in `repair.js`): a line is a fault, no fault, or for the user to place by hand. It is "no fault" only when every word in it is accounted for: a no-word, a known defect word, a known part, praise or filler. One unknown word sends the whole line to the user. "No" and a defect ("no leaks") is good news; "no" and something the car should have or do ("no reverse") is a fault. A no-word reaches over its own list and stops at the next no-word, "but", "except", a dash, a semicolon or a full stop. Praise with a limit ("only", "when cold", "until") is never no fault. Fault words match whole words only. Lines about keys, papers, money owing or the sale go in a folded group of their own. In doubt: place by hand. Finished work is shown in a list of its own and never priced.
- `node tests/labelled.mjs` measures the reader on more than 60,000 labelled lines: listed in error, vanished, by hand, right. The first two must stay at 0. When a real report goes wrong, add its wording there or to `tests/report-lines.mjs` first.
- An empty or unreadable box counts as not typed: the guide figure comes back, or the box says "not typed".
- What the visitor types stays in the browser (`ccrepair`). The page fetches nothing from any other site: part searches and the map are links the visitor taps.
- **When the auction list is replaced**, change `read` and `when` at the start of `#aucseed` too (Brisbane time), and the words `auE`, `auS`, `auQ`, `auGa`, `auGb`. A test checks that they agree. `end` = closing time, `live` = a live sale on that day, `start` = only the opening is known. Only the first two make a car leave the list.
- A PDF cannot be read here: that needs a library that is not in the repository.

## Get the app

`app.html` shows the install steps for iPhone, Android and computers. `install.js` holds the browser install box, and `sw.js` keeps the last copy for when there is no signal.
