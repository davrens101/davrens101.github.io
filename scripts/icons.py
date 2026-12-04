"""Draw the favicon set into assets/v10/icons. Needs Pillow; the site build itself does not.

The mark is a two by two rock-salt crystal cell: large ice atoms on one diagonal, small ember
atoms on the other, on the night page color of the home page.
Run `python scripts/icons.py` after changing the drawing, then commit the three outputs.
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'v10' / 'icons'
NIGHT, ICE, EMBER = (5, 5, 5), (143, 232, 255), (255, 112, 51)
BIG = ((10, 10), (22, 22))      # ice atoms, 32 unit grid
SMALL = ((22, 10), (10, 22))    # ember atoms
BOND = (75, 75, 75)  # white at 28 percent over the night color, as in the SVG
BIG_R, SMALL_R = 5.2, 3.6
BONDS = (((10, 10), (22, 10)), ((22, 10), (22, 22)), ((22, 22), (10, 22)), ((10, 22), (10, 10)))
SVG = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
  <rect width="32" height="32" rx="7" fill="#050505"/>
  <g stroke="#ffffff" stroke-opacity=".28" stroke-width="1.4" stroke-linecap="round">
    {''.join(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}"/>' for a, b in BONDS)}
  </g>
  <g fill="#8fe8ff">{''.join(f'<circle cx="{x}" cy="{y}" r="{BIG_R}"/>' for x, y in BIG)}</g>
  <g fill="#ff7033">{''.join(f'<circle cx="{x}" cy="{y}" r="{SMALL_R}"/>' for x, y in SMALL)}</g>
</svg>
'''


def draw(size, rounded):
    """Render at 8x and shrink, so the small sizes stay smooth."""
    scale = size * 8 / 32
    image = Image.new('RGBA', (size * 8, size * 8), (0, 0, 0, 0))
    canvas = ImageDraw.Draw(image)
    if rounded:
        canvas.rounded_rectangle((0, 0, size * 8 - 1, size * 8 - 1), radius=7 * scale, fill=NIGHT)
    else:
        canvas.rectangle((0, 0, size * 8, size * 8), fill=NIGHT)
    for (x1, y1), (x2, y2) in BONDS:
        canvas.line((x1 * scale, y1 * scale, x2 * scale, y2 * scale), fill=BOND, width=round(1.4 * scale))
    for atoms, radius, color in ((BIG, BIG_R, ICE), (SMALL, SMALL_R, EMBER)):
        for x, y in atoms:
            canvas.ellipse(((x - radius) * scale, (y - radius) * scale, (x + radius) * scale, (y + radius) * scale), fill=color)
    return image.resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'favicon.svg').write_text(SVG, encoding='utf-8', newline='\n')
    draw(48, True).save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    draw(180, False).convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)


if __name__ == '__main__':
    main()
