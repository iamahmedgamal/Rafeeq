// A small `expect` over node:assert, so these tests run under the repo's own runner (`node --test tests/*.test.mjs`)
// instead of needing a second test framework. Only the matchers these files use are here, on purpose: an unused
// matcher is a second way to say the same thing, and the assertions should read the same in every file.
import assert from 'node:assert/strict'

function matchers(actual, negated = false) {
  const check = (ok, message) => {
    if (negated ? ok : !ok) assert.fail(message)
  }
  return {
    toBe: expected => check(Object.is(actual, expected), `expected ${JSON.stringify(actual)} to be ${JSON.stringify(expected)}`),
    toEqual: expected => {
      let same = true
      try { assert.deepEqual(actual, expected) } catch { same = false }
      check(same, `expected ${JSON.stringify(actual)} to equal ${JSON.stringify(expected)}`)
    },
    toBeNull: () => check(actual === null, `expected ${JSON.stringify(actual)} to be null`),
    toBeDefined: () => check(actual !== undefined, 'expected a value, got undefined'),
    toBeUndefined: () => check(actual === undefined, `expected undefined, got ${JSON.stringify(actual)}`),
    toHaveLength: length => check(actual?.length === length, `expected length ${length}, got ${actual?.length}`),
    toContain: item => check(actual?.includes?.(item), `expected ${JSON.stringify(actual)} to contain ${JSON.stringify(item)}`),
    toHaveProperty: name => check(actual != null && name in Object(actual), `expected a property ${name}`),
    toMatchObject: expected => {
      const matches = value => Object.entries(expected).every(([key, want]) => {
        if (want && typeof want === 'object' && !Array.isArray(want)) return matches.call(null, value?.[key]) && true
        return Object.is(value?.[key], want)
      })
      check(matches(actual), `expected ${JSON.stringify(actual)} to match ${JSON.stringify(expected)}`)
    },
  }
}

export function expect(actual) {
  const positive = matchers(actual, false)
  return { ...positive, not: matchers(actual, true) }
}
