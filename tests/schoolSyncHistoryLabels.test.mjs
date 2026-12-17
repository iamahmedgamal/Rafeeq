// The school sync history and its restore confirmation report counts and moments. A dash in a count slot reads as
// zero, and an empty slot where a date belongs says nothing, so both name their state now.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const screen = fs.readFileSync(new URL('../src/admin/AdminSchools.jsx', import.meta.url), 'utf8')

test('no count is printed as a dash', () => {
  assert.ok(!screen.includes("??'—'"))
  assert.ok(!screen.includes("?? '—'"))
})

test('the sync summary names a count the record does not carry', () => {
  assert.ok(screen.includes("const countLabel=(label,value)=>at('{label}: {value}',{label:at(label),value:Number.isFinite(value)?value:at('مش مسجّل')})"))
  assert.ok(screen.includes("countLabel('قبل',entry.beforeCount)"))
  assert.ok(screen.includes("countLabel('بعد',entry.afterCount)"))
})

test('a missing sync moment is named instead of printed as an id or left blank', () => {
  assert.ok(screen.includes("const syncAt=entry=>(entry.at&&arDateTime(new Date(entry.at),{lang}))||at('وقت المزامنة مش مسجّل')"))
  assert.ok(!screen.includes('{entry.at?arDateTime(new Date(entry.at)):entry.id}'))
})

test('the restore confirmation states both counts before the admin confirms', () => {
  // 2026-12-09 text correction: the restore now writes one document per school and never deletes, so the
  // confirmation says "في اللقطة" for the snapshot count instead of calling it the whole list. The intent of the
  // guard is unchanged: both numbers are stated before the admin confirms.
  assert.ok(screen.includes("Number.isFinite(restoreReview.entry.beforeCount)?at('{n} مدرسة في اللقطة',{n:restoreReview.entry.beforeCount}):at('عددها مش مسجّل')"))
  assert.ok(screen.includes("Number.isFinite(restoreReview.currentCount)?at('{n} مدرسة',{n:restoreReview.currentCount}):at('عدده مش مسجّل')"))
})
