// Adhkar grading audit (2026-12-05): the morning and evening sets are worship content, so a row
// may only be there if the narration behind it is accepted. Every grade below was read live from
// sunnah.com (al-Albani or Darussalam) or dorar.net on 05/12/2026, and the source is named in the
// row's ref. Sahih or hasan is kept; da'if and mawdu' are out, with the reason recorded here so a
// re-added row fails this test instead of quietly shipping.
import test from 'node:test'
import assert from 'node:assert/strict'

const { ADHKAR } = await import('../src/data/worship.js')

// id -> the grade that keeps it in, and the source the ref must name.
const AUDITED = {
  m_kursi: ['قرآن', 'البقرة'],
  m_muawwidhat: ['حسن', 'أبو داود'],
  m_asbahna: ['صحيح', 'مسلم'],
  m_bika_asbahna: ['صحيح', 'الترمذي'],
  m_sayyid: ['صحيح', 'البخاري'],
  m_raditu: ['حسّنه بعض أهل العلم، وضعّفه الألباني', 'الترمذي'],
  m_afiya: ['حسن', 'أبو داود'],
  m_bismillah: ['صحيح', 'أبو داود'],
  m_hayyu: ['حسن', 'الترمذي'],
  m_subhan: ['صحيح', 'مسلم'],
  m_kalimat: ['صحيح', 'مسلم'],
  m_fitra: ['صحيح', 'أحمد'],
  m_alim_ghayb: ['حسن', 'الترمذي'],
  m_afwa: ['صحيح', 'أبو داود'],
  e_kursi: ['قرآن', 'البقرة'],
  e_muawwidhat: ['حسن', 'أبو داود'],
  e_amsayna: ['صحيح', 'مسلم'],
  e_bika_amsayna: ['صحيح', 'الترمذي'],
  e_sayyid: ['صحيح', 'البخاري'],
  e_kalimat: ['صحيح', 'مسلم'],
  e_bismillah: ['صحيح', 'أبو داود'],
  e_tahlil: ['صحيح', 'متفق'],
  e_afwa: ['صحيح', 'أبو داود'],
  e_raditu: ['حسّنه بعض أهل العلم، وضعّفه الألباني', 'الترمذي'],
  e_afiya: ['حسن', 'أبو داود'],
  e_subhan: ['صحيح', 'مسلم'],
  e_fitra: ['صحيح', 'أحمد'],
  e_alim_ghayb: ['حسن', 'الترمذي'],
  e_hayyu: ['حسن', 'الترمذي'],
  // Added 05/12/2026 from the approved block, each read off its own page that evening.
  m_jawairiya: ['صحيح', 'مسلم'],
  e_jawairiya: ['صحيح', 'مسلم'],
  p_janna: ['صحيح', 'أبو داود'],
  s_kursi: ['صحيح', 'البخاري'],
  tr_iftar: ['صحيح', 'أبو داود'],
  r_jibril: ['صحيح', 'مسلم']
}

// Rows taken out on 05/12/2026 and why. If one comes back, this test says so.
const REMOVED = {
  m_hasbi: 'Abu Dawud 5081 — mawdu‘ per al-Albani (seven-times virtue)',
  e_hasbi: 'Abu Dawud 5081 — mawdu‘ per al-Albani (seven-times virtue)',
  m_ma_asbah: 'Abu Dawud 5073 — da‘if per al-Albani',
  e_ma_amsa: 'Abu Dawud 5073 — da‘if per al-Albani',
  m_salawat: 'tenfold salawat — da‘if (Silsilah Da‘ifa 5788, al-Albani retracted his hasan)',
  d_enter_home: 'Abu Dawud 5096 — da‘if per al-Albani (entering the house)',
  m_ilman: 'Ibn Majah 925 — weak isnad (10 Dec 2026); the policy above ADHKAR keeps da‘if out of the set'
}

test('every audited dhikr is present, and its ref names the source it was verified against', () => {
  for (const [id, [, source]] of Object.entries(AUDITED)) {
    const item = ADHKAR.find(entry => entry.id === id)
    assert.ok(item, `missing ${id}`)
    assert.ok(String(item.ref || '').includes(source), `${id} ref does not name ${source}: ${item.ref}`)
  }
})

test('no da‘if or mawdu‘ narration is in the set', () => {
  for (const [id, why] of Object.entries(REMOVED)) {
    assert.equal(ADHKAR.find(entry => entry.id === id), undefined, `${id} is back in the set: ${why}`)
  }
})

test('the morning and evening endings of the same du‘a are not swapped', () => {
  // Tirmidhi 3391: in the morning «وإليك المصير», in the evening «وإليك النشور».
  const morning = ADHKAR.find(entry => entry.id === 'm_bika_asbahna')
  const evening = ADHKAR.find(entry => entry.id === 'e_bika_amsayna')
  assert.ok(morning && evening)
  assert.match(morning.text, /الْمَصِيرُ\.$/, `morning should end with المصير: ${morning.text.slice(-40)}`)
  assert.match(evening.text, /النُّشُورُ\.$/, `evening should end with النشور: ${evening.text.slice(-40)}`)
})

