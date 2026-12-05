import test from 'node:test'
import assert from 'node:assert/strict'
import { CHART_W, chartText, fittedLabels, labelBox, lineGeometry, tickIndices } from '../src/admin/chartGeometry.js'

test('an empty series is empty, not a flat line at zero', () => {
  for (const input of [[], null, undefined, [{}], [{ x: '2026-12-02', y: null }], [{ x: '2026-12-02', y: NaN }]]) {
    const g = lineGeometry(input)
    assert.equal(g.empty, true)
    assert.equal(g.points, '')
    assert.deepEqual(g.dots, [])
    assert.deepEqual(g.ticks, [])
  }
})

test('a series of real zeros is drawn on the baseline, not treated as empty', () => {
  const g = lineGeometry([{ x: '2026-12-02', y: 0 }, { x: '2026-12-03', y: 0 }])
  assert.equal(g.empty, false)
  assert.equal(g.max, 1)
  assert.equal(g.dots.length, 2)
  for (const d of g.dots) assert.equal(d.y, g.height - g.padB)
})

test('the peak sits at the top of the plot and the spacing is even', () => {
  const data = [{ x: '2026-12-02', y: 4 }, { x: '2026-12-03', y: 8 }, { x: '2026-12-04', y: 2 }]
  const g = lineGeometry(data)
  assert.equal(g.max, 8)
  assert.equal(g.dots[1].y, g.padT)
  assert.ok(Math.abs((g.dots[1].x - g.dots[0].x) - (g.dots[2].x - g.dots[1].x)) < 0.01)
  assert.ok(g.dots[0].x >= g.padL)
  assert.ok(g.dots[g.dots.length - 1].x <= CHART_W - g.padX + 0.01)
})

test('a single point is centred rather than collapsed to the left edge', () => {
  const g = lineGeometry([{ x: '2026-12-02', y: 3 }])
  assert.equal(g.dots.length, 1)
  assert.ok(g.dots[0].x > g.padL)
  assert.ok(g.points.length > 0)
})

test('rows without a finite y are dropped instead of becoming zero', () => {
  const g = lineGeometry([
    { x: '2026-12-02', y: 5 },
    { x: '2026-12-03', y: undefined },
    { x: '2026-12-04', y: 7 },
  ])
  assert.equal(g.dots.length, 2)
  assert.deepEqual(g.dots.map(d => d.value), [5, 7])
})

test('tick indices stay under the cap and always include the last day', () => {
  assert.deepEqual(tickIndices(0), [])
  assert.deepEqual(tickIndices(3), [0, 1, 2])
  const t = tickIndices(30)
  assert.ok(t.length <= 7)
  assert.equal(t[t.length - 1], 29)
  assert.equal(tickIndices(1)[0], 0)
})

test('the first and last date label are pulled back inside the viewBox', () => {
  const data = Array.from({ length: 30 }, (_, i) => ({ x: `2026-12-${String(i + 1).padStart(2, '0')}`, y: 1 }))
  const g = lineGeometry(data, { width: 296 })
  const half = g.text.labelW / 2
  for (const d of [g.dots[0], g.dots[g.dots.length - 1]]) {
    assert.ok(d.labelX - half >= 0, 'label does not run off the left edge')
    assert.ok(d.labelX + half <= CHART_W - g.padX + 0.01, 'label does not run off the right edge')
  }
  assert.ok(g.dots[0].labelX > g.dots[0].x, 'the first label moves inward')
  assert.ok(g.dots[29].labelX < g.dots[29].x, 'the last label moves inward')
})

test('labels are sized for the rendered width, not for the viewBox', () => {
  const phone = chartText(296, { tickLabels: ['0', '105', '210'] })
  const wide = chartText(608, { tickLabels: ['0', '105', '210'] })
  assert.ok(Math.abs(phone.fontSize * 296 / CHART_W - 12) < 0.1)
  assert.ok(Math.abs(wide.fontSize * 608 / CHART_W - 12) < 0.1)
  assert.ok(phone.fontSize > wide.fontSize)
  assert.ok(phone.padL > wide.padL)
  assert.ok(phone.padB > wide.padB)
})

test('the geometry carries the label size and keeps every dot inside the plot', () => {
  const data = Array.from({ length: 30 }, (_, i) => ({ x: `2026-12-${String(i + 1).padStart(2, '0')}`, y: i === 26 ? 210 : 0 }))
  for (const width of [296, 608]) {
    const g = lineGeometry(data, { width })
    assert.equal(g.fontSize > 0, true)
    assert.ok(Math.abs(g.fontSize * width / CHART_W - 12) < 0.1)
    for (const d of g.dots) {
      assert.ok(d.x >= g.padL - 0.01 && d.x <= CHART_W - g.padX + 0.01)
      assert.ok(d.y >= g.padT - 0.01 && d.y <= g.height - g.padB + 0.01)
    }
  }
})

test('date labels that would collide are dropped, and the last day is kept', () => {
  const data = Array.from({ length: 30 }, (_, i) => ({ x: `2026-11-${String(i + 1).padStart(2, '0')}`, y: i }))
  const g = lineGeometry(data, { width: 296 })
  const width = g.text.labelW
  const kept = fittedLabels(g.dots, { labelWidth: width })
  assert.ok(kept.includes(29), 'the last day is always labelled')
  assert.ok(kept.length >= 3 && kept.length <= 7)
  for (let k = 1; k < kept.length; k++) {
    const [, prevRight] = labelBox(g.dots[kept[k - 1]], width)
    const [left] = labelBox(g.dots[kept[k]], width)
    assert.ok(left >= prevRight, `labels ${kept[k - 1]} and ${kept[k]} do not overlap`)
  }
})

test('the plot keeps headroom for the top tick label at every width', () => {
  for (const width of [296, 608, 1200]) {
    const g = lineGeometry([{ x: '2026-12-02', y: 0 }, { x: '2026-12-03', y: 210 }], { width })
    assert.ok(g.padT >= g.fontSize * 0.85)
    assert.ok(g.dots[1].y - g.fontSize * 0.8 >= -0.01)
  }
})
