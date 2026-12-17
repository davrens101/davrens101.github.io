# Photo provenance

The responsive AVIF and JPEG crops come from Davis Rens's files and were made by `python3 scripts/photos.py <originals dir>`. Two JPEGs were restored byte-for-byte from the site's original photo inventory at `c000bea`. The smaller `summit-exhibit-480/683` and `berkeley-lc-ms-480/810` derivatives were resized from those two JPEGs with Pillow, and the originals stay in place. No open license is claimed for any photo.

| Files | Original | What the photo shows | Used on | Rights basis |
| --- | --- | --- | --- | --- |
| `portrait-480/816` | Selfie from Davis's files, September 2026 | Davis smiling in a dark blazer (2:3 crop) | Social card (`assets/portfolio-card.png`) | Davis's own photo of himself. |
| `face-240/480` | Same original as `portrait` | The same photo as a square head crop | Social card source (`scripts/card.html`) | Davis's own photo of himself. |
| `headshot-320/640` | Same original as `portrait` | Head-and-shoulders crop (4:5) | Home portrait | Davis's own photo of himself. |
| `banner-640/960` | Plug and Play Silicon Valley Summit, November 2026 | Davis on stage with a microphone (16:10 crop) | Home, SuperMatics section | Event photo from Davis's files; photographer not recorded. |
| `stage-640/842` | Plug and Play Silicon Valley Summit, November 2026 | Davis presenting on stage; audience in silhouette | SuperMatics case study | Event photo from Davis's files; photographer not recorded. |
| `talk-640/960` | Plug and Play Silicon Valley Summit, November 2026 | Davis speaking in front of the "The grid has to catch up" screen (16:9 crop) | Home hero | Event photo from Davis's files; photographer not recorded. |
| `pitch-480/752` | Berkeley Gateway Accelerator Quantum Pitch Night | Davis pitching; audience from behind | Home, talks section | Event photo from Davis's files; photographer not recorded. |
| `neocity-440/875` | Plug and Play NeoCity, Kissimmee, Florida | Davis speaking on stage; audience from behind | Home, talks section | Event photo from Davis's files; photographer not recorded. |
| `summit-exhibit.jpg`, `summit-exhibit-480/683` | [Davis's public repost](https://www.linkedin.com/feed/update/urn:li:activity:7528237733060902912/), [original carousel](https://www.linkedin.com/feed/update/urn:li:ugcPost:7528236739287617536/), photo 3 | SuperMatics exhibit table at the Silicon Valley Summit | Home, SuperMatics section; selected-work thumbnail | SuperMatics published the photo and Davis publicly reposted it. |
| `berkeley-lc-ms.jpg`, `berkeley-lc-ms-480/810` | SuperMatics' published Berkeley lab photo inventory (original source recorded at `c000bea`) | A liquid chromatography mass spectrometer and bench equipment at UC Berkeley | Home, Berkeley section | Supplied lab-space photograph previously published by SuperMatics. |

Only one selfie is used across the site; every head-and-shoulders image is a crop of that one original, cropped to exclude the room behind.

## Home page figures

`assets/figures/home/<slug>.avif` and `.webp` are smaller renderings of the checksum-pinned PNGs in `assets/figures/`, made with Pillow (960 px wide for the Eliashberg bound figure, 720 px for the rest). The pinned PNGs are untouched and are the fallback `<img>` source. Each figure keeps its caveat caption and the CC BY 4.0 credit from `figures.json`.