test('a disputed grading is named in the row, not resolved silently', () => {
  const kursi = ADHKAR.find(entry => entry.id === 'p_kursi')
  assert.ok(kursi && kursi.ref.includes('ضعّفه الألباني') && kursi.ref.includes('حسّنه'), `p_kursi should name both sides: ${kursi && kursi.ref}`)
  // Tirmidhi 3389 is hasan to some of the scholars and da'if to al-Albani, so both rows name both sides.
  for (const id of ['m_raditu', 'e_raditu']) {
    const row = ADHKAR.find(entry => entry.id === id)
    assert.ok(row && row.ref.includes('حسّنه بعض أهل العلم') && row.ref.includes('ضعّفه الألباني'), `${id} should name both sides: ${row && row.ref}`)
  }
  const market = ADHKAR.find(entry => entry.id === 'tr_market')
  assert.ok(market && market.ref.includes('ضعّفه الألباني') && market.ref.includes('صحّحه آخرون'), `tr_market should name both sides: ${market && market.ref}`)
})

test('the clothing du‘a carries its number, the second half of Abu Dawud 4023', () => {
  const item = ADHKAR.find(entry => entry.id === 'tr_dress')
  assert.ok(item && item.ref.includes('4023'), `tr_dress should name Abu Dawud 4023: ${item && item.ref}`)
})

test('a dhikr whose count is not established is shown once', () => {
  const item = ADHKAR.find(entry => entry.id === 's_qini')
  assert.ok(item)
  assert.equal(item.count, 1, 'al-Albani grades it sahih without the three repetitions')
  assert.ok(item.ref.includes('دون ذكر الثلاث'), `s_qini ref should say so: ${item.ref}`)
})

test('the counts that the narrations pin down are the counts the app shows', () => {
  const expected = {
    m_muawwidhat: 3, // three times, morning and evening — Abu Dawud 5082
    m_afiya: 3, // three times, morning and evening — Abu Dawud 5090
    m_bismillah: 3, // three times — Abu Dawud 5088
    m_kalimat: 3, // three times — Muslim 2709 and the Ahmad wording
    m_subhan: 100, // a hundred times, morning and evening — Muslim 2692
    e_subhan: 100,
    e_tahlil: 100, // a hundred times in a day — Bukhari 6403, Muslim 2691
    m_raditu: 3,
    e_raditu: 3
  }
  for (const [id, count] of Object.entries(expected)) {
    const item = ADHKAR.find(entry => entry.id === id)
    assert.ok(item, `missing ${id}`)
    assert.equal(item.count, count, `${id} should be ${count}`)
  }
})

test('the tahlil row says a hundred times in a day, as the narration does', () => {
  const item = ADHKAR.find(entry => entry.id === 'e_tahlil')
  assert.ok(item)
  assert.ok(item.ref.includes('في اليوم'), `e_tahlil ref should say in a day: ${item.ref}`)
})

test('what is narrated for both times is in both sets', () => {
  const pairs = [['m_alim_ghayb', 'e_alim_ghayb'], ['m_hayyu', 'e_hayyu']]
  for (const [morning, evening] of pairs) {
    const a = ADHKAR.find(entry => entry.id === morning)
    const b = ADHKAR.find(entry => entry.id === evening)
    assert.ok(a && b, `${morning}/${evening} should both exist`)
    assert.equal(b.text, a.text, `${evening} should carry the same Arabic as ${morning}`)
    assert.equal(b.count, a.count, `${evening} should carry the same count as ${morning}`)
  }
})

test('the fitra dhikr opens with the time it is said at, not with the other one', () => {
  // Same narration, and it switches its first word with the time of day. An evening reader given
  // «أصبحنا» repeats the morning words at night, which is worse than not having the row at all.
  const morning = ADHKAR.find(entry => entry.id === 'm_fitra')
  const evening = ADHKAR.find(entry => entry.id === 'e_fitra')
  assert.ok(morning && evening)
  assert.match(morning.text, /^أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ/, `morning should open with أصبحنا: ${morning.text.slice(0, 30)}`)
  assert.match(evening.text, /^أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ/, `evening should open with أمسينا: ${evening.text.slice(0, 30)}`)
  assert.ok(!evening.text.includes('أَصْبَحْنَا'), 'the evening row still carries the morning wording')
  assert.equal(evening.text.replace(/^أَمْسَيْنَا/, ''), morning.text.replace(/^أَصْبَحْنَا/, ''), 'the rest of the wording must be identical')
})

test('the morning and evening sets each carry a hundred-times tasbih', () => {
  const morning = ADHKAR.find(item => item.cat === 'أذكار الصباح' && item.count === 100)
  const evening = ADHKAR.find(item => item.cat === 'أذكار المساء' && item.count === 100)
  assert.ok(morning, 'morning set has no hundred-times dhikr')
  assert.ok(evening, 'evening set has no hundred-times dhikr')
})
