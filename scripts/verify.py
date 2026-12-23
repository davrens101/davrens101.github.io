"""Check a built site against a local HTTP server and follow each DOI/PDF redirect."""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from threading import Thread
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen

ORIGIN = 'https://davrens101.github.io'
ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = set()
        self.links = set()
        self.citations = {}
        self.canonical = None
        self.feed(text)
        blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
        self.data = [node for block in blocks for node in json.loads(block)['@graph']]

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        for key in ('href', 'src'):
            if key in attrs:
                self.links.add(attrs[key])
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs['href']
        if tag == 'meta' and attrs.get('name', '').startswith('citation_'):
            self.citations[attrs['name'][9:]] = attrs['content']


def check(url):
    try:
        request = Request(url, headers={'User-Agent': 'DavisRensResearchLinkCheck/1.0'})
        is_pdf = '.pdf' in urlsplit(url).path.lower() or '/pdf/' in urlsplit(url).path.lower()
        with urlopen(request, timeout=30) as result:
            if is_pdf and result.read(5) != b'%PDF-':
                return f'{url}: HTTP {result.status}, not a PDF'
            if result.status != 200:
                return f'{url}: HTTP {result.status}'
    except (OSError, ValueError) as error:
        return f'{url}: {error}'
    return None


def verify(site, external):
    pages = {}
    for path in site.rglob('index.html'):
        parent = path.parent.relative_to(site)
        url = '/' if parent == Path('.') else '/' + parent.as_posix()
        key = url.rstrip('/') + '/'
        pages[key] = Page(path.read_text(encoding='utf-8'))
    urls, remote, failures = set(), set(), []
    listed = re.findall(r'<loc>(.*?)</loc>', (site / 'sitemap.xml').read_text(encoding='utf-8'))
    if sorted(listed) != sorted(ORIGIN + path for path in pages):
        failures.append('sitemap.xml does not list every page exactly once')
    guide = re.findall(r'\]\((https://[^)]+)\)', (site / 'llms.txt').read_text(encoding='utf-8'))
    urls.update(urlsplit(url).path for url in guide if url.startswith(ORIGIN))
    for path, page in pages.items():
        if page.canonical != ORIGIN + path:
            failures.append(f'{path}: canonical is {page.canonical}')
        trail = [node['itemListElement'][-1]['item'] for node in page.data if node['@type'] == 'BreadcrumbList']
        if trail != ([] if path == '/' else [ORIGIN + path]):
            failures.append(f'{path}: breadcrumb data does not end at this page')
        for raw in page.links | ({page.citations['pdf_url']} if page.citations else set()):
            target = urlsplit(urljoin(ORIGIN + path, raw))
            if target.netloc == 'davrens101.github.io':
                urls.add(urlunsplit(('', '', target.path, target.query, '')))
                if target.fragment and target.path in pages and target.fragment not in pages[target.path].ids:
                    failures.append(f'{path}: bad fragment {raw}')
            elif target.hostname in ('doi.org', 'zenodo.org', 'arxiv.org'):
                remote.add(target._replace(fragment='').geturl())
    catalog = sum((json.loads((ROOT / name).read_bytes()) for name in ('catalog.json', 'arxiv.json')), [])
    for paper in catalog:
        slug = paper['slug']
        expected = dict(title=paper['title'], author='Rens, Davis',
                        publication_date=paper['date'].replace('-', '/'), doi=paper['doi'],
                        pdf_url=f'{ORIGIN}/assets/papers/{slug}.pdf')
        if pages[f'/research/{slug}/'].citations != expected:
            failures.append(f'{slug}: Highwire citation mismatch')
    urls.update(('/sitemap.xml', '/robots.txt', '/llms.txt'))
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(site))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        local = [f'http://127.0.0.1:{server.server_port}{u}' for u in sorted(urls)]
        with ThreadPoolExecutor(4) as pool:
            bad = list(filter(None, pool.map(check, local)))
        failures.extend(bad)
        server.shutdown()
    print(f'Internal HTTP: {len(local)-len(bad)}/{len(local)}; {len(pages)} HTML pages')
    if external:
        with ThreadPoolExecutor(4) as pool:
            bad = list(filter(None, pool.map(check, sorted(remote))))
        failures.extend(bad)
        print(f'External DOI, source PDF and arXiv HTTP: {len(remote)-len(bad)}/{len(remote)}')
    else:
        print('External DOI and PDF HTTP checks not requested')
    for failure in failures:
        print(failure)
    return not failures


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path, nargs='?', default=ROOT / '_site')
    parser.add_argument('--external', action='store_true')
    args = parser.parse_args()
    raise SystemExit(0 if verify(args.site, args.external) else 1)
