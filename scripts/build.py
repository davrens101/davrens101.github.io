"""Build the personal portfolio and research archive using only the standard library."""
from datetime import date
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
import sys
from xml.sax.saxutils import escape as xml

from figures import chart, replay_values
from portfolio import (CASES, HOME_DESCRIPTION, HOME_TITLE, ICONS, case_page, case_path, footer, metadata,
                       page_hero, site_page, work_index)

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else ROOT / '_site'
ORIGIN = 'https://davrens101.github.io'
CC = 'https://creativecommons.org/licenses/by/4.0/'
SUPERSCRIPT_DIGITS = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
EXPONENT = re.compile(r'\^(?:\(([^()]*(?:\([^()]*\)[^()]*)*)\)|(\|[^|]+\||[A-Za-z]+|[0-9]+))')
THEMES = {
    'effective': ('Pairing equations', 'Separate the temperature where a model first becomes unstable from the energy question of which state actually wins.'),
    'lattice': ('Lattice models', 'Find when pairs stay correlated far apart in a lattice model, and when those correlations must fade.'),
    'barriers': ('Where methods stop', 'Use exact examples to show what a proposed proof can and cannot establish.'),
    'certificates': ('Vortices & stability', 'Use rigorous computational bounds to tell when a mathematical stability claim is justified.'),
}

# The home page draws one square per pinned eval task; filled squares pass in fresh-image replay.
EVAL_TASKS, EVAL_PASSING = 127, 101


def e(value):
    return escape(str(value), quote=True)


def display_title(title):
    """Use Unicode powers so the title also reads correctly in the browser tab."""
    return re.sub(r'\^([0-9]+)', lambda match: match[1].translate(SUPERSCRIPT_DIGITS), title)


def display_prose(text):
    """Keep prose ranges readable without changing minus signs or source records."""
    return re.sub(r'(?<=[0-9)])–(?=[0-9(])', ' to ', text).replace('–', '-').replace('—', '; ')


def result_text(value):
    """Typeset bare powers and parenthesized powers with one level of grouping."""
    return EXPONENT.sub(lambda match: f'<sup>{match[1] or match[2]}</sup>', e(display_prose(value)))


def a(text, href):
    return f'<a href="{e(href)}">{e(text)}</a>'


def write(name, text):
    if '\u2014' in text:
        raise ValueError(f'em dash in {name}')
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8', newline='\n') as stream:
        stream.write(text)


def load_json(path):
    return json.loads(path.read_bytes())


def page(path, title, summary, content, *, citations=None):
    tags = ''.join(f'\n  <meta name="citation_{e(key)}" content="{e(value)}">'
                   for key, value in (citations or {}).items())
    license_note = f'All manuscripts retain their original attribution and {a("CC BY 4.0 license", CC)}. Software retains its original license.'
    return site_page(path, metadata(ORIGIN, path, title, summary) + tags, content,
                     page_class='research-page', footer_note=license_note)


def link(paper):
    return f'/research/{paper["slug"]}/'


def pdf(paper):
    return f'/assets/papers/{paper["slug"]}.pdf'


def table(headers, rows):
    header = ''.join(f'<th role="columnheader" scope="col">{e(h)}</th>' for h in headers)
    value_label, scope_label = (f'<span class="table-label" aria-hidden="true">{e(h)}</span>' for h in headers[1:])
    body = ''.join(f'<tr role="row"><th role="rowheader" scope="row">{first}</th>'
                   f'<td role="cell" class="value">{value_label}{result_text(value)}</td>'
                   f'<td role="cell">{scope_label}{result_text(scope)}</td></tr>'
                   for first, value, scope in rows)
    return (f'<div class="table-shell"><table role="table"><thead role="rowgroup"><tr role="row">{header}</tr></thead>'
            f'<tbody role="rowgroup">{body}</tbody></table></div>')


def figure_href(paper, figure):
    return f'/assets/figures/{paper["slug"]}.{figure["extension"]}'


def figure_content(paper, figure):
    if 'nodes' in figure:
        steps = ''.join(f'<li>{e(node)}</li>' for node in figure['nodes'])
        return f'<ol class="paper-guide">{steps}</ol><p class="figure-caption">{figure["caption"]}</p>'
    href = figure_href(paper, figure)
    return f'''<figure><div class="paper-art"><img src="{e(href)}" alt="{e(figure['alt'])}" decoding="async"></div>
    <figcaption class="figure-caption">{figure['caption']} {a('Open figure at full size', href)}.</figcaption></figure>'''


