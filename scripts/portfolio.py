"""Build the selected-work pages and share metadata for the portfolio."""
from html import escape
import json

HOME_TITLE = 'Davis Rens | Physicist building AI for materials science'
HOME_DESCRIPTION = ('Physicist and AI engineer. Co-founded SuperMatics, an AI startup for superconductors, acquired '
                    'November 2026. Evals for scientific AI agents: 127 pinned tasks, 101 passing.')
WORK_TITLE = 'Selected work | Davis Rens'
WORK_DESCRIPTION = ('Six case studies: scientific AI evals, an AI startup for superconductors, applied machine learning, '
                    'open source, mathematical physics and quantum hardware.')
IMAGE = '/assets/portfolio-card.png'
IMAGE_ALT = ('Davis Rens, physicist and AI engineer, beside a photo of him by a window, with four results: '
             'acquired in 9 months, 101 of 127 eval tasks passing, proved conjectures, 65 merged pull requests.')

# Profiles for the Person markup. The footer closing every page, home included, shows the first
# three as pills with Substack, and the rest as plain links.
PROFILES = (
    ('LinkedIn', 'https://www.linkedin.com/in/davisrens/'),
    ('GitHub', 'https://github.com/davrens101'),
    ('Google Scholar', 'https://scholar.google.com/citations?user=gmOGQR4AAAAJ'),
    ('ORCID', 'https://orcid.org/0000-0001-5839-5197'),
    ('X', 'https://x.com/davisarens'),
)
SUBSTACK = 'https://davisrens.substack.com/'
EMAIL = 'davisrens@gmail.com'
SOURCE = 'https://github.com/davrens101/davrens101.github.io'
ICONS = ('<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
         '  <link rel="icon" href="/favicon.ico" sizes="32x32">\n'
         '  <link rel="apple-touch-icon" href="/apple-touch-icon.png">')
FONT_PRELOADS = ('<link rel="preload" href="/assets/v11/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
                 '  <link rel="preload" href="/assets/v11/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>')

