"""Build the selected-work pages and share metadata for the portfolio."""
from html import escape
import json

HOME_TITLE = 'Davis Rens | Physicist building AI for materials science'
HOME_DESCRIPTION = ('Physicist building AI for materials science. Proved sharp bounds on the Eliashberg critical '
                    'temperature (arXiv preprints, finite core in Lean 4), co-founded SuperMatics, which was acquired '
                    'in November 2026, and worked on cryogenic systems at Rigetti Computing.')
WORK_TITLE = 'Selected work | Davis Rens'
WORK_DESCRIPTION = ('Five case studies in physical AI, mathematical physics, open source, '
                    'quantum hardware, and materials ML.')
IMAGE = '/assets/portfolio-card.png'
IMAGE_ALT = 'Davis Rens, physicist. An illustration of a crystal lattice of blue and coral atoms with electrons moving through it.'

# Newest work first, by acquisition, publication, merge, or role end date.
CASES = (
    ('verified-research-agents', 'Physical AI', 'SuperMatics: Designing hardware in software',
     'I co-founded SuperMatics and built its physical AI platform, which designed manufacturable superconducting '
     'wire, magnets and power systems in software first, from property prediction through synthesis planning '
     'and device simulation. I led science and research engineering from founding until Hyunsung T&C acquired the company in November 2026.',
     (('Role', 'Co-Founder and Chief Scientific Officer'), ('Dates', 'February 2026 to November 2026'),
      ('Location', 'Berkeley, CA'))),
    ('eliashberg-bound', 'Mathematical physics', 'A sharp ceiling on critical temperature',
     'I independently proved the sharp critical-temperature ceiling conjectured by Kiessling, Altshuler and '
     'Yuzbashyan, plus their Conjecture 3, and machine-checked the finite core in Lean 4.',
     (('Role', 'Sole author'), ('Dates', 'November 2026'),
      ('Stack', 'Eliashberg theory, Lean 4, Numerical certificates'))),
    ('orb-models', 'Open source', 'A numerical stability fix in orb-models',
     'I contributed a fix to Orbital Materials’ open-source force-field library, keeping training gradients finite for molecular cells without volume.',
     (('Role', 'Open-source contributor'), ('Dates', 'November 9, 2026'),
      ('Stack', 'Python, PyTorch, Force fields'))),
    ('rigetti-cryogenics', 'Quantum hardware', 'Keeping superconducting qubits cold',
     'Two years at Rigetti Computing, from intern to Senior Quantum Engineer, across cryogenic hardware, '
     'thermal modeling, lab operations and the software that ran them, from room temperature down to 10 mK.',
     (('Role', 'Quantum Materials Engineer, Intern (May to October 2024); Quantum Systems Engineer, '
               'promoted to Senior Quantum Engineer (October 2024 to May 2026)'),
      ('Dates', 'May 2024 to May 2026'), ('Location', 'Fremont, CA'))),
    ('berkeley-lab-ml', 'Applied machine learning', 'Finding unusual signals in nanotube data',
     'I moved spreadsheet-heavy device analysis into Rust and Python pipelines, then used PyTorch to flag measurements for review.',
     (('Role', 'Device modeling and ML'), ('Dates', 'March 2022 to August 2024'),
      ('Stack', 'Rust, Python, PyTorch, COMSOL'))),
)

CASE_OUTCOMES = {
    'verified-research-agents': 'Built a physical AI platform for superconducting hardware and led its science from founding until the company was acquired.',
    'eliashberg-bound': 'Proved a conjectured temperature ceiling and a further conjecture, with the finite core in Lean 4.',
    'orb-models': 'Fixed non-finite gradients in an upstream force-field library.',
    'rigetti-cryogenics': 'Reduced cabling heat loads and built the models, lab workflows and software that supported cryogenic operations.',
    'berkeley-lab-ml': 'Replaced spreadsheet analysis with pipelines that flagged unusual device measurements.',
}

CASE_HEROES = {
    'verified-research-agents': ('lattice', 'Acquired', 'Co-founded February 2026; acquired by Hyunsung T&C, November 2026'),
    'eliashberg-bound': ('ceiling', 'Lean 4', 'Formalization of the finite proof core'),
    'orb-models': ('clusters', '65', 'Merged pull requests across 40 upstream repositories'),
    'rigetti-cryogenics': ('strata', '10 mK', 'Cold end of the cryogenic system'),
    'berkeley-lab-ml': ('grid', '3', 'Measurement methods: Raman, FTIR and electron microscopy'),
}

