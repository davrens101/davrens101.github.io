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
PHOTOS = {
    'portrait': ('01-headshot-casual.jpg', (0, .035, 1, .973), (360, 560, 880)),
    'contact': ('03-headshot-jacket.jpg', (0, .12, 1, .9), (360, 640)),
    'stage': ('04-silicon-valley-stage.jpg', (.43, .2125, .956, .85), (640, 842)),
    'speaking': ('05-silicon-valley-speaking.jpg', (.435, .27, .835, .97), (480, 640)),
    'pitch': ('07-berkeley-pitch.jpg', (.06, .03, 1, .97), (480, 752)),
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
