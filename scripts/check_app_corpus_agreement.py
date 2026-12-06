#!/usr/bin/env python3
"""Does the app's bundled brand data still agree with the corpus?

The gap this exists to catch: on 5 December 2026 the live app carried batches only up to
BX304 while the corpus was at BX395. Nothing failed, because nothing compared the two.
This check is meant to run after every merge, in the app's build, and exit non-zero when
the shipped table and the corpus disagree in any way that a shopper would feel.

It compares, by brand key:
  * staleness      - the file's own header names a last batch, and the corpus has moved past it
  * coverage       - a live corpus brand missing from the app, or an app brand no longer live
  * verdict        - the app's verdict against the corpus verdict
  * tier           - the app's tier against the corpus tier
  * aliases        - a corpus Arabic alias that the app's alias table does not carry

Usage:
  python3 check_app_corpus_agreement.py \
      --app boycottBrandReference.js \
      --merge-list rafeeq_tools/merge_list.txt \
      [--aliases src/data/brandAliases.js]

Exit 0 = agree. 1 = at least one disagreement (each category counted and the first few named).
Exit 2 = an input could not be read.
"""
import argparse, json, os, re, sys, unicodedata

VERDICT_OF_BO = {'yes': 'boycott', 'no': 'clear'}
# The app's older tables used these verdict words for the same two outcomes.
VERDICT_ALIASES = {'boycott': 'boycott', 'clear': 'clear', 'yes': 'boycott', 'no': 'clear',
                   'primary': 'boycott', 'press': 'boycott', 'identity': 'clear'}


def name_key(s):
    s = re.sub(r'\s*/\s*.*$', '', s or '')
    s = re.sub(r'\s*\(.*?\)', '', s)
    s = re.sub(r'^\s*egyptian\s+', '', s, flags=re.I)
    s = re.sub(r'\s+egypt\s*$', '', s, flags=re.I)
    orig = s
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    k = re.sub(r'[^a-z0-9]', '', s.lower())
    if k:
        return k
    # Arabic-only names have no ascii key: fall back to the folded name so the key is never empty
    f = unicodedata.normalize('NFKD', orig or '')
    f = ''.join(c for c in f if not unicodedata.category(c).startswith('M'))
    f = re.sub('[أإآٱ]', 'ا', f).replace('ى', 'ي').replace('ة', 'ه').lower()
    return re.sub(r'[^\w]', '', f)


def slug(s):
    base = re.sub(r'\s*/\s*.*$', '', s or '')
    base = re.sub(r'\s*\(.*?\)', '', base)
    base = unicodedata.normalize('NFKD', base).encode('ascii', 'ignore').decode()
    base = re.sub(r'[^A-Za-z0-9]+', '-', base).strip('-').lower()
    return base or 'brand'


def read_js(path, export_hint=None):
    """Return (value, header_lines) for an `export const NAME = <json>;` module."""
    text = open(path, encoding='utf-8').read()
    header = [l for l in text.splitlines() if l.strip().startswith('//')]
    m = None
    if export_hint:
        m = re.search(r'export\s+const\s+%s\s*=\s*' % re.escape(export_hint), text)
    if not m:
        m = re.search(r'export\s+const\s+\w+\s*=\s*', text)
    if not m:
        raise ValueError('no `export const` found in %s' % path)
    i = m.end()
    opener = text[i]
    if opener not in '[{':
        raise ValueError('export in %s is not an array or object' % path)
    closer = ']' if opener == '[' else '}'
    depth, j, in_str, esc = 0, i, False, False
    while j < len(text):
        c = text[j]
        if in_str:
            if esc:
                esc = False
            elif c == '\\':
                esc = True
            elif c == '"':
                in_str = False
        elif c == '"':
            in_str = True
        elif c == opener:
            depth += 1
        elif c == closer:
            depth -= 1
            if depth == 0:
                break
        j += 1
    return json.loads(text[i:j + 1]), header


