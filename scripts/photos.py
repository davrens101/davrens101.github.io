"""Crop and resize the home-page photos into assets/photos. Needs Pillow; the site build itself does not.

Usage: python scripts/photos.py <folder with the source JPEGs>
Each photo is written as AVIF and JPEG at every listed width, named <name>-<width>.<ext>.
Commit the outputs and update assets/photos/MANIFEST.md when the set changes.
"""
from pathlib import Path
import sys

from PIL import Image, ImageOps

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'photos'

# name: (source file, crop box as fractions (left, top, right, bottom), output widths)
# Names must not be prefixes of each other: each run deletes <name>-* before writing.
PHOTOS = {
    'hero': ('05-silicon-valley-speaking.jpg', (.059375, .208333, .771875, .920833), (640, 1140)),
    'banner': ('05-silicon-valley-speaking.jpg', (.059375, .25, .771875, .8375), (640, 960)),
    'talk': ('06-silicon-valley-presentation.jpg', (0, 0, 1, 1), (640, 960)),
    'pitch': ('07-berkeley-pitch.jpg', (.06, .03, 1, .97), (480, 752)),
    'stage': ('04-silicon-valley-stage.jpg', (.43, .2125, .956, .85), (640, 842)),
    'contact': ('01-headshot-casual.jpg', (0, .14, 1, .89), (360, 640)),
    'card': ('02-headshot-window.jpg', (0, .035, 1, .973), (560,)),
}


def main(source):
    for name, (file, box, widths) in PHOTOS.items():
        image = ImageOps.exif_transpose(Image.open(source / file)).convert('RGB')
        w, h = image.size
        image = image.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))
        for old in OUT.glob(f'{name}-*'):
            old.unlink()
        for width in widths:
            width = min(width, image.width)
            size = (width, round(image.height * width / image.width))
            resized = image.resize(size, Image.LANCZOS)
            resized.save(OUT / f'{name}-{width}.avif', quality=58, speed=4)
            resized.save(OUT / f'{name}-{width}.jpg', quality=80, optimize=True, progressive=True)
            print(name, size)


if __name__ == '__main__':
    main(Path(sys.argv[1]))
