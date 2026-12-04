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

- `assets/portfolio-card.png` (1200 × 630) is the Open Graph and Twitter card: the name, one line and a bowl of dotted rings, on black. Its source is `scripts/card.html`, which draws the particles with a fixed seed. To regenerate, serve the repository root over HTTP and capture that page at a 1200 × 630 viewport into the PNG.
- `assets/v10/icons/` holds `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` (a unit cell of rock salt). `python3 scripts/icons.py` regenerates them; it needs Pillow and is not part of the build.

### Home page (`assets/v10/`)

The home page is one scroll-driven page that cools as you read it, from 300 K at the top to 10 mK at the bottom: a hero, the Berkeley Lab years, the company, the evals, the theorem, and contact. Everything except the particle field and the energy landscape is plain HTML and CSS, so the content is complete without JavaScript.

- `assets/v10/home.css` styles the page. `assets/v10/js/home.js` drives the preloader, scroll, the cooling thermometer, reveals, the cursor and the theorem dial. The hero text reveal is a CSS animation, so first paint does not wait on JavaScript. The WebGL particle field starts after first paint, when the browser is idle.
- `assets/v10/js/cool.js` is a small hand-written WebGL particle engine (no library, about 17 KB). The pointer heats the field, scrolling cools it from ember to ice, and each chapter has its own formation. `assets/v10/js/landscape.js` is the energy-landscape schematic, drawn on a 2D canvas and loaded when the theorem section is about a screen away.
- `assets/v10/fonts/` holds latin variable-weight woff2 files for Bricolage Grotesque, Inter and JetBrains Mono (SIL OFL; see `OFL.txt`).
- Without WebGL the hero keeps its gradient and every section stays readable. With `prefers-reduced-motion` the page is static: one particle frame is drawn, there is no scroll scrub or continuous rendering, and the dial still works. Without JavaScript the page is the plain document.
- The particle field and the energy landscape are schematics, labelled as illustrations on the page, not data. The theorem claims are limited to what the three arXiv abstracts state; the papers are sole-author preprints and are not peer reviewed.

### Case studies and research pages (`assets/v10/`)

Every subpage (`/work/`, the case studies, `/research/`, the paper pages and `404.html`) shares one stylesheet, `assets/v10/pages.css`, and one small script, `assets/v10/js/pages.js` (nav tuck-away and reveals). `assets/v10/js/field.js` draws the background field behind each page header and mounts itself on any element with `data-field`; each research theme and the 404 page use a different formation. Navigating between pages uses the browser's view transitions where they are supported. The pages work without JavaScript and without WebGL. No analytics, trackers, CDN or external fonts are used.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results. One preserved file, `replay-data/cubic-pair-clustering-ceiling/output.txt`, differs from the pinned original in two link lines, which point to this site and to the `davrens101` repository.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