def get_figure(paper, original):
    if original:
        label, number, description = original['label'], original['page'], original['description']
        filename = ROOT / 'assets' / 'figures' / f'{paper["slug"]}.png'
        if sha256(filename.read_bytes()).hexdigest() != original['sha256']:
            raise ValueError(f'{filename}: figure checksum mismatch')
        source = a('original PDF', pdf(paper) + f'#page={number}')
        credit = f'Davis Rens, {source}, {a("CC BY 4.0", CC)}. Cropped and rasterized.'
        return dict(extension='png', alt=description, caption=f'{e(label)}. {e(description)} {credit}')
    v = paper['visual']
    if v['kind'] == 'chart':
        source = a('replay output', paper['repo'] + '/blob/' + paper['commit'] + '/' + v['source'])
        data = (ROOT / 'replay-data' / paper['slug'] / 'output.txt').read_text(encoding='utf-8')
        values = replay_values(data, v['values'])
        graphic = chart(values)
        alt = '; '.join(f'{name}: {value}' for name, value, _ in values)
        caption = f'{e(v["caption"])} Source: {source}.'
        write(f'assets/figures/{paper["slug"]}.svg', graphic)
        return dict(extension='svg', alt=alt, caption=caption)
    if v['kind'] == 'diagram':
        return dict(nodes=v['nodes'], caption=f'Illustration: {e(v["caption"])}')
    raise ValueError(f'{paper["slug"]}: unrecognized figure type')


def paper_page(paper, figure):
    title, date_iso = paper['title'], paper['date']
    date.fromisoformat(date_iso)
    pdf_url = pdf(paper)
    citations = dict(title=title, author='Rens, Davis', publication_date=date_iso.replace('-', '/'),
                     doi=paper['doi'], pdf_url=ORIGIN + pdf_url)
    source_links = [a('Read the full PDF', pdf_url), a('DOI', 'https://doi.org/' + paper['doi'])]
    if 'repo' in paper:
        source_links.append(a('Code and source guide', paper['repo']))
    if 'source_archive' in paper:
        source_links.append(a('Source archive with Lean and numerics', paper['source_archive']))
    source_links.extend(a(f'Archived replay DOI {doi}', 'https://doi.org/' + doi) for doi in paper['supplements'])
    status = 'Technical report' if paper['type'] == 'report' else 'Preprint'
    checked = '<dl class="evidence"><div><dt>Replay</dt><dd>' + e(paper['replay']) + '</dd></div><div><dt>Review</dt><dd>' + e(paper['review']) + '</dd></div></dl>'
    rows = [(result_text(name), value, scope) for name, value, scope in paper['results']]
    attribution = 'Davis Rens, SuperMatics Inc.' if 'id' in paper else 'Davis Rens'
    archive = 'Zenodo PDF' if 'id' in paper else 'arXiv PDF'
    original_pdf = paper['original_pdf']
    if 'id' in paper:
        original_pdf = original_pdf.replace('https://zenodo.org/api/records/', 'https://zenodo.org/records/', 1).removesuffix('/content')
    origin = f'Original publication: {attribution}. {a("CC BY 4.0", CC)}. This is an unchanged copy of the {a(archive, original_pdf)}. The {a("PDF checksum manifest", "/assets/papers/sha256.txt")} records its SHA-256.'
    theme = paper['theme']
    sections = (
        ('In plain language', f'<p>{e(paper["summary"])}</p><p class="scope"><span class="page-kicker">Scope</span>{e(display_prose(paper["scope"]))}</p>'),
        ('Visual guide', figure_content(paper, figure)),
        ('Key results', table(('Result', 'Value or statement', 'Conditions and source location'), rows)
         + f'<p class="note">For the definitions and proof, {a("read the complete paper", pdf_url)}.</p>'),
        ('How it was checked', checked),
        ('Source and license', f'<p>{origin}</p>'),
    )
    content = '\n'.join(f'''      <section class="editorial-section">
        <span class="section-number" aria-hidden="true">{number:02d}</span>
        <h2>{heading}</h2>
        <div class="section-copy">{text}</div>
      </section>''' for number, (heading, text) in enumerate(sections, 1))
    body = f'''    <article>
      <header class="page-hero paper-head">
        <div class="page-wrap page-hero-inner">
          <p class="page-kicker"><a href="/research/">Research</a> / {a(THEMES[theme][0], '/research/#' + theme)}</p>
          <h1>{e(display_title(title))}</h1>
          <p class="paper-meta">Davis Rens · {status} · <time datetime="{date_iso}">{date_iso}</time></p>
          <nav class="page-link-list" aria-label="Paper sources">{' '.join(source_links)}</nav>
        </div>
      </header>
      <div class="page-wrap paper-body">
{content}
      </div>
    </article>'''
    return page(link(paper), f'{display_title(title)} | Davis Rens', paper['summary'], body, citations=citations)


def paper_rows(papers, start):
    rows = '\n'.join(f'''          <li><a class="index-row paper-row" href="{link(paper)}">
            <span class="row-number" aria-hidden="true">{number:02d}</span>
            <div class="row-copy">
              <p class="row-meta"><time datetime="{paper['date']}">{paper['date']}</time></p>
              <h3>{e(display_title(paper['title']))}</h3>
              <p class="row-summary">{e(paper['summary'])}</p>
            </div>
            <span class="row-arrow" aria-hidden="true">↗</span>
          </a></li>''' for number, paper in enumerate(papers, start))
    return f'''        <ol class="index-list" start="{start}">
{rows}
        </ol>'''


