import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const script = fs.readFileSync(new URL('../scripts/publish-android-release.sh', import.meta.url), 'utf8')
const start = script.indexOf('official=false')
const end = script.indexOf('# Rafeeq only announces')
const loop = script.slice(start, end)

function run(publicBytesForAttempt) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'))
  const bin = path.join(dir, 'bin')
  fs.mkdirSync(bin)
  fs.mkdirSync(path.join(dir, 'scripts'))
  fs.writeFileSync(path.join(bin, 'sleep'), '#!/bin/sh\nexit 0\n', { mode: 0o755 })
  fs.writeFileSync(path.join(bin, 'curl'), '#!/bin/sh\ncase "$*" in *-w*url_effective*) echo "https://github.com/x/y/releases/tag/v9.9.9?token=SECRET";; esac\nexit 0\n', { mode: 0o755 })
  // Some build images (for example Vercel's) ship without diffutils, so provide a byte-compare stand-in only when cmp is missing.
  if (spawnSync('cmp', ['--version']).error) {
    fs.writeFileSync(path.join(bin, 'cmp'), `#!/bin/sh\n[ "$1" = "-s" ] && shift\nexec "${process.execPath}" -e "const f=require('fs');process.exit(f.readFileSync(process.argv[1]).equals(f.readFileSync(process.argv[2]))?0:1)" "$1" "$2"\n`, { mode: 0o755 })
  }
  fs.writeFileSync(path.join(dir, 'counter'), '0')
  fs.writeFileSync(path.join(dir, 'signed.apk'), 'signed-build')
  // Stand-in for scripts/read-public-android-apk.sh: serves whatever the public alias holds on this attempt.
  fs.writeFileSync(path.join(dir, 'scripts/read-public-android-apk.sh'),
    `#!/bin/bash\nn=$(cat ${dir}/counter); n=$((n+1)); echo $n > ${dir}/counter\nif [ "$n" -ge ${publicBytesForAttempt} ]; then printf 'signed-build' > "$1"; else printf 'old-build' > "$1"; fi\n`, { mode: 0o755 })
  const body = `set -u\nrepo=x/y\ntag=v9.9.9\nwork=${dir}\nasset=${dir}/signed.apk\n${loop}\necho OFFICIAL=$official\n`
  fs.writeFileSync(path.join(dir, 'run.sh'), body)
  const r = spawnSync('bash', ['run.sh'], { cwd: dir, env: { ...process.env, PATH: bin + ':' + process.env.PATH }, encoding: 'utf8' })
  return { ...r, out: r.stdout + r.stderr }
}

test('guard keeps failing while the public APK is not the signed build, for the full bounded window', () => {
  const r = run(999)
  assert.match(r.out, /Attempt 30\/30/)
  assert.doesNotMatch(r.out, /Attempt 31/)
  assert.equal(r.status, 1)
  assert.match(r.out, /does not match the signed build/)
})

test('guard accepts as soon as the public APK is byte-identical to the signed build', () => {
  const r = run(14)
  assert.equal(r.status, 0, r.out)
  assert.match(r.out, /OFFICIAL=true/)
  assert.match(r.out, /Attempt 14\/30/)
  assert.doesNotMatch(r.out, /Attempt 15/)
})

test('diagnostic output carries no query strings (signed URLs or tokens)', () => {
  const r = run(2)
  assert.doesNotMatch(r.out, /SECRET/)
})

test('all existing guards are still present in the publish script', () => {
  for (const needle of ['verify-apk-signer.sh', 'cmp "$asset" "$work/staged/rafeeq.apk"', 'cmp -s "$asset" "$work/official.apk"', 'Refusing to replace a published release', 'rollback', 'Public APK changed since the upgrade test']) {
    assert.ok(script.includes(needle), needle)
  }
})
