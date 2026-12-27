# Belya tests

Two sets. Neither needs an account or a key, and nothing leaves the computer.

## 1. Checks without a browser (about 1 second)

```
node --test
```

From the repository folder. Node 20 or later finds `tests/static.test.mjs` itself. It checks that every script
parses, each page has a title, a phone viewport and no repeated `id`, the car list is whole (5,594 rows, 19 to 22 columns,
in the order `inspect.html` reads), the 23 photos are all there and all used, the photo switch
(`photos.js`) and `.vercelignore` agree, the icons match the manifest, the
offline list in `sw.js` covers what each page needs, every local file a page names exists, and no file holds a key.

`tests/repair.test.mjs` runs with the same command: ten invented condition reports, the sums for two cars worked out by hand,
saving, export and import, and auctions before and after their closing time.

## 2. Page tests in headless Chrome, desktop (1366 x 900) and phone (390 x 844) sizes (about 10 minutes a run)

```
node tests/pages.mjs            all scenarios
node tests/pages.mjs I0         only the scenarios whose id starts with I0
```

Run it twice, with `PHOTOS=off` (the default) and `PHOTOS=on`. The setting changes `photos.js` for the run only, not the
file. With photos off, a check fails if any advert photo is asked for, from this site or another.

Needs Playwright and Chrome on the computer. The script looks for Playwright in `node_modules` first, then in
`PLAYWRIGHT_PATH`; Chrome in `CHROME` or `/usr/bin/google-chrome`. It serves the folder itself
(`tests/server.mjs`, which behaves like Vercel: `/` is `index.html`, unknown paths 404) and blocks every address
outside it, so a check also fails if a page asks another site for anything other than fonts and advert photos.

Scenarios: Z01 the accessibility points fixed on 26 Dec 2026, H01 to H15 the home page (price check, gearbox and fuel, odd input, saved checks, deal groups, filters,
sorting, whole-list sums, search circle, Arabic, deal strip, dark mode and keyboard, auctions, deep report and compare, an odometer to be confirmed), I01 to I05 the inspection guide
(clean car, bad car and comparison, VIN typed and sent from the price check, VIN read from a photo, example photos), A01 the app page,
R01 to R03 the repair calculator, my auction cars and ended auctions (390 x 844 and 1440 x 900, both languages, clock set by the test), O01 and O02 no signal after a first visit.

Results go to `tests/pages-results.json` (or to the folder in `RESULTS_DIR`); `.gitignore` keeps that file out of git.