# Evals first, then the company, applied machine learning, open source, theory and hardware.
CASES = (
    ('verified-research-agents', 'Scientific AI evals', 'Verifiable evals for scientific AI agents',
     'At SuperMatics I built evals for scientific AI agents: 127 pinned tasks mined from scientific software, '
     '101 passing in fresh-container replay. Hidden tests grade each fix outside the agent’s sandbox.',
     (('Role', 'Co-Founder and Chief Scientific Officer'), ('Dates', 'February 2026 to November 2026'),
      ('Location', 'Berkeley, CA'))),
    ('supermatics', 'AI startup', 'Building SuperMatics, an AI startup for superconductors',
     'I co-founded SuperMatics in February 2026 and, as Chief Scientific Officer, built its AI for designing '
     'superconducting materials and hardware in software first. SuperMatics was acquired in November 2026.',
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
    'verified-research-agents': '127 pinned tasks mined from scientific software, 101 passing in fresh-container replay. Hidden tests grade each fix outside the agent’s sandbox.',
    'supermatics': 'Co-founded an AI startup for superconductors and led its science and research engineering until it was acquired in November 2026.',
    'berkeley-lab-ml': 'Replaced spreadsheet analysis with pipelines that flagged unusual device measurements.',
    'orb-models': 'Fixed non-finite gradients in an upstream force-field library.',
    'eliashberg-bound': 'Proved a conjectured bound on pairing onset in the isotropic phonon Eliashberg model, no Coulomb repulsion, and a further conjecture. Lean covers the finite core only.',
    'rigetti-cryogenics': 'Reduced cabling heat loads and built the models, lab workflows and software that supported cryogenic operations.',
}

CASE_HEROES = {
    'verified-research-agents': ('101/127', 'Pinned tasks passing in fresh-container replay'),
    'supermatics': ('9 months', 'From founding in February 2026 to acquisition in November 2026'),
    'berkeley-lab-ml': ('3', 'Measurement methods: Raman, FTIR and electron microscopy'),
    'orb-models': ('65', 'Merged pull requests across 40 upstream repositories'),
    'eliashberg-bound': ('Lean 4', 'Covers the finite core only. Preprint, sole author'),
    'rigetti-cryogenics': ('10 mK', 'Cold end of the cryogenic system'),
}

# Evidence and related reading before the next-case link. Rigetti has no public
# artifact, so the role on the home page is the closest evidence. The evals
# case links no SuperMatics code.
CASE_LINKS = {
    'verified-research-agents': (('SuperMatics on the home page', '/#supermatics'), ('Evals on the home page', '/#evals'),
                                 ('Public research archive', '/research/')),
    'supermatics': (('Coverage in The Quantum Insider',
                     'https://thequantuminsider.com/2026/11/04/supermatics-uses-ai-to-turn-superconductor-discoveries-into-usable-wire'),
                    ('Op-ed in RealClearEnergy',
                     'https://www.realclearenergy.org/articles/2026/10/21/the_ai_boom_needs_superconducting_wire_not_another_record_1212817.html'),
                    ('SuperMatics on the home page', '/#supermatics')),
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


def footer(note=''):
    """The contact footer that closes every page, home included."""
    external = ' <span aria-hidden="true">↗</span>'
    pills = '\n          '.join(f'<li><a href="{url}">{label}{external}</a></li>'
                               for label, url in PROFILES[:3] + (('Substack', SUBSTACK),))
    more = '\n          '.join(f'<a href="{url}">{label}</a>' for label, url in
                              PROFILES[3:] + (('Selected work', '/work/'), ('Research archive', '/research/')))
    note_html = f'\n        <p class="contact-note">{note}</p>' if note else ''
    sizes = '(min-width: 900px) 256px, (min-width: 640px) 192px, 120px'
    return f'''<footer class="contact" id="contact" data-k="0.01">
    <div class="wrap contact-grid">
      <figure class="contact-photo">
        <picture>
          <source type="image/avif" srcset="/assets/photos/contact-360.avif 360w, /assets/photos/contact-640.avif 640w" sizes="{sizes}">
          <img src="/assets/photos/contact-640.jpg" srcset="/assets/photos/contact-360.jpg 360w, /assets/photos/contact-640.jpg 640w" sizes="{sizes}" width="640" height="639" alt="Davis Rens, smiling" loading="lazy" decoding="async">
        </picture>
      </figure>
      <div class="contact-copy">
        <h2>Let&rsquo;s talk.</h2>
        <p class="lede">Email is the fastest way to reach me.</p>
        <p class="contact-mail"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
        <p class="contact-base">Based in Berkeley, CA.</p>
        <ul class="pills">
          {pills}
        </ul>
        <p class="contact-more">
          {more}
        </p>{note_html}
      </div>
    </div>
    <div class="foot-bar">
      <div class="wrap foot-row">
        <span>Davis Rens</span>
        <a href="{SOURCE}">Source</a>
        <a href="#top">Top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>'''


def site_page(path, head, body, *, page_class, footer_note=''):
    def nav_link(href, label, section=None, cls=''):
        current = ' aria-current="page"' if href == path else (
            ' aria-current="location"' if section and path.startswith(section) else '')
        return f'<a{cls} href="{href}"{current}>{label}</a>'

    nav = '\n      '.join((nav_link('/#theorem', 'Proofs'), nav_link('/work/', 'Work', '/work/'),
                           nav_link('/research/', 'Research', '/research/', ' class="nav-research"'),
                           nav_link('#contact', 'Contact', cls=' class="nav-pill"')))
    foot = footer(footer_note)
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fafaf8">
  {head}
  {FONT_PRELOADS}
  <link rel="stylesheet" href="/assets/v11/pages.css">
  <script src="/assets/v11/js/pages.js" defer></script>
</head>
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
  {foot}
</body>
</html>'''


def work_page(origin, path, title, description, body):
    return site_page(path, metadata(origin, path, title, description), body, page_class='work-page')


def page_hero(eyebrow, title, deck, metric, caption, *, index=False):
    heading = escape(title)
    if index and heading.endswith('.'):
        heading = heading[:-1] + '<span class="dot">.</span>'
    return f'''    <header class="page-hero{' page-hero-index' if index else ''}">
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
                     index=True)
    body = f'''{hero}
    <div class="page-wrap work-content">
      <ol class="index-list" aria-label="Case studies">
{rows}
      </ol>
      <nav class="case-pager" aria-label="More work">
        <a class="case-pager-link" href="/research/"><span>Research archive <span aria-hidden="true">→</span></span></a>
        <a class="case-pager-link" href="/#contact"><span>Get in touch <span aria-hidden="true">→</span></span></a>
      </nav>
    </div>'''
    return work_page(origin, '/work/', WORK_TITLE, WORK_DESCRIPTION, body)


def case_page(origin, number, case, sections):
    slug, field, title, deck, facts = case
    facts_html = '\n'.join(f'          <div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>'
                          for label, value in facts)
    metric, caption = CASE_HEROES[slug]
    hero = page_hero(f'<a href="/work/">Selected work</a> / {number:02d} / {escape(field)}',
                     title, deck, metric, caption)
    evidence = '\n'.join(
        f'        <li><a href="{escape(href)}">{escape(label)} '
        f'<span aria-hidden="true">{"→" if href.startswith("/") else "↗"}</span></a></li>'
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
        pagers.append('<a class="case-pager-link" href="/work/"><span>All case studies <span aria-hidden="true">→</span></span></a>')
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
