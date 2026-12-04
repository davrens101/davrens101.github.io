"""Build the selected-work pages and share metadata for the portfolio."""
from html import escape
import json

HOME_TITLE = 'Davis Rens | Physicist building AI for materials science'
HOME_DESCRIPTION = ('Physicist and AI engineer. AI for materials science. Sole-author arXiv preprints on pairing onset '
                    'in the isotropic Eliashberg model; Lean covers the finite core only.')
WORK_TITLE = 'Selected work | Davis Rens'
WORK_DESCRIPTION = ('Five case studies: scientific AI evals, applied machine learning, open source, '
                    'mathematical physics and quantum hardware.')
IMAGE = '/assets/portfolio-card.png'
IMAGE_ALT = ('Davis Rens. Physicist and AI engineer. AI for materials science. '
             'A field of glowing particles that cool from ember to ice.')

# One list for the Person markup and the footer of every generated page. The
# home template keeps its own copy of these links, so change both together.
PROFILES = (
    ('LinkedIn', 'https://www.linkedin.com/in/davisrens/'),
    ('GitHub', 'https://github.com/davrens101'),
    ('Scholar', 'https://scholar.google.com/citations?user=gmOGQR4AAAAJ'),
    ('ORCID', 'https://orcid.org/0000-0001-5839-5197'),
    ('X', 'https://x.com/davisarens'),
)
EMAIL = 'davisrens@gmail.com'
SOURCE = 'https://github.com/davrens101/davrens101.github.io'
ICONS = ('<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
         '  <link rel="icon" href="/favicon.ico" sizes="32x32">\n'
         '  <link rel="apple-touch-icon" href="/apple-touch-icon.png">')
FONT_PRELOADS = ('<link rel="preload" href="/assets/v10/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
                 '  <link rel="preload" href="/assets/v10/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>')

# Evals first, then applied machine learning, then open source, theory and hardware.
CASES = (
    ('verified-research-agents', 'Scientific AI evals', 'Verifiable evals for scientific AI agents',
     'At SuperMatics I built evals for scientific AI agents: 127 pinned code-repair tasks mined from scientific '
     'software, 101 passing in fresh-image replay. Host-side grading with hidden tests.',
     (('Role', 'Co-Founder and Chief Scientific Officer'), ('Dates', 'February 2026 to November 2026'),
      ('Location', 'Berkeley, CA'))),
    ('berkeley-lab-ml', 'Applied machine learning', 'Finding unusual signals in nanotube data',
     'I moved spreadsheet-heavy device analysis into Rust and Python pipelines, then used PyTorch to flag measurements for review.',
     (('Role', 'Device modeling and ML'), ('Dates', 'March 2022 to August 2024'),
      ('Stack', 'Rust, Python, PyTorch, COMSOL'))),
    ('orb-models', 'Open source', 'A numerical stability fix in orb-models',
     'I contributed a fix to Orbital Materials’ open-source force-field library, keeping training gradients finite for molecular cells without volume.',
     (('Role', 'Open-source contributor'), ('Dates', 'November 9, 2026'),
      ('Stack', 'Python, PyTorch, Force fields'))),
    ('eliashberg-bound', 'Mathematical physics', 'A sharp bound on pairing onset in the isotropic Eliashberg model',
     'In the isotropic phonon Eliashberg model with no Coulomb repulsion, I independently proved the sharp bound on '
     'linear onset temperature that Kiessling, Altshuler and Yuzbashyan conjectured, plus their Conjecture 3. '
     'Lean covers the finite core only.',
     (('Role', 'Sole author, arXiv preprint'), ('Dates', 'November 2026'),
      ('Stack', 'Eliashberg theory, Lean 4, Numerical certificates'))),
    ('rigetti-cryogenics', 'Quantum hardware', 'Keeping superconducting qubits cold',
     'Two years at Rigetti Computing, from intern to Senior Quantum Engineer, across cryogenic hardware, '
     'thermal modeling, lab operations and the software that ran them, from room temperature down to 10 mK.',
     (('Role', 'Quantum Materials Engineer, Intern (May to October 2024); Quantum Systems Engineer, '
               'promoted to Senior Quantum Engineer (October 2024 to May 2026)'),
      ('Dates', 'May 2024 to May 2026'), ('Location', 'Fremont, CA'))),
)

CASE_OUTCOMES = {
    'verified-research-agents': '127 pinned code-repair tasks mined from scientific software; 101 passing in fresh-image replay. Host-side grading with hidden tests.',
    'berkeley-lab-ml': 'Replaced spreadsheet analysis with pipelines that flagged unusual device measurements.',
    'orb-models': 'Fixed non-finite gradients in an upstream force-field library.',
    'eliashberg-bound': 'Proved a conjectured bound on pairing onset in the isotropic phonon Eliashberg model, no Coulomb repulsion, and a further conjecture. Lean covers the finite core only.',
    'rigetti-cryogenics': 'Reduced cabling heat loads and built the models, lab workflows and software that supported cryogenic operations.',
}

