import json, subprocess, re, sys

K = 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8'
BASE = f'https://firestore.googleapis.com/v1/projects/rafeeq-22196/databases/(default)/documents/services?key={K}&pageSize=300'


def fetch(url):
    out = subprocess.run(['curl', '-s', url], capture_output=True, text=True).stdout
    return json.loads(out)


def walk(value):
    """Flatten a Firestore value into (path, string) pairs."""
    if isinstance(value, dict):
        if 'stringValue' in value:
            yield '', value['stringValue']
        elif 'arrayValue' in value:
            for i, item in enumerate(value['arrayValue'].get('values', [])):
                for p, s in walk(item):
                    yield f'[{i}]{p}', s
        elif 'mapValue' in value:
            for k, v in (value['mapValue'].get('fields') or {}).items():
                for p, s in walk(v):
                    yield f'.{k}{p}', s


docs, url = [], BASE
while True:
    page = fetch(url)
    docs.extend(page.get('documents', []))
    token = page.get('nextPageToken')
    if not token:
        break
    url = BASE + '&pageToken=' + token
print('docs', len(docs))

pat = re.compile(r'·\s*[\u0600-\u06FF]{1,3}\.?$|·\s*[\u0600-\u06FF]{1,2}\.')
for d in docs:
    sid = d['name'].rsplit('/', 1)[-1]
    fields = d.get('fields', {})
    for key, value in fields.items():
        for path, s in walk(value):
            if 'فصل نفسي' in s or pat.search(s):
                print(f'--- {sid} :: {key}{path} :: {s!r}')
