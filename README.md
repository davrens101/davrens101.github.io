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

- `assets/portfolio-card.png` (1200 × 630) is the Open Graph and Twitter card: the name, one line, the four headline results from the home page and the portrait photo. Its source is `scripts/card.html`. To regenerate, serve the repository root over HTTP and capture that page at a 1200 × 630 viewport into the PNG.
- `assets/v11/icons/` holds `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` (a unit cell of rock salt). `python3 scripts/icons.py` regenerates them; it needs Pillow and is not part of the build.
- `assets/photos/` holds the photos of Davis, cropped and resized from his own originals by `python3 scripts/photos.py <originals dir>` (AVIF and JPEG at two or three widths each; needs Pillow, not part of the build). `assets/photos/MANIFEST.md` lists the source of each crop.

### Home page (`assets/v11/`)

The home page reads top to bottom as a list of results, each with a photo or a figure and a link to the evidence: a hero with a photo, one sentence and four headline results, then the company, the theorems, the evals, open source, talks and media, Berkeley, Rigetti, and contact. It is light paper and black ink. Temperature is a light motif only: a small thermometer in the header reads from 300 K at the top to 10 mK at the bottom, and each section carries its temperature in its label. Everything is plain HTML and CSS, so the content is complete without JavaScript, and nothing is hidden waiting for a scroll animation.

- `assets/v11/home.css` styles the page. `assets/v11/js/home.js` adds four small things: the header thermometer, the thermal-camera lens on the hero photo (pointer devices only), the 127-square eval grid that fills in once and can be replayed, and the theorem dial. The build writes the eval grid squares into the page (`EVAL_TASKS` and `EVAL_PASSING` in `scripts/build.py`).
- `assets/v11/js/landscape.js` is the energy-landscape schematic behind the dial, drawn on a 2D canvas and loaded when the theorem section is about a screen away. It is labelled as an illustration, not data.
- `assets/v11/fonts/` holds latin variable-weight woff2 files for Bricolage Grotesque, Inter and JetBrains Mono (SIL OFL; see `OFL.txt`).
- With `prefers-reduced-motion` the page is static: the eval grid shows its final state, the dial draws one frame per change, and smooth scrolling is off. No text sits over moving imagery.
- The theorem claims are limited to what the three arXiv abstracts state; the papers are sole-author preprints and are not peer reviewed.

### Case studies and research pages (`assets/v11/`)

Every subpage (`/work/`, the case studies, `/research/`, the paper pages and `404.html`) shares one stylesheet, `assets/v11/pages.css`, and one small script, `assets/v11/js/pages.js` (the header tucks away while scrolling down, and work cards follow the pointer with a soft highlight). The pages work without JavaScript. No analytics, trackers, CDN or external fonts are used.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results. One preserved file, `replay-data/cubic-pair-clustering-ceiling/output.txt`, differs from the pinned original in two link lines, which point to this site and to the `davrens101` repository.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
