import io, os, re, sys

# Find a description that ends in a bullet + a single short token + a period: «… · ن.» — the shape the owner saw on
# «خلّص ورقك». The token may be one Arabic letter, or a truncated word of one or two letters.
pat = re.compile(r'·\s*[\u0600-\u06FF]{1,2}\.')
roots = ['src', 'public', 'api', 'scripts', 'docs']
hits = 0
for root in roots:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in ('node_modules', '.git', 'dist')]
        for name in filenames:
            if not name.endswith(('.js', '.jsx', '.json', '.mjs', '.md', '.html', '.txt', '.py')):
                continue
            p = os.path.join(dirpath, name)
            try:
                text = io.open(p, encoding='utf-8', errors='ignore').read()
            except Exception:
                continue
            for m in pat.finditer(text):
                s = max(0, m.start() - 60)
                print(f'{p}: …{text[s:m.end() + 40]}…')
                hits += 1
                if hits > 40:
                    sys.exit(0)
print('hits', hits)
