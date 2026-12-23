"""Build the selected-work pages and share metadata for the portfolio."""
from html import escape
import json

HOME_TITLE = 'Davis Rens | Physicist and engineer: AI, quantum, semiconductors'
HOME_DESCRIPTION = ('Davis Rens, physicist and engineer in Berkeley. Co-founded SuperMatics (acquired in nine months) '
                    'and pointed AI agents at open problems in mathematical physics.')
WORK_TITLE = 'Selected work | Davis Rens'
WORK_DESCRIPTION = ('Six case studies spanning mathematical physics, quantum hardware, superconducting materials, '
                    'nanotube measurements, open-source software and scientific AI evaluation.')
IMAGE = '/assets/portfolio-card.png'
IMAGE_ALT = 'Portrait of Davis Rens, a physicist and engineer working across AI, quantum computing, semiconductors, cryogenics and energy.'

# Public profiles for the Person metadata.
PROFILES = (
    ('LinkedIn', 'https://www.linkedin.com/in/davisrens/'),
    ('GitHub', 'https://github.com/davrens101'),
    ('Google Scholar', 'https://scholar.google.com/citations?user=gmOGQR4AAAAJ'),
    ('ORCID', 'https://orcid.org/0000-0001-5839-5197'),
    ('Substack', 'https://davisrens.substack.com/'),
)
RESUME = '/assets/davis-rens-resume.pdf'
ICONS = ('<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
         '  <link rel="icon" href="/favicon.ico" sizes="32x32">\n'
         '  <link rel="apple-touch-icon" href="/apple-touch-icon.png">')
FONT_PRELOADS = ('<link rel="preload" href="/assets/v11/fonts/eb-garamond-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
                 '  <link rel="preload" href="/assets/v11/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>')

# Stable selected-work order, also used for the previous and next links.
CASES = (
    ('verified-research-agents', 'Scientific AI evaluations', 'Independent tests for scientific AI agents',
     'I built tests that check whether an AI agent fixed a problem in real scientific software. In December 2026, '
     '101 of 127 pinned tasks passed when replayed in fresh containers.',
     (('Role', 'Eval development'), ('Dates', 'December 2026'), ('Location', 'Berkeley, CA'))),
    ('supermatics', 'AI startup', 'Building SuperMatics',
     'I co-founded SuperMatics in February 2026 to design superconducting materials and hardware in software before fabrication. '
     'As Chief Scientific Officer, I built the AI platform and led the science until the company was acquired nine months later, '
     'in November 2026.',
     (('Role', 'Co-Founder and Chief Scientific Officer'), ('Dates', 'February 2026 to November 2026'),
      ('Location', 'Berkeley, CA'))),
    ('berkeley-lab-ml', 'Applied machine learning', 'Finding unusual signals in nanotube data',
     'At Berkeley Lab I replaced spreadsheets with data pipelines in Rust and Python. They use PyTorch to flag unusual nanotube-device measurements for review.',
     (('Role', 'Device modeling and ML'), ('Dates', 'March 2022 to August 2024'),
      ('Stack', 'Rust, Python, PyTorch, COMSOL'))),
    ('orb-models', 'Open source', 'A numerical stability fix in orb-models',
     'I fixed a numerical problem in Orbital Materials’ open-source force-field library. The fix keeps training gradients finite when a molecular cell has no volume.',
     (('Role', 'Open-source contributor'), ('Dates', 'November 9, 2026'),
      ('Stack', 'Python, PyTorch, Force fields'))),
    ('eliashberg-bound', 'Mathematical physics', 'A sharp bound on pairing onset in the isotropic Eliashberg model',
     'For a given electron-phonon coupling, how high can the pairing onset temperature be? I independently proved the sharp '
     'ceiling conjectured by Kiessling, Altshuler and Yuzbashyan and proved their Conjecture 3. The results apply to the '
     'isotropic phonon Eliashberg model without Coulomb repulsion. Lean checks only the finite core.',
     (('Role', 'Sole author, arXiv preprint'), ('Dates', 'November 2026'),
      ('Stack', 'Eliashberg theory, Lean 4, Numerical certificates'))),
    ('rigetti-cryogenics', 'Quantum hardware', 'Keeping superconducting qubits cold',
     'I joined Rigetti Computing as an intern and became a Senior Quantum Engineer within two years. I worked on denser '
     'cryogenic wiring, ran refrigerators down to 10 mK and built the thermal models and software behind them.',
     (('Role', 'Quantum Materials Engineer, Intern (May to October 2024). Quantum Systems Engineer, then '
               'Senior Quantum Engineer (October 2024 to May 2026).'),
      ('Dates', 'May 2024 to May 2026'), ('Location', 'Fremont, CA'))),
)

