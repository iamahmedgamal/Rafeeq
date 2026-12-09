import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

// 9 ديسمبر 2026: شغل الـlying-success — «حيث مفيش تأكيد، قول في سطر واحد بدل ما تسيب المستخدم مش عارف».
// زرارين في شاشة الإشعارات (معاينة الأذان ونغمة رفيق) بيحطّوا جملة في testMsg لما الصوت ميشتغلش،
// والجملة دي مكانت بتترندر خالص: المستخدم بيضغط «اسمع» ومش عارف ليه مفيش صوت. التست بيثبّت إن الحالة
// اللي بتتكتب ليها شاشة، مش إنها بتتكتب وخلاص.
test('رسالة معاينة الصوت في شاشة الإشعارات بتتعرض على الشاشة', () => {
  assert.ok(/setTestMsg\(/.test(app), 'مفيش حاجة بتكتب الرسالة')
  assert.ok(/\{testMsg&&/.test(app), 'الرسالة بتتكتب ومفيش حاجة بتعرضها')
  assert.ok(/role="status"/.test(app), 'السطر مش معلّم كحالة للقارئ الصوتي')
})
