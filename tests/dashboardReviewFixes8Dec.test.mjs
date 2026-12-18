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
  assert.match(policy, /subtitle=\{at\('قيم الخادم للمكافآت الجديدة فقط\. تغييرها لا يحتاج تحديث التطبيق\.'\)\}/)
})

test('the note about what stopping the grants does not stop is open, not collapsed', () => {
  // 18 Dec 2026: the summary gained `flex min-h-11 items-center` with the 44px touch rule, so the
  // old class string stopped matching. The question is the same: the note is a details element that
  // starts open, and its summary is the «لو أوقفت المنح» line.
  assert.match(policy, /<details className="my-2 text-sm" open>/)
  assert.match(policy, /<summary className="[^"]*cursor-pointer[^"]*font-bold[^"]*">\{at\('لو أوقفت المنح'\)\}<\/summary>/)
})

test('the screen says whether what it shows is what the server has, and when that last changed', () => {
  assert.match(policy, /data-testid="answer-policy-state"/, 'there is a state line')
  assert.match(policy, /at\('منشور على الخادم: \{state\} · \{bonus\} نقطة',\{state:at\(source\.policy\.enabled\?'منح مفعل':'منح موقوف'\),bonus:source\.policy\.bonus\}\)/, 'it names the live value')
  assert.match(policy, /\{at\('· آخر تحديث'\)\} <bdi>\{versionPublishedAt\(source\.revision, lang\)\}<\/bdi>/, 'it dates the live value through the shared formatter')
  assert.match(policy, /مسودة على الجهاز، لسه مش منشورة\./, 'a changed draft is named as a draft')
  assert.match(policy, /مفيش سياسة مكافآت محفوظة على الخادم، والمسار القديم شغال زي ما هو\./, 'an unconfigured server is named too')
})

test('the fixed bonus rules read one rule per line', () => {
  const block = policy.slice(policy.indexOf('قواعد البونص الثابتة'), policy.indexOf('القواعد دي ثابتة في الإصدار ده.</li>'))
  assert.match(block, /<ul className="mt-2 list-disc space-y-1 pe-5">/, 'the rules are a list')
  assert.equal((block.match(/<li>/g) || []).length, 7, 'seven rules, seven lines')
})

test('the inherited site text is printed in both languages (Ahmed 2026-12-17: full English site)', () => {
  assert.equal(/المكتوب فوق/.test(admin), false, 'the note no longer points at something above it')
  assert.match(admin, /\{at\('الموروث:'\)\} «<bdi>\{arDefault\}<\/bdi>» \{at\('— ده اللي الزائر بيشوفه دلوقتي\.'\)\}/, 'the Arabic inherited value is shown')
  assert.match(admin, /الموروث بالإنجليزي/, 'the English inherited line is shown')
  assert.match(admin, /landingCopyDefault\(key,'en'\)/, 'the English inherited value is computed and shown')
  assert.match(admin, /key\+'En'/, 'English landing fields exist in site settings')
})

test('the landing section switches are a labelled group that says what a tick means', () => {
  assert.match(admin, /<fieldset className="mb-3" data-testid="landing-sections-toggle">\s*<legend className="mb-1 text-xs font-bold">\{at\(at\('اللي بيظهر للزوّار'\)\)\}<\/legend>/, 'the group has a legend')
  // 18 Dec: the sentence stayed in the dictionary while the screen stopped drawing it, which is the defect the owner
  // named; so this reads the rendered JSX in Admin.jsx, not the key. Muse's v3 also moved it under the legend.
  assert.match(admin, /<p className="mb-2 text-xs text-slate-500 dark:text-slate-400">\{at\('المعلّم بيظهر في صفحة الموقع، وغير المعلّم مخفي\. دي مش تنقّل بين أقسام\.'\)\}<\/p>/, 'the legend explains the tick on screen')
  assert.match(admin, /checked\?at\('ظاهر'\):at\('مخفي'\)/, 'each switch names its own state')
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