CASE_OUTCOMES = {
    'verified-research-agents': 'I tested AI repairs to scientific software. Of 127 pinned tasks, 101 passed when replayed in fresh containers.',
    'supermatics': 'I co-founded SuperMatics to design superconductors in software. I built its AI platform and led the science until the company was acquired nine months later.',
    'berkeley-lab-ml': 'I replaced spreadsheets with machine learning pipelines that flag unusual device measurements.',
    'orb-models': 'I fixed non-finite training gradients in an open-source force-field library.',
    'eliashberg-bound': 'I proved a conjectured ceiling for pairing onset and a second conjecture in the isotropic phonon Eliashberg model without Coulomb repulsion. Lean checks only the finite core.',
    'rigetti-cryogenics': 'I joined Rigetti as an intern and became a Senior Quantum Engineer within two years. My work covered cryogenic hardware, refrigerator operations and thermal models for superconducting quantum computers.',
}

# Search result titles. They name the subject, which the on-page headings can leave to context.
CASE_TITLES = {
    'verified-research-agents': 'Testing AI agents on scientific software | Davis Rens',
    'supermatics': 'SuperMatics co-founder and Chief Scientific Officer | Davis Rens',
    'berkeley-lab-ml': 'Machine learning for nanotube device data at Berkeley Lab | Davis Rens',
    'orb-models': 'Fixing non-finite stress gradients in orb-models | Davis Rens',
    'eliashberg-bound': 'Sharp Eliashberg critical temperature bound | Davis Rens',
    'rigetti-cryogenics': 'Cryogenic engineering for superconducting qubits at Rigetti | Davis Rens',
}

# Evidence and related reading. The evals case links no SuperMatics code.
CASE_LINKS = {
    'verified-research-agents': (('SuperMatics on the home page', '/#supermatics'), ('Evals on the home page', '/#evals'),
                                 ('Public research archive', '/research/')),
    'supermatics': (('SuperMatics on the home page', '/#supermatics'), ('Talks and writing', '/#talks')),
    'berkeley-lab-ml': (('Berkeley Lab career entry', '/#lbl'), ('Research archive', '/research/')),
    'orb-models': (('Evidence: pull request #181', 'https://github.com/orbital-materials/orb-models/pull/181'),
                   ('Research archive', '/research/')),
    'eliashberg-bound': (('Evidence: paper and verification', '/research/eliashberg-tc-bounds/'),
                         ('arXiv abstract', 'https://arxiv.org/abs/2611.20496')),
    'rigetti-cryogenics': (('Rigetti career entry', '/#rigetti'), ('Research archive', '/research/')),
}


def person_id(origin):
    return {'@id': origin + '/#davis-rens'}


def author(origin):
    """Identify Davis on pages that do not carry the full Person record."""
    return {'@type': 'Person', **person_id(origin), 'name': 'Davis Rens', 'url': origin + '/',
            'sameAs': dict(PROFILES)['ORCID']}


def breadcrumbs(origin, *trail):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': position, 'name': name, 'item': origin + path}
        for position, (name, path) in enumerate((('Davis Rens', '/'), *trail), 1)]}