# Evidence and related reading before the next-case link. Rigetti has no public
# artifact, so the role on the home timeline is the closest evidence.
CASE_LINKS = {
    'rigetti-cryogenics': (('Rigetti career entry', '/#rigetti'), ('Research archive', '/research/')),
    'verified-research-agents': (('SuperMatics career entry', '/#supermatics'), ('Public research archive', '/research/')),
    'eliashberg-bound': (('Evidence: paper and verification', '/research/eliashberg-tc-bounds/'),
                         ('arXiv abstract', 'https://arxiv.org/abs/2611.20496')),
    'berkeley-lab-ml': (('Berkeley Lab career entry', '/#lbl'), ('Research archive', '/research/')),
    'orb-models': (('Evidence: pull request #181', 'https://github.com/orbital-materials/orb-models/pull/181'),
                   ('Research archive', '/research/')),
}


def metadata(origin, path, title, description, *, person=False):
    canonical = origin + path
    tags = [f'<title>{escape(title)}</title>',
            f'<meta name="description" content="{escape(description)}">',
            f'<link rel="canonical" href="{escape(canonical)}">']
    og = {'type': 'website' if path in ('/', '/work/') else 'article',
          'site_name': 'Davis Rens', 'url': canonical, 'title': title, 'description': description,
          'image': origin + IMAGE, 'image:type': 'image/png', 'image:width': '1200',
          'image:height': '630', 'image:alt': IMAGE_ALT}
    twitter = {'card': 'summary_large_image', 'title': title, 'description': description,
               'image': origin + IMAGE, 'image:alt': IMAGE_ALT}
    tags += [f'<meta property="og:{key}" content="{escape(value)}">' for key, value in og.items()]
    tags += [f'<meta name="twitter:{key}" content="{escape(value)}">' for key, value in twitter.items()]
    if person:
        structured = {
            '@context': 'https://schema.org', '@type': 'Person', '@id': origin + '/#davis-rens',
            'name': 'Davis Rens', 'url': canonical, 'jobTitle': ['AI/ML engineer', 'Physicist'],
            'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'University of California, Berkeley'},
            'sameAs': [
                'https://www.linkedin.com/in/davisrens/', 'https://github.com/davrens101',
                'https://scholar.google.com/citations?user=p93Lbs0AAAAJ',
                'https://orcid.org/0000-0001-5839-5197', 'https://x.com/davisarens',
            ],
        }
        tags.append(f'<script type="application/ld+json">{json.dumps(structured)}</script>')
    return '\n  '.join(tags)


def case_path(slug):
    return f'/work/{slug}/'


def site_page(path, head, body, *, page_class, field=False, footer_note=''):
    def nav_link(href, label, section=None):
        current = ' aria-current="page"' if href == path else (
            ' aria-current="location"' if section and path.startswith(section) else '')
        return f'<a href="{href}"{current}>{label}</a>'

    nav = '\n        '.join((nav_link('/#theorem', 'Theorem'), nav_link('/work/', 'Work', '/work/'),
                             nav_link('/research/', 'Research', '/research/'), nav_link('/#contact', 'Contact')))
    work_css = '  <link rel="stylesheet" href="/assets/work.css">\n' if page_class == 'work-page' else ''
    field_js = '  <script src="/assets/v8/field.js" defer></script>\n' if field else ''
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0d0d0d">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='16' fill='%230d0d0d'/%3E%3Ctext x='16' y='20' text-anchor='middle' font-family='monospace' font-weight='700' font-size='12' fill='white'%3EDR%3C/text%3E%3C/svg%3E">
  {head}
  <link rel="stylesheet" href="/assets/site.css">
{work_css}  <link rel="stylesheet" href="/assets/v8/pages.css">
{field_js}</head>
<body class="editorial-page {page_class}" id="top">
  <a class="skip" href="#main">Skip to content</a>
  <header class="page-nav">
    <div class="page-wrap">
      <a class="page-brand" href="/">Davis Rens</a>
      <nav aria-label="Main">
        {nav}
      </nav>
    </div>
  </header>
  <main id="main" tabindex="-1">
{body}
  </main>
  <footer class="page-footer">
    <div class="page-wrap">
      <div class="page-footer-links"><a href="/">Davis Rens</a><a href="#top">Back to top <span aria-hidden="true">↑</span></a></div>
      {footer_note}
    </div>
  </footer>
