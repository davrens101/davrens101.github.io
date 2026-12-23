"""Build the personal portfolio and research archive using only the standard library."""
from collections import Counter
from datetime import date
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from xml.sax.saxutils import escape as xml

from figures import chart, replay_values
from portfolio import (CASE_OUTCOMES, CASES, HOME_DESCRIPTION, HOME_TITLE, ICONS, PROFILES, RESUME, author, breadcrumbs,
                       case_page, case_path, collection, footer, home_data, metadata, page_hero, site_page, work_index)

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else ROOT / '_site'
ORIGIN = 'https://davrens101.github.io'
CC = 'https://creativecommons.org/licenses/by/4.0/'
SUPERSCRIPT_DIGITS = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
EXPONENT = re.compile(r'\^(?:\(([^()]*(?:\([^()]*\)[^()]*)*)\)|(\|[^|]+\||[A-Za-z]+|[0-9]+))')
THEMES = {
    'effective': ('Pairing equations', 'At what temperature does the model first become unstable? Which state minimizes the energy?'),
    'lattice': ('Lattice models', 'When can pairs on a lattice stay correlated over long distances? When must those correlations decay?'),
    'barriers': ('Where methods stop', 'Exact examples help show what a proposed proof can establish and where it falls short.'),
    'certificates': ('Vortices & stability', 'Rigorous computational bounds for checking whether a stability claim holds.'),
}

# Ownership files for Google Search Console and IndexNow (Bing). Removing one ends that verification.
SITE_KEYS = {
    'google34472b22d4f4d9b9.html': 'google-site-verification: google34472b22d4f4d9b9.html',
    'b7e4c1f09a3d4e6285d1c07f3a9be624.txt': 'b7e4c1f09a3d4e6285d1c07f3a9be624',
}

# The eval case draws one square per pinned task; filled squares pass in fresh-image replay.
EVAL_TASKS, EVAL_PASSING = 127, 101


def e(value):
    return escape(str(value), quote=True)


def display_title(title):
    """Use Unicode powers so the title also reads correctly in the browser tab."""
    return re.sub(r'\^([0-9]+)', lambda match: match[1].translate(SUPERSCRIPT_DIGITS), title)


def display_prose(text):
    """Keep prose ranges readable without changing minus signs or source records."""
    return re.sub(r'(?<=[0-9)])–(?=[0-9(])', ' to ', text).replace('–', '-').replace('—', '; ')


def brief(summary, limit=300):
    """Shorten to whole sentences, never stopping between an opening question and its answer."""
    text, *rest = re.split(r'(?<=[.?!])\s+(?=[A-Z])', display_prose(summary))
    for sentence in rest:
        if len(text) + 1 + len(sentence) > limit and not text.endswith('?'):
            break
        text += ' ' + sentence
    return text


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