def collection(origin, path, name, description, items):
    return {'@type': 'CollectionPage', 'url': origin + path, 'name': name, 'description': description,
            'author': author(origin), 'mainEntity': {
                '@type': 'ItemList', 'numberOfItems': len(items), 'itemListElement': [
                    {'@type': 'ListItem', 'position': position, 'name': label, 'url': origin + href}
                    for position, (label, href) in enumerate(items, 1)]}}


def home_data(origin):
    home = origin + '/'
    person = {
        '@type': 'Person', **person_id(origin),
        'name': 'Davis Rens', 'alternateName': 'Davis A. Rens', 'url': home,
        'jobTitle': ['Physicist', 'Engineer', 'Co-founder'],
        'email': 'mailto:davisrens@gmail.com',
        'address': {'@type': 'PostalAddress', 'addressLocality': 'Berkeley', 'addressRegion': 'CA', 'addressCountry': 'US'},
        'description': HOME_DESCRIPTION, 'image': origin + '/assets/photos/portrait-816.jpg',
        'knowsAbout': ['Physics', 'Chemistry', 'Artificial intelligence', 'Machine learning', 'Quantum computing',
                       'Semiconductors', 'Superconductivity', 'Eliashberg theory', 'Cryogenics', 'Materials science',
                       'Biosensing', 'Laboratory automation'],
        'knowsLanguage': ['en', 'es', 'zh'],
        'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'University of California, Berkeley',
                     'sameAs': 'https://www.berkeley.edu/'},
        'makesOffer': {'@type': 'Offer', 'itemOffered': {
            '@type': 'Service', 'serviceType': 'Advisory and consulting',
            'name': 'Advisory and consulting in AI, quantum computing, semiconductors, cryogenics, materials and energy',
            'provider': person_id(origin), 'areaServed': 'Worldwide'}},
        'sameAs': [url for _, url in PROFILES],
    }
    return (
        {'@type': 'WebSite', '@id': origin + '/#website', 'url': home, 'name': 'Davis Rens', 'inLanguage': 'en',
         'author': person_id(origin)},
        {'@type': 'ProfilePage', 'url': home, 'name': HOME_TITLE, 'isPartOf': {'@id': origin + '/#website'},
         'mainEntity': person_id(origin)},
        person,
    )


def metadata(origin, path, title, description, *, data):
    """Head tags for one page. `data` holds the page's schema.org nodes."""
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
    structured = json.dumps({'@context': 'https://schema.org', '@graph': data}).replace('<', '\\u003c')
    tags.append(f'<script type="application/ld+json">{structured}</script>')
    return '\n  '.join(tags)


def case_path(slug):
    return f'/work/{slug}/'


def footer(note=''):
    """The contact footer that closes every page, home included."""
    note_html = f'\n    <p class="note">{note}</p>' if note else ''
    return f'''<footer class="wrap contact" id="contact">
    <h2>Contact</h2>
    <p>If you&rsquo;d like to talk about any of this work, you can reach me on LinkedIn.</p>
    <nav class="contact-links" aria-label="Footer">
      <div class="text-links">
        <a href="{PROFILES[0][1]}">LinkedIn</a>
        <a href="/research/">Research archive</a>
        <a href="/work/">Case studies</a>
      </div>
      <a href="#top">Back to top</a>
    </nav>{note_html}
  </footer>'''


def site_page(path, head, body, *, page_class, footer_note=''):
    def nav_link(href, label, section=None):
        current = ' aria-current="page"' if href == path else (
            ' aria-current="location"' if section and path.startswith(section) else '')
        return f'<a href="{href}"{current}>{label}</a>'

    nav = '\n      '.join((nav_link('/work/', 'Work', '/work/'),
                           nav_link('/research/', 'Research', '/research/'),
                           nav_link(RESUME, 'Resume (PDF)')))
    foot = footer(footer_note)
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fdfcf9">
  {head}
  {FONT_PRELOADS}
  <link rel="stylesheet" href="/assets/v11/site.css">
  <link rel="stylesheet" href="/assets/v11/pages.css">
