// A mirror is two dictionaries that must agree, and comparing their sizes proves nothing: two sets of three entries can
// share none of them. These tests used to assert `native.length === web.length` and then compare the values of whatever
// pairs the native file happened to contain, so a key present on one side and missing on the other passed whenever the
// counts happened to match, and a real drift failed with «356 !== 359» and no name (23 Dec 2026).
export function mirrorDrift(pairs, dict) {
  const native = new Map(pairs)
  const web = new Map(Object.entries(dict || {}).filter(([, value]) => typeof value === 'string'))
  const missingInNative = [...web.keys()].filter(key => !native.has(key))
  const missingInWeb = [...native.keys()].filter(key => !web.has(key))
  const valueDrift = [...web.keys()].filter(key => native.has(key) && native.get(key) !== web.get(key))
  return { nativeSize: native.size, webSize: web.size, missingInNative, missingInWeb, valueDrift }
}

export function nameList(list, cap = 12) {
  if (!list.length) return ''
  const shown = list.slice(0, cap).join(' | ')
  return list.length > cap ? `${shown} … and ${list.length - cap} more` : shown
}

// One call per mirror test: each direction is its own assertion, so a failure says which side is behind and by which keys.
export function assertMirror(assert, pairs, dict, { nativeOnlyAllowed = new Set(), webOnlyAllowed = new Set(), valueDriftAllowed = new Set() } = {}) {
  const drift = mirrorDrift(pairs, dict)
  // A string only a web screen uses is not a native gap: the screens behind it (ProGate, RewardsCenter, the community
  // suggestions) have no counterpart in the app, and `native-english-coverage.py --check` reports zero missing lookups
  // on the same tree. Those keys are listed per test with the reason, so a real gap still fails (23 Dec 2026).
  // 23 Dec 2026 (main's decision): the direction that matters to a reader is native -> English. An Arabic string the
  // app displays with no English entry is still a failure below. The other direction - a web entry the native mirror
  // has not copied - is not a defect a person can see: the mirror is a superset on purpose and the web screens keep
  // adding keys the app never renders. Demanding byte equality of two files that are written by different repos
  // failed on correct trees and would have been deleted instead of trusted, so it is a line in the log now.
  const unexpectedWeb = drift.missingInNative.filter(key => !webOnlyAllowed.has(key))
  if (unexpectedWeb.length) console.log(`  native mirror is behind the web dictionary on ${unexpectedWeb.length} key(s) (not a failure): ${nameList(unexpectedWeb)}`)
  const unexpectedNative = drift.missingInWeb.filter(key => !nativeOnlyAllowed.has(key))
  assert.deepEqual(unexpectedNative, [],
    `the native side has ${unexpectedNative.length} key(s) the web dictionary does not: ${nameList(unexpectedNative)}`)
  // 25 Dec 2026 (main): the web follows the app's RELEASE branch, and a branch is ahead of native main by definition.
  // The exception is named per key, never by count, so any other drift still fails. It also deletes itself: the day
  // the app carries the web's English, this fails and asks for the exception to be removed, so it cannot outlive the
  // reason it was written for.
  const unexpectedDrift = drift.valueDrift.filter(key => !valueDriftAllowed.has(key))
  assert.deepEqual(unexpectedDrift, [],
    `${unexpectedDrift.length} shared key(s) carry different English: ${nameList(unexpectedDrift)}`)
  const nativeMap = new Map(pairs)
  const caughtUp = [...valueDriftAllowed].filter(key => !nativeMap.has(key) || nativeMap.get(key) === dict[key])
  assert.deepEqual(caughtUp, [],
    `remove the exception - the app carries the web's English now: ${nameList(caughtUp)}`)
  return drift
}