CASE_HEROES = {
    'verified-research-agents': ('lattice', '101/127', 'Pinned code-repair tasks passing in fresh-image replay'),
    'berkeley-lab-ml': ('grid', '3', 'Measurement methods: Raman, FTIR and electron microscopy'),
    'orb-models': ('clusters', '65', 'Merged pull requests across 40 upstream repositories'),
    'eliashberg-bound': ('ceiling', 'Lean 4', 'Covers the finite core only. Preprint, sole author'),
    'rigetti-cryogenics': ('strata', '10 mK', 'Cold end of the cryogenic system'),
}

# Evidence and related reading before the next-case link. Rigetti has no public
# artifact, so the role on the home timeline is the closest evidence. The evals
# case links no SuperMatics code.
CASE_LINKS = {
    'verified-research-agents': (('SuperMatics career entry', '/#supermatics'), ('Evals on the home page', '/#evals'),
                                 ('Public research archive', '/research/')),
    'berkeley-lab-ml': (('Berkeley Lab career entry', '/#lbl'), ('Research archive', '/research/')),
    'orb-models': (('Evidence: pull request #181', 'https://github.com/orbital-materials/orb-models/pull/181'),
                   ('Research archive', '/research/')),
    'eliashberg-bound': (('Evidence: paper and verification', '/research/eliashberg-tc-bounds/'),
                         ('arXiv abstract', 'https://arxiv.org/abs/2611.20496')),
    'rigetti-cryogenics': (('Rigetti career entry', '/#rigetti'), ('Research archive', '/research/')),
}


def metadata(origin, path, title, description, *, person=False):
    canonical = origin + path
    tags = [f'<title>{escape(title)}</title>',
            f'<meta name="description" content="{escape(description)}">',
            f'<link rel="canonical" href="{escape(canonical)}">',
            ICONS]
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
            'name': 'Davis Rens', 'url': canonical, 'jobTitle': ['Physicist', 'AI engineer'],
            'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'University of California, Berkeley'},
            'sameAs': [url for _, url in PROFILES],
        }
        tags.append(f'<script type="application/ld+json">{json.dumps(structured)}</script>')
    return '\n  '.join(tags)


def case_path(slug):
    return f'/work/{slug}/'


def site_page(path, head, body, *, page_class, footer_note=''):
    def nav_link(href, label, section=None):
        current = ' aria-current="page"' if href == path else (
            ' aria-current="location"' if section and path.startswith(section) else '')
        return f'<a href="{href}"{current}>{label}</a>'

    nav = '\n      '.join((nav_link('/#theorem', 'Theorem'), nav_link('/work/', 'Work', '/work/'),
                           nav_link('/research/', 'Research', '/research/'), nav_link('#contact', 'Contact')))
    field_js = '  <script src="/assets/v10/js/field.js" defer></script>\n' if 'data-field=' in body else ''
    pills = '\n        '.join(
        [f'<li><a href="{url}">{label} <span aria-hidden="true">↗</span></a></li>' for label, url in PROFILES]
        + ['<li><a href="/work/">Selected work</a></li>', '<li><a href="/research/">Research archive</a></li>'])
    note = f'\n      <p class="foot-note">{footer_note}</p>' if footer_note else ''
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#050505">
  {head}
  {FONT_PRELOADS}
  <link rel="stylesheet" href="/assets/v10/pages.css">
  <script>document.documentElement.classList.add('js');setTimeout(function(){{window.__pages||document.documentElement.classList.remove('js')}},5000)</script>
  <script src="/assets/v10/js/pages.js" defer></script>
{field_js}</head>
<body class="page {page_class}" id="top">
  <a class="skip" href="#main">Skip to content</a>
  <header class="nav">
    <a class="nav-brand" href="/" aria-label="Davis Rens, home">Davis Rens</a>
    <nav aria-label="Main">
      {nav}
    </nav>
  </header>
  <main id="main" tabindex="-1">
{body}
  </main>
  <footer class="foot" id="contact">
    <div class="page-wrap foot-cta">
      <p class="page-kicker">Contact</p>
      <h2 class="foot-title">Let&rsquo;s talk</h2>
      <p class="foot-mail"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
      <ul class="pills">
        {pills}
      </ul>{note}
    </div>
    <div class="foot-bar">
      <div class="page-wrap foot-row">
        <span>Davis Rens &middot; Berkeley, CA</span>
        <span>No trackers. 3D and fonts are self-hosted. <a href="{SOURCE}">Source</a></span>
        <a href="#top">Top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>
</body>
</html>'''


def work_page(origin, path, title, description, body):
    return site_page(path, metadata(origin, path, title, description), body, page_class='work-page')


def field_div(formation):
    return f'<div class="page-field" data-field="{formation}" data-field-alpha=".3" aria-hidden="true"></div>'


def page_hero(eyebrow, title, deck, metric, caption, *, formation=None, index=False):
    heading = escape(title)
    if index and heading.endswith('.'):
        heading = heading[:-1] + '<span class="dot">.</span>'
    return f'''    <header class="page-hero{' page-hero-index' if index else ''}">
      {field_div(formation) if formation else ''}
      <div class="page-wrap page-hero-inner">
        <p class="page-kicker">{eyebrow}</p>
        <h1>{heading}</h1>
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
                     'What I built, how I checked it, and what changed.', f'{len(CASES):02d}', 'Case studies',
                     formation='lattice', index=True)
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
    return work_page(origin, case_path(slug), title + ' | Davis Rens', deck, body)