def page(path, title, summary, content, *, data, citations=None):
    tags = ''.join(f'\n  <meta name="citation_{e(key)}" content="{e(value)}">'
                   for key, value in (citations or {}).items())
    license_note = f'All manuscripts retain their original attribution and {a("CC BY 4.0 license", CC)}. Software retains its original license.'
    return site_page(path, metadata(ORIGIN, path, title, summary, data=data) + tags, content,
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


def title_words(paper):
    return set(re.findall(r'[a-z]{4,}', paper['title'].lower()))


def related_papers(papers, count=3):
    """The papers whose titles share the most distinctive words, preferring the same theme."""
    words = {p['slug']: title_words(p) for p in papers}
    frequency = Counter(word for group in words.values() for word in group)

    def score(paper, other):
        shared = sum(1 / frequency[word] for word in sorted(words[paper['slug']] & words[other['slug']]))
        return shared + (paper['theme'] == other['theme']) / 4

    return {p['slug']: sorted((other for other in papers if other is not p),
                              key=lambda other: score(p, other), reverse=True)[:count] for p in papers}


def paper_data(paper, figure, status):
    """schema.org record for one paper."""
    doi = 'https://doi.org/' + paper['doi']
    path = link(paper)
    article = {
        '@type': 'Report' if paper['type'] == 'report' else 'ScholarlyArticle', '@id': ORIGIN + path + '#paper',
        'headline': display_title(paper['title']), 'abstract': paper['summary'], 'url': ORIGIN + path,
        'datePublished': paper['date'], 'author': author(ORIGIN), 'inLanguage': 'en',
        'creativeWorkStatus': status, 'license': CC, 'isAccessibleForFree': True, 'sameAs': doi,
        'identifier': {'@type': 'PropertyValue', 'propertyID': 'DOI', 'value': paper['doi'], 'url': doi},
        'encoding': {'@type': 'MediaObject', 'encodingFormat': 'application/pdf', 'contentUrl': ORIGIN + pdf(paper)},
    }
    if 'extension' in figure:
        article['image'] = ORIGIN + figure_href(paper, figure)
    if 'repo' in paper:
        article['hasPart'] = {'@type': 'SoftwareSourceCode', 'name': 'Code and source guide', 'codeRepository': paper['repo']}
    return article, breadcrumbs(ORIGIN, ('Research papers', '/research/'), (display_title(paper['title']), path))


def paper_page(paper, figure, related):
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
    origin = f'Original publication: {attribution.rstrip(".")}. {a("CC BY 4.0", CC)}. This is an unchanged copy of the {a(archive, original_pdf)}. The {a("PDF checksum manifest", "/assets/papers/sha256.txt")} records its SHA-256.'
    theme = paper['theme']
    doi_url = 'https://doi.org/' + paper['doi']
    host = 'Zenodo' if 'id' in paper else 'arXiv'
    cite = f'<p>Rens, D. ({date_iso[:4]}). <cite>{e(display_title(title))}</cite>. {host}. {a("doi:" + paper["doi"], doi_url)}</p>'
    related_links = ''.join(f'<li>{a(display_title(other["title"]), link(other))}</li>' for other in related)
    sections = (
        ('In plain language', f'<p>{e(paper["summary"])}</p><p class="scope"><span class="page-kicker">Scope</span>{e(display_prose(paper["scope"]))}</p>'),
        ('Visual guide', figure_content(paper, figure)),
        ('Key results', table(('Result', 'Value or statement', 'Conditions and source location'), rows)
         + f'<p class="note">For the definitions and proof, {a("read the complete paper", pdf_url)}.</p>'),
        ('How it was checked', checked),
        ('How to cite', cite),
        ('Source and license', f'<p>{origin}</p>'),
        ('Related papers', f'<ul>{related_links}</ul>'),
    )
    content = '\n'.join(f'''      <section class="editorial-section">
        <h2>{heading}</h2>
        <div class="section-copy">{text}</div>
      </section>''' for heading, text in sections)
    body = f'''    <article>
      <header class="page-hero paper-head">
        <div class="page-wrap page-hero-inner">
          <p class="page-kicker"><a href="/research/">Research</a> / {a(THEMES[theme][0], '/research/#' + theme)}</p>
          <h1>{e(display_title(title))}</h1>
          <p class="paper-meta">Davis Rens · {status} · <time datetime="{date_iso}">{date_iso}</time></p>
          <nav class="text-links page-link-list" aria-label="Paper sources">{' '.join(source_links)}</nav>
        </div>
      </header>
      <div class="page-wrap paper-body">
{content}
      </div>
    </article>'''
    return page(link(paper), f'{display_title(title)} | Davis Rens', brief(paper['summary']), body,
                data=paper_data(paper, figure, status), citations=citations)


def paper_rows(papers):
    rows = '\n'.join(f'''          <li>
            <h3>{a(display_title(paper['title']), link(paper))}</h3>
            <p class="row-meta"><time datetime="{paper['date']}">{paper['date']}</time></p>
            <p>{e(paper['summary'])}</p>
          </li>''' for paper in papers)
    return f'''        <ul class="index-list">
{rows}
        </ul>'''


def research(papers):
    hero = page_hero('Research papers', 'I’ve grouped the papers by question. Each paper page explains what I found, the assumptions I used and how to check the result.')
    jumps = ' '.join(a(title, '#' + key) for key, (title, _) in THEMES.items())
    groups = []
    for key, (title, takeaway) in THEMES.items():
        entries = [p for p in papers if p['theme'] == key]
        groups.append(f'''      <section class="theme-group" id="{key}">
        <header class="theme-heading">
          <h2>{e(title)}</h2>
          <p>{e(takeaway)}</p>
        </header>
{paper_rows(entries)}
      </section>''')
    groups_html = '\n'.join(groups)
    body = f'''{hero}
    <div class="page-wrap research-content">
      <nav class="text-links theme-links" aria-label="Research themes">{jumps}</nav>
{groups_html}
      <section class="supplementary">
        <h2>Supplementary material</h2>
        <p>{a('Certified gamma-model constants: archived replay', 'https://doi.org/10.5281/zenodo.24366341')}</p>
      </section>
    </div>'''
    description = (f'{len(papers)} open-access papers by Davis Rens on the theory of superconductivity: Eliashberg critical '
                   'temperature bounds, Holstein-model pairing and certified stability.')
    items = [(display_title(p['title']), link(p)) for p in papers]
    return page('/research/', 'Superconductivity theory papers | Davis Rens', description, body, data=(
        collection(ORIGIN, '/research/', 'Research papers', description, items),
        breadcrumbs(ORIGIN, ('Research papers', '/research/'))))


def llms_text(papers):
    """Plain-text guide to the site for AI assistants (llmstxt.org)."""
    intro = (ROOT / 'templates' / 'llms.txt').read_text(encoding='utf-8').strip()
    profiles = [f'- [{name}]({url})' for name, url in (('Resume (PDF)', ORIGIN + RESUME), *PROFILES)]
    cases = [f'- [{case[2]}]({ORIGIN + case_path(case[0])}): {CASE_OUTCOMES[case[0]]}' for case in CASES]
    blocks = [intro, '## Profiles', '\n'.join(profiles), '## Case studies', '\n'.join(cases)]
    for key, (name, _) in THEMES.items():
        entries = [f'- [{display_title(p["title"])}]({ORIGIN + link(p)}): {brief(p["summary"])}'
                   for p in papers if p['theme'] == key]
        blocks += [f'## Papers: {name}', '\n'.join(entries)]
    return '\n\n'.join(blocks) + '\n'


def last_changes():
    """Date each tracked file last changed, from Git. Empty outside a checkout."""
    if not (ROOT / '.git').exists():
        return {}
    log = subprocess.run(['git', '-C', str(ROOT), 'log', '--format=@%cs', '--name-only'],
                         check=True, capture_output=True, encoding='utf-8').stdout
    changed, day = {}, ''
    for line in log.splitlines():
        if line.startswith('@'):
            day = line[1:]
        elif line:
            changed.setdefault(line, day)
    return changed


def sitemap(papers):
    changed = last_changes()
    entries = {link(p): changed.get(f'entries/{p["slug"]}.json') for p in papers}
    newest = max(filter(None, entries.values()), default=None)
    pages = {'/': changed.get('templates/home.html'), '/work/': changed.get('scripts/portfolio.py'),
             **{case_path(case[0]): changed.get(f'templates/work/{case[0]}.html') for case in CASES},
             '/research/': newest, **entries}
    rows = ''.join(f'<url><loc>{xml(ORIGIN + url)}</loc>' + (f'<lastmod>{day}</lastmod>' if day else '') + '</url>\n'
                   for url, day in pages.items())
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f'{rows}</urlset>\n'), len(pages)


