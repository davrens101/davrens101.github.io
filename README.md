# Davis Rens | Portfolio and research archive

A career portfolio and a separate archive of Davis Rens's publicly released research. The manuscript PDFs are unchanged CC BY 4.0 copies from Zenodo and arXiv. Original attribution is retained; the site does not republish private material. The paper pages distinguish the theoretical results, what the code checks, and what remains outside the proof.

## Build

```sh
python3 scripts/build.py
python3 scripts/verify.py _site --external
python3 -m http.server --directory _site 8000
```

The builder uses only Python's standard library. It recreates its own `_site/` directory, checks each manuscript hash, and produces the Highwire metadata, the sitemap, `robots.txt`, a styled `404.html` (noindex, not in the sitemap) and the public PDF checksum file. Open `http://localhost:8000/` to preview; the HTML uses root-relative URLs. `scripts/screenshots.py CHROMIUM _site OUTPUT_DIR` captures the four named pages at two viewport sizes.

The home page is maintained in `templates/home.html`. `scripts/portfolio.py` defines the selected-work index, case titles and routes, and the shared page metadata (title, description, canonical link, icons, Open Graph and Twitter tags, JSON-LD). Edit case narratives and their inline SVGs in `templates/work/`. The home template keeps its own copy of the profile links; change them there as well as in `PROFILES`.

Social preview and icons are generated assets, committed so the build stays dependency free:

- `assets/portfolio-card.png` (1200 × 630) is the Open Graph and Twitter card: the hero crystal, the name and one line. Its source is `scripts/card.html`. To regenerate, serve the repository root over HTTP and capture that page at a 1200 × 630 viewport into the PNG.
- `assets/v9/icons/` holds `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` (a unit cell of rock salt on indigo). `python3 scripts/icons.py` regenerates them; it needs Pillow and is not part of the build.

### Home page (`assets/v9/`)

The home page is one scroll-driven page: a hero crystal that cools as you scroll, an interactive picture of the theorem, the claims, a bento of the work, the path, and contact. Everything except the 3D scenes is plain HTML and CSS, so the content is complete without JavaScript.

- `assets/v9/home.css` styles the page. `assets/v9/js/main.js` drives scroll, reveals, the thermometer, cursor and card tilt. The hero text reveal is a CSS animation, so first paint does not wait on JavaScript. The still poster stands in for the crystal until the first scroll, pointer, touch or key press (or a quiet six seconds); only then is three.js fetched. The energy landscape loads when its section is within about a screen of view. `assets/v9/js/lattice.js` is the hero crystal and `assets/v9/js/landscape.js` is the energy-landscape schematic. Both are three.js scenes that pause when off screen.
- `assets/v9/vendor/three.min.js` is three.js r187 bundled with esbuild (MIT, see `three.LICENSE`). three.js ships no `.min.js` any more, so it is built from `assets/v9/vendor/three-entry.js`, which re-exports only the symbols the scenes use. To rebuild, copy that entry into an empty directory and run `npm install --no-save three@0.187.0 esbuild`, then `npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=none --outfile=three.min.js`.
- `assets/v9/fonts/` holds latin variable-weight woff2 files for Bricolage Grotesque, Inter and JetBrains Mono (SIL OFL; see `OFL.txt`). `assets/v9/img/hero-poster*.webp` is the still hero used before WebGL starts and when it is unavailable.
- Without WebGL the hero shows the poster and the theorem section shows an inline SVG schematic. With `prefers-reduced-motion` the page is static: one lattice frame is drawn, there is no scroll scrub or continuous rendering, and the dial still works. Without WebGL three.js is not loaded at all.
- The crystal and the energy landscape are schematics, labelled as such on the page. The theorem claims are limited to what the three arXiv abstracts state; the papers are sole-author preprints and are not peer reviewed.

### Case studies and research pages (`assets/v9/`)

Every subpage (`/work/`, the case studies, `/research/`, the paper pages and `404.html`) shares one stylesheet, `assets/v9/pages.css`, and one small script, `assets/v9/js/pages.js` (nav tuck-away and reveals). `assets/v9/js/field.js` draws the background field behind each page header and mounts itself on any element with `data-field`; each research theme and the 404 page use a different formation. The pages work without JavaScript and without WebGL. No analytics, trackers, CDN or external fonts are used.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results. One preserved file, `replay-data/cubic-pair-clustering-ceiling/output.txt`, differs from the pinned original in two link lines, which point to this site and to the `davrens101` repository.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
