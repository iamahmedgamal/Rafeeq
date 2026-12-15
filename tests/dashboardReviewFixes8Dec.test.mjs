import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const policy = readFileSync(new URL('../src/admin/BestAnswerPolicySettings.jsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

// A read pass on the deploy found the reward-policy screen promising a publish step it never named, hiding its
// warning about writes above the write path, showing a value with no state line, and printing seven fixed rules as
// one paragraph. The site tabs had an inherited value that lived only in a placeholder, four unlabelled checkboxes,
// and six link fields with no format hint.

test('the reward-policy subtitle does not promise an unnamed publish step', () => {
  assert.equal(/المسار المتوافق/.test(policy), false, 'the unnamed step is gone')
  assert.match(policy, /subtitle="قيم الخادم للمكافآت الجديدة فقط\. تغييرها لا يحتاج تحديث التطبيق\."/)
})

test('the note about what stopping the grants does not stop is open, not collapsed', () => {
  assert.match(policy, /<details className="my-2 text-sm" open><summary className="cursor-pointer font-bold">لو أوقفت المنح<\/summary>/)
})

test('the screen says whether what it shows is what the server has, and when that last changed', () => {
  assert.match(policy, /data-testid="answer-policy-state"/, 'there is a state line')
  assert.match(policy, /منشور على الخادم: \{source\.policy\.enabled\?'منح مفعل':'منح موقوف'\} · \{source\.policy\.bonus\} نقطة/, 'it names the live value')
  assert.match(policy, /آخر تحديث <bdi>\{versionPublishedAt\(source\.revision\)\}<\/bdi>/, 'it dates the live value through the shared formatter')
  assert.match(policy, /مسودة على الجهاز، لسه مش منشورة\./, 'a changed draft is named as a draft')
  assert.match(policy, /مفيش سياسة مكافآت محفوظة على الخادم، والمسار القديم شغال زي ما هو\./, 'an unconfigured server is named too')
})

test('the fixed bonus rules read one rule per line', () => {
  const block = policy.slice(policy.indexOf('قواعد البونص الثابتة'), policy.indexOf('القواعد دي ثابتة في الإصدار ده.</li>'))
  assert.match(block, /<ul className="mt-2 list-disc space-y-1 pe-5">/, 'the rules are a list')
  assert.equal((block.match(/<li>/g) || []).length, 7, 'seven rules, seven lines')
})

test('the inherited site text is printed, not left in a placeholder, and English is gone on purpose', () => {
  // Ahmed 2026-12-15: «الموقع عربي بس». The English inherited line and its
  // fields were removed from the dashboard on purpose; this asserts they stay
  // removed rather than quietly dropping the old expectation.
  assert.equal(/المكتوب فوق/.test(admin), false, 'the note no longer points at something above it')
  assert.match(admin, /الموروث: «<bdi>\{arDefault\}<\/bdi>» — ده اللي الزائر بيشوفه دلوقتي\./, 'the Arabic inherited value is shown')
  assert.equal(/الموروث بالإنجليزي/.test(admin), false, 'no English inherited line: Arabic only by decision')
  assert.equal(/enDefault/.test(admin), false, 'no English inherited value is computed or shown')
  assert.equal(/landingTitleEn/.test(admin), false, 'no English landing fields in site settings')
})

test('the landing section switches are a labelled group that says what a tick means', () => {
  assert.match(admin, /<fieldset className="mb-3" data-testid="landing-sections-toggle">\s*<legend className="mb-1 text-xs font-bold">اللي بيظهر للزوّار<\/legend>/, 'the group has a legend')
  assert.match(admin, /المعلّم بيظهر في صفحة الموقع، وغير المعلّم مخفي\. دي مش تنقّل بين أقسام\./, 'the legend explains the tick')
  assert.match(admin, /\{checked\?'ظاهر':'مخفي'\}/, 'each switch names its own state')
})

test('the link fields carry a format hint, and the invite message says what {CODE} is', () => {
  assert.match(admin, /كل الروابط لازم تبدأ بـ https:\/\/ · سيب أي خانة فاضية لو مش عايزها تظهر\./)
  assert.match(admin, /'رابط الدعوة',SHARE_SITE\]\].map\(\(\[value,setValue,label,placeholder\]\)=>/)
  assert.match(admin, /placeholder=\{placeholder\}/, 'each field shows its shape')
  assert.match(admin, /هو كود دعوة المستخدم، وبيتستبدل بكوده لما يبعت الدعوة\./, 'the code placeholder is explained')
})

test('a stored invite link on another host is called out without blocking the save', () => {
  assert.match(admin, /data-testid="share-host-warning"/, 'there is a warning')
  assert.match(admin, /const canonical=new URL\(SHARE_SITE\)\.hostname/, 'it compares against the site the build actually serves')
  assert.match(admin, /مش هيمنع الحفظ، والروابط اللي اتشاركت قبل كده بتفضل شغالة/, 'it says the save is not blocked and old links keep working')
})
