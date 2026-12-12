#!/usr/bin/env python3
"""SEO check of the live site: every sitemap URL, plus the internal links found on those pages.

    python3 scripts/seo-check.py [https://integrations.supertext.com] [--also gsw-zh,gsw-be] [--json report.json]

--also checks languages kept out of the sitemap (noindex) too: their copy of every English page.

Needs `requests` and `beautifulsoup4` (pip install requests beautifulsoup4 lxml). Prints one
section per kind of finding; exit code 1 when there are errors (broken pages or links, missing
titles, invalid hreflang). Read-only: it only sends GET requests, 8 at a time.

Compression: every page must arrive compressed, and the home page, sitemap, robots.txt, llms.txt and
the scripts, stylesheets and SVGs the home page loads are checked for Brotli (warning when a text file
over 1 KB arrives uncompressed or only with gzip).
"""
import collections
import concurrent.futures as cf
import json
import re
import sys
import urllib.parse as up

import requests
from bs4 import BeautifulSoup

OUT = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
ALSO = sys.argv[sys.argv.index('--also') + 1].split(',') if '--also' in sys.argv else []
args = [a for a in sys.argv[1:] if not a.startswith('--') and a not in (OUT, ','.join(ALSO))]
BASE = (args[0] if args else 'https://integrations.supertext.com').rstrip('/')
S = requests.Session()
S.headers['User-Agent'] = 'Mozilla/5.0 (compatible; SupertextSEOCheck/1.0)'
# hreflang: ISO 639-1 language, optional ISO 15924 script, optional ISO 3166-1 region (Google's rule).
HREFLANG = re.compile(r'^([a-z]{2})(-[A-Z][a-z]{3})?(-[A-Z]{2})?$|^x-default$')


def fetch(url):
    try:
        r = S.get(url, timeout=30, allow_redirects=False)
    except Exception as e:  # noqa: BLE001
        return {'url': url, 'error': str(e)}
    page = {'url': url, 'status': r.status_code, 'location': r.headers.get('location'), 'encoding': r.headers.get('content-encoding')}
    if r.status_code != 200 or 'html' not in r.headers.get('content-type', ''):
        return page
    s = BeautifulSoup(r.text, 'lxml')
    meta = lambda **kw: (s.find('meta', attrs=kw) or {}).get('content')  # noqa: E731
    main = s.find('main') or s.body or s
    page.update({
        'lang': (s.html or {}).get('lang'),
        'title': s.title.get_text(strip=True) if s.title else '',
        'desc': meta(name='description') or '',
        'robots': (meta(name='robots') or '') + ' ' + (r.headers.get('x-robots-tag') or ''),
        'canonical': (s.find('link', rel='canonical') or {}).get('href'),
        'hreflang': {l.get('hreflang'): l.get('href') for l in s.find_all('link', rel='alternate') if l.get('hreflang')},
        'h1': len(s.find_all('h1')),
        'text': main.get_text(' ', strip=True)[:4000],
        'links': sorted({a['href'] for a in s.find_all('a', href=True)}),
        'jsonld_ok': all(_json_ok(j.string) for j in s.find_all('script', type='application/ld+json')),
    })
    return page


TEXT_TYPES = ('html', 'javascript', 'css', 'svg', 'xml', 'json', 'text/plain')


def encoding(url):
    """Content-Encoding a browser gets for url (it offers Brotli, zstd and gzip); headers only, the body isn't decoded."""
    try:
        with S.get(url, timeout=30, stream=True, headers={'Accept-Encoding': 'br, gzip, deflate, zstd'}) as r:
            return r.status_code, r.headers.get('content-type', ''), r.headers.get('content-encoding'), int(r.headers.get('content-length') or 0)
    except Exception as e:  # noqa: BLE001
        return None, '', None, str(e)


def compression_findings(home_html, findings):
    """Brotli on the home page, the generated files and the scripts, stylesheets and SVGs the home page loads."""
    s = BeautifulSoup(home_html, 'lxml')
    assets = {t.get('src') for t in s.find_all('script', src=True)} | {
        l.get('href') for l in s.find_all('link', href=True) if 'stylesheet' in (l.get('rel') or [])} | {
        i.get('src') for i in s.find_all('img', src=True) if (i.get('src') or '').split('?')[0].endswith('.svg')}
    urls = [f'{BASE}/en', f'{BASE}/sitemap.xml', f'{BASE}/robots.txt', f'{BASE}/llms.txt']
    urls += sorted(up.urljoin(BASE + '/', a) for a in assets if a and up.urljoin(BASE + '/', a).startswith(BASE))
    with cf.ThreadPoolExecutor(8) as pool:
        for url, (status, ctype, enc, length) in zip(urls, pool.map(encoding, urls)):
            if status != 200 or not any(t in ctype for t in TEXT_TYPES):
                continue
            if not enc and (not isinstance(length, int) or length == 0 or length > 1024):
                findings['warning: text file sent without compression'].append(url)
            elif enc and enc != 'br' and enc != 'zstd':
                findings['warning: no Brotli, only ' + enc].append(url)


def _json_ok(text):
    try:
        json.loads(text or '')
        return True
    except ValueError:
        return False


