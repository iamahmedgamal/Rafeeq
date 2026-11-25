import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// Offline execution contracts run separately with Python and pyosmium. Hosting npm test must remain Node-only.
test('offline source pipeline keeps checksum, no-overwrite and atomic cleanup boundaries',()=>{
 const source=fs.readFileSync(new URL('../scripts/data/build-osm-review.py',import.meta.url),'utf8')
 assert.match(source,/match\[2\] != pbf.name/)
 assert.match(source,/md5.hexdigest\(\) != match\[1\].lower\(\)/)
 assert.match(source,/if output.exists\(\):/)
 assert.match(source,/staging.rename\(output\)/)
 assert.match(source,/shutil.rmtree\(staging\)/)
 assert.match(source,/snapshot\['inputSha256'\] != metadata\['sha256'\]/)
 assert.doesNotMatch(source,/urllib|requests\.get|shell=True/)
})
