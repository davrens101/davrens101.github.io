# Davis Rens | Portfolio and research archive

A career portfolio and a separate archive of Davis Rens's publicly released research. The manuscript PDFs are unchanged CC BY 4.0 copies from Zenodo and arXiv. Original attribution is retained; the site does not republish private material. The paper pages distinguish the theoretical results, what the code checks, and what remains outside the proof.

## Build

```sh
python3 scripts/build.py
python3 scripts/verify.py _site --external
python3 -m http.server --directory _site 8000
```

The builder uses only Python's standard library. It recreates its own `_site/` directory, checks each manuscript hash, and produces the Highwire metadata, schema.org data for every page, the sitemap (dated from the Git history), `robots.txt`, `llms.txt` (a plain-text guide for AI assistants, introduced by `templates/llms.txt`), the Google and Bing ownership files, a styled `404.html` (noindex, not in the sitemap) and the public PDF checksum file. Open `http://localhost:8000/` to preview; the HTML uses root-relative URLs. `scripts/screenshots.py CHROMIUM _site OUTPUT_DIR` captures the four named pages at two viewport sizes.

The home page is maintained in `templates/home.html`. `scripts/portfolio.py` defines the selected-work index, case titles and routes, the shared page metadata (title, description, canonical link, icons, Open Graph and Twitter tags, JSON-LD) and `footer()`, the contact footer that closes every page, home included. Edit case narratives and their inline SVGs in `templates/work/`.

Social preview, resume and icons are committed assets, so the build stays dependency free:

- `assets/portfolio-card.png` (1200 × 630) is the Open Graph and Twitter card. Its source, `scripts/card.html`, uses the same name, research focus and portrait as the home page. To regenerate, serve the repository root over HTTP and capture the page at 1200 × 630 after the local fonts load.
- `assets/davis-rens-resume.pdf` is the approved public resume, linked from the homepage and the subpage navigation. Replace it with an exact copy of the approved public PDF, not a re-rendered resume.
- `assets/v11/icons/` holds `favicon.svg`, `favicon.ico` and `apple-touch-icon.png` (a unit cell of rock salt). `python3 scripts/icons.py` regenerates them; it needs Pillow and is not part of the build.
- `assets/photos/` holds responsive crops generated from Davis's originals by `python3 scripts/photos.py <originals dir>` (requires Pillow; not part of the build), plus two restored archival photographs. `assets/photos/MANIFEST.md` records where each photo came from and where it is used.

### Layout and styles (`assets/v11/`)

The home page pairs a short introduction and research highlights with experience, selected work, talks, personal interests and skills. Captioned photographs appear alongside the experience or event they show. The case and paper pages use the same narrow text column and plain text links. Technical figures, attribution and responsive data tables remain with the work they support.

- `assets/v11/site.css` handles the shared layout, type, navigation and home page. `assets/v11/pages.css` styles cases, archive lists, papers, figures and tables. The site is static and does not use JavaScript, analytics, trackers or external fonts.
- `assets/v11/fonts/` contains the local EB Garamond and Inter typefaces (SIL OFL; see `OFL.txt`).
- `scripts/build.py` writes one square per pinned task into the scientific AI evals case study (`EVAL_TASKS` and `EVAL_PASSING`).
- The theorem claims are limited to what the three arXiv abstracts state; the papers are sole-author preprints and are not peer reviewed.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results. One preserved file, `replay-data/cubic-pair-clustering-ceiling/output.txt`, differs from the pinned original in two link lines, which point to this site and to the `davrens101` repository.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
