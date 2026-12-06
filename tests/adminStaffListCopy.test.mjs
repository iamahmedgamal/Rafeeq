import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const staff = fs.readFileSync(new URL('../src/admin/AdminStaff.jsx', import.meta.url), 'utf8')

// The list said «مفيش مشرفين مسجلين لسه» to the person signed in as an admin, because owner access
// comes from the email and never appears in the admins collection this list pages through.
test('the empty staff list says what it covers instead of claiming no admins exist', () => {
  assert.ok(!staff.includes('مفيش مشرفين مسجلين لسه'), 'the false empty state is gone')
  assert.ok(staff.includes('مفيش سجلات صلاحيات مضافة من الشاشة دي'), 'it says the list is empty of records added here')
  assert.ok(staff.includes('حساب المالك مش في القائمة دي'), 'and names the account it cannot show')
  assert.ok(staff.includes('وصوله بالبريد مش بسجل مشرف'), 'and why')
})
