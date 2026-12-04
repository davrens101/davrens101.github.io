"""Small, deterministic SVG renderers. Replay values are exact labels, not samples of a fitted curve."""
from fractions import Fraction
from html import escape


def svg(body, alt, height, width=720):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
            f'role="img" aria-label="{escape(alt, quote=True)}"><title>{escape(alt)}</title>{body}</svg>')


def label(value, x, y, size=20, weight=500, anchor='start'):
    return (f'<text x="{x}" y="{y}" fill="#0b0e17" font-family="system-ui,sans-serif" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}">{escape(value)}</text>')


def replay_values(data, selections):
    """Find the selected exact values in the source transcript before charting."""
    rows = []
    for label_text, token, *_ in selections:
        pos = data.find(token)
        if pos == -1:
            raise ValueError(f'replay value not found: {label_text}: {token}')
        exact = data[pos:pos+len(token)]
        center = exact.lstrip('[').split()[0]
        rows.append((label_text, exact, float(Fraction(center))))
    return rows


def chart(values):
    """Chart committed replay output, with sign-aware proportional bars and unmodified labels."""
    if not values:
        raise ValueError('chart needs replay values')
    numbers = [row[2] for row in values]
    lo, hi = min(0, min(numbers)), max(0, max(numbers))
    span = hi - lo or 1
    left, extent = 24, 672
    zero = left - lo * extent / span
    body = []
    for i, (name, exact, number) in enumerate(values):
        y = 39 + 67*i
        end = left + (number - lo) * extent / span
        body.extend((label(name, left, y, 20, 610), label(exact, 696, y, 20, 610, 'end'),
                     f'<rect x="{left}" y="{y+12}" width="{extent}" height="13" rx="6" fill="#e2ded2"/>',
                     f'<rect x="{min(zero,end):.3f}" y="{y+12}" width="{abs(end-zero):.3f}" height="13" rx="6" fill="#2c47ff"/>'))
    return svg(''.join(body), '; '.join(f'{name}: {value}' for name, value, _ in values), 32 + 67*len(values))
