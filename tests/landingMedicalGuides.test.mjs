import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { prunePlayPublic } from '../scripts/play-public-boundary.mjs'
import { PLAY_MEDICAL_IDS } from '../src/utils/playContent.js'

// A stand-in for a built site: the six medical guides, one civil page, the hub list and the sitemap.
function site() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-landing-guides-'))
  const write = (rel, body) => { const target = path.join(out, rel); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, body) }
  for (const page of ['privacy', 'delete-account', 'official-sources']) { write(page + '.html', 'full'); write(page + '-play.html', 'play') }
  const ids = [...PLAY_MEDICAL_IDS, 'id-card']
  for (const id of ids) write('services/' + id + '/index.html', 'page:' + id)
  write('services/index.html', '<ul>' + ids.map(id => `<li><a href="/services/${id}/">${id}</a></li>`).join('') + '</ul>')
  write('sitemap.xml', ids.map(id => `<url><loc>https://rafeeq-eg.pages.dev/services/${id}/</loc></url>`).join('\n'))
  write('landing/screens/family.webp', 'photo')
  write('manifest.json', JSON.stringify({ description: 'full' }))
  return out
}

test('the website keeps the six medical government guides, their hub links and their sitemap lines', () => {
  const out = site()
  try {
    prunePlayPublic(out, { dropMedicalGuides: false })
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
    const hub = fs.readFileSync(path.join(out, 'services/index.html'), 'utf8')
    for (const id of PLAY_MEDICAL_IDS) {
      assert.ok(fs.existsSync(path.join(out, 'services', id, 'index.html')), 'landing dropped the page for ' + id)
      assert.ok(sitemap.includes(`/services/${id}/`), 'landing sitemap dropped ' + id)
      assert.ok(hub.includes(`/services/${id}/`), 'landing services hub dropped ' + id)
    }
    // The rest of the Play boundary still applies to the landing build.
    assert.ok(!fs.existsSync(path.join(out, 'landing/screens/family.webp')), 'landing kept the family art')
    // Ahmed, 8 Dec: the site shows the full policy on /privacy. The Play wording keeps its own file for the store
    // link and is never written over the page a reader lands on.
    assert.equal(fs.readFileSync(path.join(out, 'privacy.html'), 'utf8'), 'full')
    assert.equal(fs.readFileSync(path.join(out, 'privacy-play.html'), 'utf8'), 'play')
    assert.match(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'), /مستقل/)
  } finally {
    fs.rmSync(out, { recursive: true, force: true })
  }
})

test('the Play artifact still drops the six medical guides', () => {
  const out = site()
  try {
    prunePlayPublic(out)
    const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
    const hub = fs.readFileSync(path.join(out, 'services/index.html'), 'utf8')
    for (const id of PLAY_MEDICAL_IDS) {
      assert.ok(!fs.existsSync(path.join(out, 'services', id)), 'Play build kept ' + id)
      assert.ok(!sitemap.includes(`/services/${id}/`), 'Play sitemap kept ' + id)
      assert.ok(!hub.includes(`/services/${id}/`), 'Play services hub kept ' + id)
    }
    assert.ok(fs.existsSync(path.join(out, 'services/id-card/index.html')))
  } finally {
    fs.rmSync(out, { recursive: true, force: true })
  }
})

test('the landing build is the one that asks for the medical guides to stay', () => {
  const vite = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.match(vite, /if\(playBuild\)prunePlayPublic\(playOut\);else if\(landingOnly\)prunePlayPublic\(playOut,\{dropMedicalGuides:false\}\)/)
})