def main():
    sitemap = S.get(f'{BASE}/sitemap.xml', timeout=60).text
    urls = re.findall(r'<loc>([^<]+)</loc>', sitemap)
    hidden = [u.replace(f'{BASE}/en', f'{BASE}/{l}', 1) for l in ALSO for u in urls if u.startswith(f'{BASE}/en/') or u == f'{BASE}/en']
    with cf.ThreadPoolExecutor(8) as ex:
        pages = {p['url']: p for p in ex.map(fetch, urls + hidden)}
    for u in hidden:
        pages[u]['hidden'] = True
    findings = collections.defaultdict(list)
    loc = lambda u: up.urlparse(u).path.split('/')[1] if up.urlparse(u).path.count('/') else ''  # noqa: E731

    # Internal links that aren't sitemap pages: fetch once each.
    extra = set()
    for p in pages.values():
        for href in p.get('links', []):
            a = up.urljoin(p['url'], href).split('#')[0].rstrip('/')
            if a.startswith(BASE) and a not in pages and '?' not in a and not re.search(r'\.(xml|txt|png|jpg|svg|pdf)$', a):
                extra.add(a)
    with cf.ThreadPoolExecutor(8) as ex:
        others = {p['url']: p for p in ex.map(fetch, sorted(extra))}

    compression_findings(S.get(f'{BASE}/en', timeout=30).text, findings)

    english = {up.urlparse(u).path.split('/', 2)[-1] if loc(u) == 'en' else None: p for u, p in pages.items() if loc(u) == 'en'}
    for url, p in pages.items():
        if p.get('error') or p.get('status') != 200:
            findings['error: sitemap URL does not answer 200'].append(f"{url} → {p.get('status') or p.get('error')}")
            continue
        if not p.get('encoding'):
            findings['warning: text file sent without compression'].append(url)
        if not p['title']:
            findings['error: no <title>'].append(url)
        elif len(p['title']) > 70:
            findings['warning: title over 70 characters'].append(f"{url} ({len(p['title'])}): {p['title']}")
        if not p['desc']:
            findings['warning: no meta description'].append(url)
        elif len(p['desc']) > 160:
            findings['warning: description over 160 characters'].append(f"{url} ({len(p['desc'])})")
        if p['h1'] != 1:
            findings['warning: not exactly one H1'].append(f"{url} ({p['h1']})")
        if p.get('hidden'):
            if 'noindex' not in p['robots']:
                findings['warning: page of a hidden language without noindex'].append(url)
        elif 'noindex' in p['robots']:
            findings['warning: noindex page in the sitemap'].append(url)
        if not p['canonical']:
            findings['error: no canonical'].append(url)
        elif p['canonical'].rstrip('/') != url.rstrip('/') and not p.get('hidden'):
            findings['warning: sitemap URL is not its own canonical'].append(f"{url} → {p['canonical']}")
        if not p['jsonld_ok']:
            findings['error: invalid JSON-LD'].append(url)
        for tag, href in p['hreflang'].items():
            if not HREFLANG.match(tag):
                findings['error: hreflang code Google does not accept'].append(f'{url}: {tag}')
            target = pages.get(href)
            if target and url not in target.get('hreflang', {}).values():
                findings['error: hreflang without return link'].append(f'{url} → {href}')
        # Untranslated: same main text as the English page.
        path = up.urlparse(url).path.split('/', 2)[-1] if up.urlparse(url).path.count('/') > 1 else ''
        en = english.get(path)
        if loc(url) != 'en' and en and en.get('text') and p.get('text') == en['text']:
            findings['warning: same text as the English page (untranslated?)'].append(url)
        for href in p['links']:
            a = up.urljoin(url, href).split('#')[0].rstrip('/')
            if not a.startswith(BASE) or '?' in a:
                continue
            o = pages.get(a) or others.get(a)
            if o is None:
                continue
            if o.get('status') in (404, 410, 500) or o.get('error'):
                findings['error: broken internal link'].append(f"{url} → {href} ({o.get('status') or o.get('error')})")
            elif o.get('status') in (301, 302, 307, 308):
                findings['warning: internal link redirects'].append(f"{url} → {href} → {o.get('location')}")
            elif o.get('canonical') and o['canonical'].rstrip('/') != a and a not in pages:
                findings['info: internal link to a non-canonical copy'].append(f'{url} → {href}')
    titles = collections.Counter((loc(u), p.get('title')) for u, p in pages.items() if p.get('title'))
    for (language, title), n in titles.items():
        if n > 1:
            findings['warning: duplicate title in one language'].append(f'{language}: {title} ({n}×)')

    print(f'{len(pages)} sitemap URLs, {len(others)} other internal links checked')
    print('per language:', dict(collections.Counter(loc(u) for u in pages)))
    for kind in sorted(findings, key=lambda k: (not k.startswith('error'), k)):
        items = sorted(set(findings[kind]))
        print(f'\n## {kind} ({len(items)})')
        for item in items[:40]:
            print(f'- {item}')
        if len(items) > 40:
            print(f'- … {len(items) - 40} more')
    if OUT:
        json.dump({k: sorted(set(v)) for k, v in findings.items()}, open(OUT, 'w'), ensure_ascii=False, indent=1)
    sys.exit(1 if any(k.startswith('error') for k in findings) else 0)


if __name__ == '__main__':
    main()
