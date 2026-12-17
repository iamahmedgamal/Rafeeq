import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// 9 ديسمبر 2026: مسح الحالة الميتة. Admin.jsx كان فيه بحث مستخدمين (dbQ/dbNeedle/mergedUsersMap/dbMatches)
// ومفيش أي input بيربط setDbQ، فالبحث عمره ما اشتغل. البحث الحقيقي في src/admin/AdminUsers.jsx:104.
// التست بيثبّت إن النسخة الميتة متترجعش، وإن البحث الشغّال لسه مكانه.
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const admin = fs.readFileSync(path.join(root, 'src/Admin.jsx'), 'utf8')
const adminUsers = fs.readFileSync(path.join(root, 'src/admin/AdminUsers.jsx'), 'utf8')

test('مفيش بحث مستخدمين تاني في Admin.jsx من غير input، والبحث الشغّال باقي', () => {
  for (const dead of ['const [dbQ,setDbQ]', 'const dbNeedle=', 'const dbMatches=', 'const mergedUsersMap=']) {
    assert.ok(!admin.includes(dead), `${dead} رجع تاني لـ Admin.jsx وهو مش مربوط بأي input`)
  }
  assert.ok(!admin.includes('setDbQ('), 'setDbQ لسه بيتنده في مكان')
  // 2026-12-12: the box now says what it searches. It still searches only the loaded rows, so the accessible name says
  // «المحمّلة» instead of claiming the whole user base. The assertion is about the working search surviving, not the label.
  assert.ok(adminUsers.includes("aria-label={at('بحث في السجلات المحمّلة')}"), 'بحث المستخدمين الشغّال اتشال')
  assert.ok(adminUsers.includes('value={q}'), 'خانة البحث في AdminUsers مش مربوطة بالحالة')
})