</head>
<body class="page {page_class}" id="top">
  <a class="skip" href="#main">Skip to content</a>
  <header class="wrap nav">
    <a class="nav-brand" href="/" aria-label="Davis Rens, home">Davis Rens</a>
    <nav class="text-links" aria-label="Main">
      {nav}
    </nav>
  </header>
  <main id="main" tabindex="-1">
{body}
  </main>
  {foot}
</body>
</html>'''


def work_page(origin, path, title, description, body, *, data):
    return site_page(path, metadata(origin, path, title, description, data=data), body, page_class='work-page')


def page_hero(title, deck, *, breadcrumb=''):
    trail = f'\n        <p class="page-kicker">{breadcrumb}</p>' if breadcrumb else ''
    return f'''    <header class="page-wrap page-hero">{trail}
        <h1>{escape(title)}</h1>
        <p class="page-deck">{escape(deck)}</p>
    </header>'''


def _work_row(case):
    slug, field, title, _, facts = case
    dates = dict(facts)['Dates']
    years = ' to '.join(dict.fromkeys(part.rsplit(' ', 1)[-1] for part in dates.split(' to ')))
    return f'''      <li>
        <h2><a href="{case_path(slug)}">{escape(title)}</a></h2>
        <p class="row-meta">{escape(field)}, {escape(years)}</p>
        <p>{escape(CASE_OUTCOMES[slug])}</p>
      </li>'''


def work_index(origin):
    rows = '\n'.join(_work_row(case) for case in CASES)
    hero = page_hero('Selected work', 'A closer look at my work on superconductivity, quantum hardware and scientific software.')
    body = f'''{hero}
    <div class="page-wrap work-content">
      <ul class="index-list" aria-label="Case studies">
{rows}
      </ul>
      <nav class="text-links case-pager" aria-label="More work">
        <a href="/research/">Research archive</a>
        <a href="/#contact">Get in touch</a>
      </nav>
    </div>'''
    items = [(case[2], case_path(case[0])) for case in CASES]
    return work_page(origin, '/work/', WORK_TITLE, WORK_DESCRIPTION, body, data=(
        collection(origin, '/work/', 'Selected work', WORK_DESCRIPTION, items),
        breadcrumbs(origin, ('Selected work', '/work/'))))


def case_page(origin, number, case, sections):
    slug, field, title, deck, facts = case
    facts_html = '\n'.join(f'          <div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>'
                          for label, value in facts)
    hero = page_hero(title, deck, breadcrumb=f'<a href="/work/">Selected work</a> / {escape(field)}')
    evidence = '\n'.join(f'        <li><a href="{escape(href)}">{escape(label)}</a></li>'
                         for label, href in CASE_LINKS[slug])
    pagers = []
    for rel, label, index in (('prev', 'Previous case:', number - 2), ('next', 'Next case:', number)):
        if 0 <= index < len(CASES):
            destination = CASES[index]
            pagers.append(f'<p><span class="page-kicker">{label}</span> '
                          f'<a rel="{rel}" href="{case_path(destination[0])}">{escape(destination[2])}</a></p>')
    if number == len(CASES):
        pagers.append('<p><a href="/work/">All case studies</a></p>')
    pager_html = '\n      '.join(pagers)
    body = f'''    <article class="case-article">
{hero}
      <div class="page-wrap work-content">
        <dl class="case-facts">
{facts_html}
        </dl>
{sections.strip()}
        <aside class="case-evidence" aria-label="Evidence and related work">
          <h2>Further reading</h2>
          <ul>
{evidence}
          </ul>
        </aside>
        <nav class="case-pager" aria-label="Case studies">
          {pager_html}
        </nav>
      </div>
    </article>'''
    path, outcome = case_path(slug), CASE_OUTCOMES[slug]
    return work_page(origin, path, CASE_TITLES[slug], outcome, body, data=(
        {'@type': 'Article', 'headline': title, 'description': outcome, 'url': origin + path,
         'image': origin + IMAGE, 'articleSection': field, 'inLanguage': 'en', 'author': author(origin)},
        breadcrumbs(origin, ('Selected work', '/work/'), (title, path))))
