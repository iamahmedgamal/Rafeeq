import test from 'node:test'
import assert from 'node:assert/strict'

// The adhan is a choice a person makes, and the choice has to mean the same thing everywhere: the picker shows it,
// the plan plays it, and the account carries it. What is pinned here is the rule behind each of those, not a screen.

const store = new Map()
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
}
globalThis.window = { Capacitor: { isNativePlatform: () => false }, dispatchEvent: () => {} }

const prefs = await import('../src/utils/notificationPrefs.js')

test('an update never switches an adhan on for anyone: the default stays the voice announcement', () => {
  store.clear()
  assert.equal(prefs.DEFAULT_NOTIF_PREFS.adhanSound, prefs.ADHAN_NONE)
  assert.equal(prefs.getNotifPrefs().adhanSound, prefs.ADHAN_NONE)
  assert.deepEqual(prefs.getNotifPrefs().adhanPerPrayer, {})
})

test('every recording in the catalogue is usable as a row', () => {
  const ids = new Set()
  for (const sound of prefs.ADHAN_SOUNDS) {
    assert.ok(sound.id && !ids.has(sound.id), `${sound.id} is unique`)
    ids.add(sound.id)
    assert.ok(sound.label && sound.labelEn, `${sound.id} has a label in both languages`)
    assert.ok(Number(sound.seconds) > 0, `${sound.id} says how long it is`)
    assert.ok(sound.file || (sound.url && sound.sha256), `${sound.id} is either bundled or downloadable and checked`)
  }
})

test('a Fajr recording is not offered for the other prayers', () => {
  const fajr = prefs.adhanSoundById('mishary_afasy_fajr')
  assert.equal(prefs.adhanSoundAppliesTo(fajr, 'Fajr'), true)
  for (const key of ['Dhuhr', 'Asr', 'Maghrib', 'Isha']) assert.equal(prefs.adhanSoundAppliesTo(fajr, key), false, key)
  const any = prefs.adhanSoundById('ahmed_al_imadi')
  for (const key of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) assert.equal(prefs.adhanSoundAppliesTo(any, key), true, key)
})

test('one choice for all, and a prayer can have its own', () => {
  const chosen = { adhanSound: 'ahmed_al_imadi', adhanPerPrayer: { Fajr: 'mishary_afasy_fajr' } }
  assert.equal(prefs.adhanSoundForPrayer(chosen, 'Fajr').id, 'mishary_afasy_fajr')
  assert.equal(prefs.adhanSoundForPrayer(chosen, 'Dhuhr').id, 'ahmed_al_imadi')
  // A Fajr recording set for every prayer applies only to Fajr, and the rest keep the voice announcement.
  const fajrOnly = { adhanSound: 'mishary_afasy_fajr', adhanPerPrayer: {} }
  assert.equal(prefs.adhanSoundForPrayer(fajrOnly, 'Fajr').id, 'mishary_afasy_fajr')
  assert.equal(prefs.adhanSoundForPrayer(fajrOnly, 'Asr'), null)
  assert.equal(prefs.adhanSoundForPrayer({ adhanSound: prefs.ADHAN_NONE }, 'Fajr'), null)
})

test('an id this build does not know is dropped, not kept and shown as nothing', () => {
  const cleaned = prefs.sanitizeAdhanChoice({ sound: 'gone_in_this_build', perPrayer: { Fajr: 'ahmed_al_imadi', Dhuhr: 'nope', Sunrise: 'ahmed_al_imadi' } })
  assert.equal(cleaned.sound, prefs.ADHAN_NONE)
  assert.deepEqual(cleaned.perPrayer, { Fajr: 'ahmed_al_imadi' })
  // A Fajr recording chosen for Dhuhr is not a valid per-prayer choice either.
  assert.deepEqual(prefs.sanitizeAdhanChoice({ perPrayer: { Dhuhr: 'mishary_afasy_fajr' } }).perPrayer, {})
})

test('the choice survives a reinstall: it lives in its own key and is read back into the prefs', () => {
  store.clear()
  const chosen = { ...prefs.getNotifPrefs(), adhanSound: 'ahmed_al_imadi', adhanPerPrayer: { Fajr: 'mishary_afasy_fajr' } }
  prefs.saveNotifPrefs(chosen)
  const stored = JSON.parse(store.get(prefs.ADHAN_CHOICE_KEY))
  assert.deepEqual(stored, { sound: 'ahmed_al_imadi', perPrayer: { Fajr: 'mishary_afasy_fajr' } })
  // Nothing else about notifications travels: the times, the quiet hours and the tones stay on the device.
  assert.deepEqual(Object.keys(stored).sort(), ['perPrayer', 'sound'])
  // A restore writes that key and nothing else; the next read of the prefs picks it up.
  store.delete('rfq_notif_prefs')
  assert.equal(prefs.getNotifPrefs().adhanSound, 'ahmed_al_imadi')
  assert.deepEqual(prefs.getNotifPrefs().adhanPerPrayer, { Fajr: 'mishary_afasy_fajr' })
})