</body>
</html>'''


def work_page(origin, path, title, description, body, *, field=False):
    return site_page(path, metadata(origin, path, title, description), body, page_class='work-page', field=field)


def page_hero(eyebrow, title, deck, metric, caption, *, formation=None, index=False):
    field = (f'<div class="page-field" data-v8-field="{formation}" data-v8-alpha=".28" aria-hidden="true"></div>'
             if formation else '')
    return f'''    <header class="page-hero{' page-hero-index' if index else ''}">
      {field}
      <div class="page-wrap page-hero-inner">
        <p class="page-kicker">{eyebrow}</p>
        <h1>{escape(title)}</h1>
        <div class="page-hero-bottom">
          <p class="page-deck">{escape(deck)}</p>
          <p class="page-stat"><strong>{escape(metric)}</strong><span>{escape(caption)}</span></p>
        </div>
      </div>
    </header>'''


def _work_row(number, case):
    slug, field, title, _, facts = case
    dates = dict(facts)['Dates']
    years = ' to '.join(dict.fromkeys(part.rsplit(' ', 1)[-1] for part in dates.split(' to ')))
    return f'''      <li><a class="index-row work-row" href="{case_path(slug)}">
        <span class="row-number" aria-hidden="true">{number:02d}</span>
        <div class="row-copy">
          <p class="row-meta">{escape(field)} <span> / </span> {escape(years)}</p>
          <h2>{escape(title)}</h2>
          <p class="row-summary">{escape(CASE_OUTCOMES[slug])}</p>
        </div>
        <span class="row-arrow" aria-hidden="true">↗</span>
      </a></li>'''


def work_index(origin):
    rows = '\n'.join(_work_row(number, case) for number, case in enumerate(CASES, 1))
    hero = page_hero('Portfolio / Index', 'Selected work.',
                     'What I built, how I checked it, and what changed.', f'{len(CASES):02d}', 'Case studies', index=True)
    body = f'''{hero}
    <div class="page-wrap work-content">
      <ol class="index-list" aria-label="Case studies">
{rows}
      </ol>
      <nav class="case-pager" aria-label="More work">
        <a class="case-pager-link" href="/research/"><span>Research archive <span aria-hidden="true">↗</span></span></a>
        <a class="case-pager-link" href="/#contact"><span>Get in touch <span aria-hidden="true">↗</span></span></a>
      </nav>
    </div>'''
    return work_page(origin, '/work/', WORK_TITLE, WORK_DESCRIPTION, body)


def case_page(origin, number, case, sections):
    slug, field, title, deck, facts = case
    facts_html = '\n'.join(f'          <div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>'
                          for label, value in facts)
    formation, metric, caption = CASE_HEROES[slug]
    hero = page_hero(f'<a href="/work/">Selected work</a> / {number:02d} / {escape(field)}',
                     title, deck, metric, caption, formation=formation)
    evidence = '\n'.join(
        f'        <li><a href="{escape(href)}">{escape(label)} <span aria-hidden="true">↗</span></a></li>'
        for label, href in CASE_LINKS[slug])
    pagers = []
    for rel, label, index, arrow in (('prev', 'Previous case', number - 2, '←'),
                                     ('next', 'Next case', number, '→')):
        if 0 <= index < len(CASES):
            destination = CASES[index]
            pagers.append(f'<a class="case-pager-link" rel="{rel}" href="{case_path(destination[0])}">'
                          f'<span class="page-kicker">{label}</span>'
                          f'<span>{escape(destination[2])} <span aria-hidden="true">{arrow}</span></span></a>')
    if number == len(CASES):
        pagers.append('<a class="case-pager-link" href="/work/"><span>All case studies <span aria-hidden="true">↗</span></span></a>')
    pager_html = '\n      '.join(pagers)
    body = f'''    <article class="case-article">
{hero}
      <div class="page-wrap work-content">
        <dl class="case-facts">
{facts_html}
        </dl>
{sections.strip()}
        <aside class="case-evidence" aria-label="Evidence and related work">
          <p class="page-kicker" aria-hidden="true">Further reading</p>
          <ul>
{evidence}
          </ul>
        </aside>
        <nav class="case-pager" aria-label="Case studies">
          {pager_html}
        </nav>
      </div>
    </article>'''
    return work_page(origin, case_path(slug), title + ' | Davis Rens', deck, body, field=True)