def load_corpus(merge_list):
    rows = {}
    for f in open(merge_list).read().split():
        d = json.load(open(f))
        for r in (d.get('rows') or (d if isinstance(d, list) else [])):
            if isinstance(r, dict) and r.get('id'):
                rows[r['id']] = r
    live = [r for r in rows.values() if (r.get('action') or '') != 'retire']
    live.sort(key=lambda r: r['id'])
    last = os.path.basename(open(merge_list).read().split()[-1])
    return live, last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--app', required=True, help="the app's bundled table (boycottBrandReference.js)")
    ap.add_argument('--merge-list', default='rafeeq_tools/merge_list.txt')
    ap.add_argument('--aliases', help="the app's alias table (brandAliases.js), if it is a separate file")
    ap.add_argument('--pins', help='alias_pins.json: folded Arabic alias -> the one brand that keeps it')
    ap.add_argument('--show', type=int, default=8, help='how many examples to name per category')
    a = ap.parse_args()

    try:
        live, last_patch = load_corpus(a.merge_list)
    except Exception as e:
        print('unreadable corpus: %s' % e)
        return 2
    try:
        app_rows, header = read_js(a.app, 'boycottBrandReference')
    except Exception as e:
        print('unreadable app table: %s' % e)
        return 2
    alias_table = {}
    alias_source = 'the bundled table'
    if a.aliases:
        if not os.path.exists(a.aliases):
            print('alias table %s does not exist' % a.aliases)
            return 2
        try:
            alias_table, _ = read_js(a.aliases)
            alias_source = os.path.basename(a.aliases)
        except Exception as e:
            print('unreadable alias table: %s' % e)
            return 2

    if not isinstance(app_rows, list):
        print('app table is not a list of brands')
        return 2

    fails = 0

    # 0. guard: every live corpus row's verdict must agree with the class of its tier
    try:
        _t = open(a.app, encoding='utf-8').read()
        _m = re.search(r'export\s+const\s+BOYCOTT_TIERS\s*=\s*', _t)
        _tiers, _ = (json.JSONDecoder().raw_decode(_t[_m.end():]) if _m else (None, 0))
    except Exception:
        _tiers = None
    if _tiers:
        _yes = {'boycott', 'primary', 'press'}
        # A tier the corpus may use before the app carries a class for it: allowed by name, classless,
        # so it is not compared against a class it does not have yet.
        _pending = {'us-brand-owner-licence'}
        _bad = [r for r in live if (r.get('tier') not in _tiers and r.get('tier') not in _pending)
                or (r.get('tier') in _tiers and ((_tiers[r['tier']].get('kind') in _yes) != (r.get('bo') == 'yes')))]
        if _bad:
            fails += 1
            print('FAIL tier-class: %d corpus rows whose verdict disagrees with their tier class (or unknown tier)' % len(_bad))
            for r in _bad[:a.show]:
                print('       %s %s: bo=%s tier=%s' % (r['id'], r['name'], r.get('bo'), r.get('tier')))
        else:
            print('ok   tier-class: all %d live rows have a verdict that matches their tier class' % len(live))
    else:
        print('warn tier-class: BOYCOTT_TIERS not readable from the app file, guard skipped')

    # 1. staleness, read from the file's own header
    stated = None
    for line in header:
        m = re.search(r'built from \d+ files ending (\S+?)\.?$', line.strip())
        if m:
            stated = m.group(1)
    if stated and stated != last_patch:
        fails += 1
        print('FAIL stale: the app table was built from files ending %s, the corpus now ends %s'
              % (stated, last_patch))
    elif stated:
        print('ok   staleness: the app table was built from %s, which is where the corpus ends' % stated)
    else:
        print('warn staleness: the app table carries no build header, so staleness cannot be read from it')

    # 2. coverage
    # Match on the folded display name, not the app's brand key: the app's keys are its own
    # (some carry Arabic characters, some were inherited from an older export), so a key-to-key
    # comparison reports coverage failures that are really naming differences.
    by_key, by_name = {}, {}
    for e in app_rows:
        k = e.get('brandKey') or slug(e.get('displayName') or '')
        by_key[k] = e
        by_name.setdefault(name_key(e.get('displayName') or ''), e)
    corpus_by_key, corpus_by_name, dup = {}, {}, []
    for r in live:
        nk = name_key(r.get('name') or '')
        k = nk or slug(r.get('name') or '')
        if k in corpus_by_key:
            dup.append((k, r['id']))
        corpus_by_key[k] = r
        corpus_by_name.setdefault(nk, r)
    missing_in_app = [r for k, r in corpus_by_name.items() if k not in by_name]
    extra_in_app = [k for k in by_name if k not in corpus_by_name]
    if missing_in_app or extra_in_app:
        fails += 1
        print('FAIL coverage: %d live corpus brands missing from the app, %d app brands not live in the corpus'
              % (len(missing_in_app), len(extra_in_app)))
        for r in missing_in_app[:a.show]:
            print('       missing from app:', r['id'], '|', r['name'])
        for k in extra_in_app[:a.show]:
            print('       not in corpus:', k, '|', by_name[k].get('displayName'))
    else:
        print('ok   coverage: %d brands in both' % len(corpus_by_name))

    # 3. verdict and 4. tier, on the keys both sides hold
    v_bad, t_bad = [], []
    for k, r in corpus_by_name.items():
        e = by_name.get(k)
        if not e:
            continue
        want = VERDICT_OF_BO.get(r.get('bo'), r.get('bo'))
        got = VERDICT_ALIASES.get(str(e.get('verdict') or '').strip().lower(), e.get('verdict'))
        if want != got:
            v_bad.append((r['id'], r['name'], want, e.get('verdict'), e.get('tier'), r.get('tier')))
        if (r.get('tier') or '') != (e.get('tier') or ''):
            t_bad.append((r['id'], r['name'], r.get('tier'), e.get('tier')))
    if v_bad:
        fails += 1
        print('FAIL verdict: %d brands the app renders with a different verdict than the corpus' % len(v_bad))
        for i, n, want, got, atier, ctier in v_bad[:a.show]:
            print('       %s %s: corpus %s (%s), app %s (tier %s)' % (i, n, want, ctier, got, atier))
    else:
        print('ok   verdict: every shared brand renders the corpus verdict')
    if t_bad:
        fails += 1
        print('FAIL tier: %d brands with a different tier string' % len(t_bad))
        for i, n, ct, at in t_bad[:a.show]:
            print('       %s %s: corpus %s, app %s' % (i, n, ct, at))
    else:
        print('ok   tier: every shared brand carries the corpus tier')

    # 5. aliases
    pins = {}
    if a.pins:
        try:
            pins = {k: v for k, v in json.load(open(a.pins)).items() if not k.startswith('_')}
        except Exception as e:
            print('unreadable pins file: %s' % e)
            return 2
    def fold(v):
        v = unicodedata.normalize('NFKD', str(v)).replace('+', 'plus')
        v = ''.join(c for c in v if not unicodedata.category(c).startswith('M'))
        v = re.sub('[أإآٱ]', 'ا', v).replace('ى', 'ي').replace('ة', 'ه').lower()
        return re.sub(r'[^\w]', '', v)
    a_bad = []
    for k, r in corpus_by_name.items():
        e = by_name.get(k) or {}
        have = list(e.get('arabicAliases') or [])
        bk = e.get('brandKey') or k
        if bk in alias_table:
            v = alias_table[bk]
            have += list(v if isinstance(v, list) else [v])
        if k in alias_table:
            v = alias_table[k]
            have += list(v if isinstance(v, list) else [v])
        want = [x for x in (r.get('aliases') or []) if re.search('[\u0600-\u06FF]', x)]
        if not want and re.search('[\u0600-\u06FF]', r.get('name') or ''):
            want = [p.strip() for p in re.split(r'[/(),]', r['name']) if re.search('[\u0600-\u06FF]', p)]
        want = [x for x in want if not (pins.get(fold(x)) and pins[fold(x)] != k)]   # pinned away on purpose
        gone = [x for x in want if x not in have]
        if gone:
            a_bad.append((r['id'], r['name'], gone))
    if a_bad:
        fails += 1
        print('FAIL aliases: %d brands whose corpus Arabic name is not in %s' % (len(a_bad), alias_source))
        for i, n, gone in a_bad[:a.show]:
            print('       %s %s: missing %s' % (i, n, ', '.join(gone)))
    else:
        print('ok   aliases: every corpus Arabic name reaches %s' % alias_source)

    if pins:
        p_bad = []
        owners = {}
        for k, v in alias_table.items():
            for x in [k] + list(v if isinstance(v, list) else [v]):
                owners.setdefault(fold(x), set()).add(k)
        for al, win in pins.items():
            have = owners.get(al, set())
            if win not in alias_table or al not in {fold(x) for x in [win] + list(alias_table.get(win, []))}:
                p_bad.append('pin %s: winner %s does not carry it' % (al, win))
            for other in sorted(have - {win}):
                p_bad.append('pin %s: also on %s (belongs only to %s)' % (al, other, win))
        if p_bad:
            fails += 1
            print('FAIL pins: %d' % len(p_bad))
            for x in p_bad[:a.show]:
                print('       ' + x)
        else:
            print('ok   pins: %d pinned aliases each live on exactly one brand' % len(pins))
    if dup:
        print('note %d corpus rows share a brand key with an earlier row (first: %s)' % (len(dup), dup[0]))
    print()
    print('RESULT: %s' % ('DISAGREE - %d categories failed' % fails if fails else 'the app and the corpus agree'))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
