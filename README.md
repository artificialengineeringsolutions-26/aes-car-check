# بلية (Belya): car price and safety check, website version

Static website, no build step. Host on Vercel (free Hobby plan).

## What's in it
- `index.html`: the whole app (English and Arabic), with 5,594 cars and the Marketplace guide built in.
- `inspect.html`: the step-by-step inspection guide (English only), with a full report, a worth estimate, a comparison of inspected cars and Belya Scan reports pasted in as text. It reads its prices from the car list inside `index.html` (`#seed`), so keep that element and its column order.
- `ocr/`: Tesseract.js 7 (Apache 2.0) with English data. It reads a VIN from the camera on the phone. Loaded only when someone scans.
- `img/`: 23 real advert photos.
- `icon-*.png`, `manifest.webmanifest`: home screen icon for iPhone and Android.

## Differences from the Claude app version
- **Not on the website:** Snap a car (reading photos) and the web price search. Both need an AI key, so they only work in the Claude app version.
- **Saved checks:** kept in the phone's browser, on that phone only. They have no photos.
- **Works the same:** the price check, the deal groups, the review list with its filters and price order, the search circle, the photos, the ad links, the official check links and the checklist.

- **Inspection guide:** the VIN is read on the phone, and the model comes from VIN starts seen in the car list, so some cars must be chosen by hand. Quote requests open the visitor's own email app. Asking Claude about photos works only in the Claude version.

## Go live on Vercel
1. Put these files in a GitHub repository, for example `aes-car-check`.
2. On vercel.com, choose **Add New → Project** and import the repository. Framework preset: **Other**. No build command.
3. Choose **Deploy**. The address will be `https://<project-name>.vercel.app`.

## Pages

`index.html` holds five pages and shows one at a time: home, `#check`, `#deals`, `#auctions` and `#saved`. Each section has `data-pg` with its page name. They share one file because a car tapped in Deals or Auctions opens in Check. `see(id)` opens the page that holds a section. Old links (`#f`, `#rBox`, `#auBox`, `#sBox`) still work.

## Update the car list
Replace `index.html` in the repository. Once the repository is imported into Vercel, Vercel puts the new version live within a minute.

## Update the auction list

`#aucseed` in `index.html` holds the auction cars, read by hand from the Manheim, Pickles (Brendale and Eagle Farm) and Grays catalogues. When it is replaced, change `read` and `when` at its start (Brisbane time) and the words `auE`, `auS`, `auGa`, `auGb`, `auQ` and `auPkE` in both languages. A car leaves the page when its sale closes; a Pickles car with only a sale day leaves at the end of that day; one with no date stays. Cars with no kilometres or gearbox in the catalogue are left out.

## Ranking

Each car scores out of 100: price in range 40, time online 25, kilometres 15, age 10, how sure we are 10. Warning signs (too cheap, impossible kilometres, very old advert, cheaper elsewhere, too few similar cars) put a ceiling on the score. See `rankCalc` in `index.html`.

## Deep report and compare

Every check opens a deep report: price against kilometres, what to offer, first-year cost, known problems, later worth and a message to the seller. Up to 4 cars can be compared; they stay in the phone's browser (`cccmp`).

- `FAULTS` in `index.html` holds the known problems, read from CarsGuide on 26 December 2026.
- `QC` holds the Queensland fees, the RACQ inspection price and the fuel prices. Check them each July and October.
- Car list columns 21 and 22 are a warning from the advert (`wo`, `el`, `pj`, `pm`, `hd`) and a mark for a guessed fuel type.

## Get the app

`app.html` shows the install steps for iPhone, Android and computers. `install.js` holds the browser install box, and `sw.js` keeps the last copy for when there is no signal.
