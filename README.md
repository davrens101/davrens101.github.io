# Davis Rens | Portfolio and research archive

A career portfolio and a separate archive of Davis Rens's publicly released research. The manuscript PDFs are unchanged CC BY 4.0 copies from Zenodo and arXiv. Original attribution is retained; the site does not republish private material. The paper pages distinguish the theoretical results, what the code checks, and what remains outside the proof.

## Build

```sh
python3 scripts/build.py
python3 scripts/verify.py _site --external
python3 -m http.server --directory _site 8000
```

The builder uses only Python's standard library. It recreates its own `_site/` directory, checks each manuscript hash, and produces the Highwire metadata, the sitemap, `robots.txt`, a styled `404.html` (noindex, not in the sitemap) and the public PDF checksum file. Open `http://localhost:8000/` to preview; the HTML uses root-relative URLs. `scripts/screenshots.py CHROMIUM _site OUTPUT_DIR` captures the four named pages at two viewport sizes.

The home page is maintained in `templates/home.html`. `scripts/portfolio.py` defines the selected-work index, case titles and routes, the shared page metadata (title, description, canonical link, icons, Open Graph and Twitter tags, JSON-LD) and `footer()`, the contact footer that closes every page, home included. Edit case narratives and their inline SVGs in `templates/work/`.

Social preview and icons are generated assets, committed so the build stays dependency free:

- `assets/portfolio-card.png` (1200 × 630) is the Open Graph and Twitter card: the name, one line, four of the proof numbers from the home page and a black-and-white photo. Its source is `scripts/card.html`. To regenerate, serve the repository root over HTTP and capture that page at a 1200 × 630 viewport into the PNG.
- `assets/davis-rens-resume.pdf` is the public one-page resume linked from the header, the hero and the footer. Its source is `scripts/resume.html`, a public cut of the master resume: no phone number, and only lines cleared for public release. Edit it directly; keep it to one page with no comments. To regenerate, serve the repository root over HTTP and print that page from headless Chrome to a US Letter PDF with backgrounds and no header or footer.
- `assets/v11/icons/` holds `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` (a unit cell of rock salt). `python3 scripts/icons.py` regenerates them; it needs Pillow and is not part of the build.
- `assets/photos/` holds the photos of Davis, cropped and resized from his own originals by `python3 scripts/photos.py <originals dir>` (AVIF and JPEG at two or three widths each; needs Pillow, not part of the build). `assets/photos/MANIFEST.md` lists the source of each crop.

### Home page (`assets/v11/`)

The home page is built to be read in a minute: a hero with the name, one line, a sentence of range, links (resume PDF, GitHub, LinkedIn, papers) and five proof numbers that link to their evidence; a range section with four sides (lab and hardware, models and training, evals and RL, founder) and three working habits; selected work as rows that lead with the outcome and label what kind of number it is (computed, held-out, simulator, merged, hardware, preprint); a reward toy; the three preprints; an experience timeline; talks and writing; and the contact footer. It is black ink on near-white paper, set in EB Garamond for headings and Inter for text, like the resume.

- `assets/v11/home.css` styles the page. Everything is static and visible without JavaScript; there are no scroll animations.
- `assets/v11/js/reward.js` runs the toy in the Play section: two scripted agents, scored by a task-only reward or by a grader that reads hidden state. The numbers are illustrative and the page says so. The script is deferred, has no dependencies and skips its step animation under `prefers-reduced-motion`. Without it, the toy reads as a static example.
- The build writes the 127 eval grid squares into the RL environments case study (`EVAL_TASKS` and `EVAL_PASSING` in `scripts/build.py`).
- `assets/v11/fonts/` holds latin variable-weight woff2 files for EB Garamond (upright and italic) and Inter (SIL OFL; see `OFL.txt`). The italic is used only by the resume source. Every page uses just these two families.
- The theorem claims are limited to what the three arXiv abstracts state; the papers are sole-author preprints and are not peer reviewed.

### Case studies and research pages (`assets/v11/`)

Every subpage (`/work/`, the case studies, `/research/`, the paper pages and `404.html`) shares one stylesheet, `assets/v11/pages.css`, and one small script, `assets/v11/js/pages.js` (the header tucks away while scrolling down, and work cards follow the pointer with a soft highlight). The pages work without JavaScript. No analytics, trackers, CDN or external fonts are used.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results. One preserved file, `replay-data/cubic-pair-clustering-ceiling/output.txt`, differs from the pinned original in two link lines, which point to this site and to the `davrens101` repository.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
