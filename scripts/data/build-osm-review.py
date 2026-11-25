#!/usr/bin/env python3
"""Offline, checksummed source-to-review bundle. No network or Rafeeq writes."""
import argparse, hashlib, json, pathlib, re, shutil, subprocess, tempfile

def verify(pbf, checksum):
    pbf, checksum = pathlib.Path(pbf).resolve(), pathlib.Path(checksum).resolve()
    line = checksum.read_text(encoding='ascii').strip()
    match = re.fullmatch(r'([a-fA-F0-9]{32})[ \t]+\*?([^\r\n]+)', line)
    if not match or match[2] != pbf.name:
        raise ValueError('Checksum must name this exact input file')
    md5, sha = hashlib.md5(), hashlib.sha256()
    with pbf.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            md5.update(block)
            sha.update(block)
    if md5.hexdigest() != match[1].lower():
        raise ValueError('Published MD5 does not match input')
    return {'filename': pbf.name, 'bytes': pbf.stat().st_size, 'publishedMd5': md5.hexdigest(), 'sha256': sha.hexdigest()}

def build(current, current_md5, output, previous=None, previous_md5=None):
    if bool(previous) != bool(previous_md5):
        raise ValueError('Previous input and checksum must be supplied together')
    output = pathlib.Path(output).resolve()
    if output.exists():
        raise ValueError('Output already exists; use a new review bundle directory')
    inputs = [('current', pathlib.Path(current).resolve(), verify(current, current_md5))]
    if previous:
        inputs.append(('previous', pathlib.Path(previous).resolve(), verify(previous, previous_md5)))
    output.parent.mkdir(parents=True, exist_ok=True)
    staging = pathlib.Path(tempfile.mkdtemp(prefix='.osm-review-', dir=output.parent))
    scripts = pathlib.Path(__file__).resolve().parent
    try:
        for role, pbf, metadata in inputs:
            subprocess.run(['python3', str(scripts / 'extract-osm-government.py'), str(pbf), '--output', str(staging / (role + '.json'))], check=True, capture_output=True, text=True)
            snapshot = json.loads((staging / (role + '.json')).read_text())
            if snapshot['inputSha256'] != metadata['sha256']:
                raise ValueError('Input changed during extraction')
        command = ['node', str(scripts / 'compare-osm-government.mjs'), str(staging / 'current.json'), str(staging / 'comparison.json')]
        if previous:
            command.append(str(staging / 'previous.json'))
        subprocess.run(command, check=True, capture_output=True, text=True)
        comparison = json.loads((staging / 'comparison.json').read_text())
        files = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(staging.iterdir())}
        manifest = {'schemaVersion': 1, 'source': comparison['source'], 'license': comparison['license'], 'attribution': comparison['attribution'], 'comparisonKey': comparison['comparisonKey'], 'summary': comparison['summary'], 'inputs': {role: metadata for role, _, metadata in inputs}, 'files': files, 'warning': 'Internal community-source review only, not official verification or Rafeeq import. MD5 validates agreement with the provided checksum file, not authenticity of its publisher. No fetch, upload, scheduler, matching or publication.'}
        (staging / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
        staging.rename(output)
        return manifest
    finally:
        if staging.exists():
            shutil.rmtree(staging)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--current', required=True)
    parser.add_argument('--current-md5', required=True)
    parser.add_argument('--previous')
    parser.add_argument('--previous-md5')
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    result = build(args.current, args.current_md5, args.output, args.previous, args.previous_md5)
    print(json.dumps({'summary': result['summary'], 'output': str(pathlib.Path(args.output).resolve())}))

if __name__ == '__main__':
    main()
