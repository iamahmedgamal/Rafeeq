import test from 'node:test'
import assert from 'node:assert/strict'
import { submissionChannel, channelLabel, UNSETTLED_LINE } from '../src/utils/submissionChannel.js'

test('an explicit online sentence is the only thing that earns أونلاين', () => {
  assert.equal(submissionChannel({ online: 'أونلاين: طلب صحيفة مميكنة من مصر الرقمية بشروطه.' }).online, true)
  assert.equal(submissionChannel({ online: 'تحرير توكيل بيع مركبة: طلب أونلاين + حضور للتوقيع/التوثيق' }).online, true)
  assert.equal(submissionChannel({ online: 'وخدمة تسجيل أسرة تأمينية جديدة على مصر الرقمية في المحافظات المفعّل بها النظام.' }).online, true)
})
test('a doubt or denial about the online route never counts as online', () => {
  const doubt = submissionChannel({ online: 'لم نثبت طلب إصدار أو تجديد قيادة كامل أونلاين.' })
  assert.equal(doubt.online, false)
  assert.equal(doubt.unsettled, true)
  const denied = submissionChannel({ online: 'صفحة الأسئلة الشائعة تقول إن تغيير بيانات البطاقة لا يتم من خلال موقعها.' })
  assert.equal(denied.online, false)
  assert.equal(denied.unsettled, true)
  const untested = submissionChannel({ online: 'تجديد المنتهي: قائمة مركز خدمات مصر؛ طلب التجديد أونلاين لم يُختبر.' })
  assert.equal(untested.online, false)
  assert.equal(untested.unsettled, true)
})
test('an in-person only sentence is حضوري with nothing left unsettled', () => {
  const c = submissionChannel({ online: 'أول إصدار: حضور للتصوير، مع مستندات حالتك.' })
  assert.deepEqual([c.online, c.unsettled], [false, false])
  assert.equal(channelLabel(c), 'حضوري')
})
test('the variant text wins over the service text, even when the variant carries an empty one', () => {
  const service = { online: 'بوابة مرور مصر أونلاين بشروط.' }
  assert.equal(submissionChannel(service, { online: '' }).online, false)
  assert.equal(submissionChannel(service, { online: '' }).unsettled, true)
  assert.equal(submissionChannel(service, { online: 'بدل فاقد أونلاين على مصر الرقمية.' }).online, true)
  assert.equal(submissionChannel(service, {}).online, true)
})
test('a missing channel text is unsettled and asks for the office', () => {
  const c = submissionChannel({ online: '' })
  assert.equal(c.online, false)
  assert.equal(c.unsettled, true)
  assert.match(UNSETTLED_LINE, /تروح المكتب/)
})