def research(papers):
    hero = page_hero('Public archive / Index', 'Research papers.',
                     'Results, assumptions and ways to check the work, organized by what the papers ask.',
                     str(len(papers)), 'Public research entries', index=True)
    jumps = ''.join(a(f'{number:02d} / {title}', '#' + key)
                    for number, (key, (title, _)) in enumerate(THEMES.items(), 1))
    start, groups = 1, []
    for number, (key, (title, takeaway)) in enumerate(THEMES.items(), 1):
        entries = [p for p in papers if p['theme'] == key]
        groups.append(f'''      <section class="theme-group" id="{key}">
        <header class="theme-heading">
          <p class="page-kicker">Theme {number:02d} / {len(entries)} entries</p>
          <h2>{e(title)}</h2>
          <p>{e(takeaway)}</p>
        </header>
{paper_rows(entries, start)}
      </section>''')
        start += len(entries)
    groups_html = '\n'.join(groups)
    body = f'''{hero}
    <div class="page-wrap research-content">
      <nav class="page-link-list theme-links" aria-label="Research themes">{jumps}</nav>
{groups_html}
      <section class="supplementary">
        <h2>Supplementary material</h2>
        <p>{a('Certified gamma-model constants: archived replay', 'https://doi.org/10.5281/zenodo.24366341')}</p>
      </section>
    </div>'''
    return page('/research/', 'Research papers | Davis Rens',
                'Browse Davis Rens’s public research on pairing, lattice correlations and certified stability.', body)


def not_found():
    hero = page_hero('Page not found', 'Nothing here.',
                     'That address does not exist or has moved. These links lead back to the work.',
                     '404', 'No such page', index=True)
    links = '\n        '.join(
        f'<a class="case-pager-link" href="{href}"><span>{label} <span aria-hidden="true">↗</span></span></a>'
        for href, label in (('/', 'Home'), ('/work/', 'Selected work'), ('/research/', 'Research archive')))
    body = f'''{hero}
    <div class="page-wrap">
      <nav class="case-pager" aria-label="Where to go next">
        {links}
      </nav>
    </div>'''
    head = f'<title>Page not found | Davis Rens</title>\n  <meta name="robots" content="noindex">\n  {ICONS}'
    return site_page('/404.html', head, body, page_class='error-page')


def build():
    catalog = load_json(ROOT / 'catalog.json') + load_json(ROOT / 'arxiv.json')
    originals = load_json(ROOT / 'figures.json')
    papers = []
    files = []
    if OUT.exists():
        if not (OUT / '.site-build').is_file():
            raise ValueError(f'refusing to replace unmanaged directory {OUT}')
        shutil.rmtree(OUT)
    write('.site-build', 'Generated by scripts/build.py\n')
    shutil.copytree(ROOT / 'assets', OUT / 'assets')
    for icon in ('favicon.svg', 'favicon.ico', 'apple-touch-icon.png'):
        shutil.copy2(ROOT / 'assets' / 'v11' / 'icons' / icon, OUT / icon)
    for item in catalog:
        slug = item['slug']
        editorial = load_json(ROOT / 'entries' / (slug + '.json'))
        if editorial.keys() & item.keys():
            raise ValueError(f'{slug}: editorial entry cannot replace catalog facts')
        if sha256((ROOT / pdf(item).lstrip('/')).read_bytes()).hexdigest() != item['sha256']:
            raise ValueError(f'{slug}: PDF checksum mismatch')
        files.append(f'{item["sha256"]}  {slug}.pdf\n')
        papers.append({**item, **editorial})
    papers.sort(key=lambda p: (p['date'], p['slug']), reverse=True)
    figures = {p['slug']: get_figure(p, originals.get(p['slug'])) for p in papers}
    for paper in papers:
        write(link(paper).strip('/') + '/index.html', paper_page(paper, figures[paper['slug']]))
    write('assets/papers/sha256.txt', ''.join(files))
    template = (ROOT / 'templates' / 'home.html').read_text(encoding='utf-8')
    grid = '<i class="pass"></i>' * EVAL_PASSING + '<i></i>' * (EVAL_TASKS - EVAL_PASSING)
    write('index.html', template.replace('<!-- portfolio-meta -->',
          metadata(ORIGIN, '/', HOME_TITLE, HOME_DESCRIPTION, person=True), 1).replace('<!-- eval-grid -->', grid, 1)
          .replace('<!-- site-footer -->', footer(), 1))
    write('work/index.html', work_index(ORIGIN))
    for number, case in enumerate(CASES, 1):
        sections = (ROOT / 'templates' / 'work' / (case[0] + '.html')).read_text(encoding='utf-8').replace('<!-- eval-grid -->', grid)
        write(case_path(case[0]).lstrip('/') + 'index.html', case_page(ORIGIN, number, case, sections))
    write('research/index.html', research(papers))
    write('404.html', not_found())
    urls = ['/', '/work/', *(case_path(case[0]) for case in CASES), '/research/', *(link(p) for p in papers)]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{xml(ORIGIN + url)}</loc></url>\n' for url in urls) + '</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n')
    write('.nojekyll', '')
    print(f'{len(urls)} HTML pages, {len(files)} pinned PDFs: {OUT}')


if __name__ == '__main__':
    build()