def not_found():
    hero = page_hero('Page not found', 'That address does not exist or has moved.')
    links = ' '.join(a(label, href) for href, label in
                     (('/', 'Home'), ('/work/', 'Selected work'), ('/research/', 'Research archive')))
    body = f'''{hero}
    <div class="page-wrap">
      <nav class="text-links case-pager" aria-label="Where to go next">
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
    related = related_papers(papers)
    for paper in papers:
        slug = paper['slug']
        write(link(paper).strip('/') + '/index.html', paper_page(paper, figures[slug], related[slug]))
    write('assets/papers/sha256.txt', ''.join(files))
    template = (ROOT / 'templates' / 'home.html').read_text(encoding='utf-8')
    grid = '<i class="pass"></i>' * EVAL_PASSING + '<i></i>' * (EVAL_TASKS - EVAL_PASSING)
    write('index.html', template.replace('<!-- portfolio-meta -->',
          metadata(ORIGIN, '/', HOME_TITLE, HOME_DESCRIPTION, data=home_data(ORIGIN)), 1)
          .replace('<!-- site-footer -->', footer(), 1))
    write('work/index.html', work_index(ORIGIN))
    for number, case in enumerate(CASES, 1):
        sections = (ROOT / 'templates' / 'work' / (case[0] + '.html')).read_text(encoding='utf-8').replace('<!-- eval-grid -->', grid)
        write(case_path(case[0]).lstrip('/') + 'index.html', case_page(ORIGIN, number, case, sections))
    write('research/index.html', research(papers))
    write('404.html', not_found())
    write('llms.txt', llms_text(papers))
    for name, text in SITE_KEYS.items():
        write(name, text)
    site_map, count = sitemap(papers)
    write('sitemap.xml', site_map)
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n')
    write('.nojekyll', '')
    print(f'{count} HTML pages, {len(files)} pinned PDFs: {OUT}')


if __name__ == '__main__':
    build()
