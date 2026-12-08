"""Drop not_ruled entries the corpus already answers.

An entry is answered when every brand named in it has a live corpus row that carries the
thing the entry was waiting for:
  alias-gap     -> the row carries at least one Arabic alias
  duplicate / collision / decision / verdict-gap -> the row carries a verdict and a source
                   that is neither a marketplace/search page nor a known directory
  owner-source-gap -> never auto-dropped: the row exists but the source class was ruled out
"""
import re, importlib.util, os
from urllib.parse import urlparse

MARKET = ('amazon.', 'noon.com', 'jumia.', 'talabat.', 'instashop.', 'carrefouregypt.com',
          'spinneys-egypt.com', 'btech.com', 'elmenus.', 'souq.', 'ebay.', 'aliexpress.',
          'google.', 'bing.com', 'as-export.com', 'yellowpages')

def is_weak(u):
    p = urlparse(u or ''); host = p.netloc.lower(); path = (p.path + '?' + p.query).lower()
    return any(m in host for m in MARKET) or '/search' in path or 'keyword=' in path or 'search?' in path or '/s?' in path or 'q=' in path

def classify(reason):
    r = reason or ''
    if 'Arabic' in r and ('rendering' in r or 'string' in r or 'name' in r or 'too short' in r):
        return 'alias-gap'
    if 'duplicate' in r: return 'duplicate'
    if 'collision' in r: return 'collision'
    if 'R-01' in r or 'Main' in r or 'ruling' in r or 'BDS tiers' in r or 'owner conflict' in r:
        return 'decision'
    if 'directory' in r or 'as-export' in r or 'corporate page' in r or 'filing' in r:
        return 'owner-source-gap'
    return 'verdict-gap'

def _base(n):
    return re.sub(r'\s*\(.*?\)\s*$', '', n.split(' / ')[0]).strip()

def apply(not_ruled, live_rows, name_key):
    bynk = {}
    for r in live_rows:
        bynk.setdefault(name_key(_base(r['name'])), r)
        for a in (r.get('aliases') or []):
            if a: bynk.setdefault(name_key(a), r)
    kept, dropped = [], []
    for x in not_ruled:
        kind = x.get('kind') or classify(x.get('reason', ''))
        x = dict(x, kind=kind)
        whole = re.sub(r'\s*\([^)]*\)\s*$', '', x['name'])
        parts = [_base(p) for p in re.split(r'[,/]', whole) if p.strip()]
        rows = [bynk.get(name_key(p)) for p in parts]
        if kind in ('duplicate', 'collision'):
            # A duplicate or collision entry is about two answers for one brand. Once the
            # corpus holds a single answer, the entry is settled even when the second half
            # of its name (an Arabic or parenthetical variant) does not resolve on its own.
            hit = [bynk.get(name_key(p)) for p in parts]
            hit = [r for r in hit if r]
            if hit and all((r.get('bo') in ('yes', 'no')) and not is_weak((r.get('sources') or [''])[0]) for r in hit) and len({r.get('bo') for r in hit}) == 1:
                kept_or_dropped = (dropped, [r['id'] for r in hit])
                dropped.append((dict(x, kind=kind), [r['id'] for r in hit]))
                continue
        answered = bool(parts) and all(rows)
        if answered and kind == 'decision':
            answered = False
        if answered:
            if kind == 'alias-gap':
                answered = all(any(re.search('[\u0600-\u06FF]', a or '') for a in (r.get('aliases') or [])) for r in rows)
            elif kind == 'owner-source-gap':
                answered = False
            else:
                answered = all((r.get('bo') in ('yes', 'no')) and not is_weak((r.get('sources') or [''])[0]) for r in rows)
                if answered and kind in ('duplicate', 'collision'):
                    answered = len({r.get('bo') for r in rows}) == 1
        (dropped if answered else kept).append((x, [r['id'] for r in rows if r]))
    return kept, dropped
