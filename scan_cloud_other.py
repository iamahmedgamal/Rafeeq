import json, subprocess, re

K = 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8'
COLLECTIONS = ['appContent', 'serviceResearch', 'serviceRequestCases', 'papers']


def fetch(url):
    return json.loads(subprocess.run(['curl', '-s', url], capture_output=True, text=True).stdout)


def walk(value):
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


for coll in COLLECTIONS:
    base = f'https://firestore.googleapis.com/v1/projects/rafeeq-22196/databases/(default)/documents/{coll}?key={K}&pageSize=300'
    docs, url = [], base
    while True:
        page = fetch(url)
        if 'error' in page:
            print(coll, 'ERROR', page['error'].get('status'), page['error'].get('message', '')[:80])
            break
        docs.extend(page.get('documents', []))
        token = page.get('nextPageToken')
        if not token:
            break
        url = base + '&pageToken=' + token
    print(f'== {coll}: {len(docs)} docs')
    for d in docs:
        did = d['name'].rsplit('/', 1)[-1]
        for key, value in d.get('fields', {}).items():
            for path, s in walk(value):
                if 'فصل نفسي' in s:
                    print(f'   HIT {did} :: {key}{path} :: {s[:200]!r}')
