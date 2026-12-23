// The questions and answers about Rafeeq, in one place (23 Dec 2026).
//
// The help page and the landing page's FAQ were two hand-kept copies, and they had drifted apart in tone: the help page
// asked «هل التطبيق مجاني؟» and answered «نعم، … مجانًا» in written Arabic, while the landing asked «رفيق مجاني؟» and
// answered «أيوه» in the Egyptian the app speaks everywhere else. One list, one tone: the landing picks the four it
// shows, the help page prints all of them, and neither can drift from the other again.
//
// Answers are plain text: the pages add their own links, so the same sentence reads the same in both places.
export const HELP_FAQ = Object.freeze([
  {
    id: 'free',
    q: 'رفيق مجاني؟',
    qEn: 'Is Rafeeq free?',
    a: 'أيوه، تحميل رفيق واستخدامه الأساسي مجانًا، ومن غير حساب.',
    aEn: 'Yes. Downloading Rafeeq and using its basic features are free, with no account needed.',
  },
  {
    id: 'account',
    q: 'لازم أعمل حساب؟',
    qEn: 'Do I need an account?',
    a: 'لأ، رفيق بيشتغل من غير حساب، والحساب اختياري.',
    aEn: 'No. Rafeeq works without an account; signing in is optional.',
  },
  {
    id: 'iphone',
    q: 'فيه نسخة آيفون؟',
    qEn: 'Is there an iPhone version?',
    a: 'لسه لأ. رفيق لأندرويد 7 أو أحدث.',
    aEn: 'Not yet. Rafeeq is for Android 7 or newer.',
  },
  {
    id: 'vault',
    q: 'صور الخزنة بتترفع على النت؟',
    qEn: 'Are vault documents uploaded to the internet?',
    a: 'لأ، صور مستنداتك بتفضل على جهازك، ومش بتترفع على خوادمنا إلا لو فعّلت النسخة السحابية المشفّرة بنفسك. النسخة دي اختيارية ومقفولة افتراضيًا، والتشفير مرتبط بتفعيل قفل الخزنة برقم سري؛ بعض الملفات القديمة غير المقفلة ممكن تكون محفوظة من غير تشفير.',
    aEn: 'No. Document photos stay on your device and are not uploaded to our servers unless you turn on the encrypted cloud copy yourself. That copy is optional and off by default, and encryption is tied to locking the vault with a PIN; some older unlocked files may be stored unencrypted.',
  },
  {
    id: 'wrong',
    q: 'أبلّغ عن معلومة غلط إزاي؟',
    qEn: 'How do I report wrong information?',
    a: 'من جوه التطبيق، من «تواصل معنا».',
    aEn: 'From inside the app, through Contact us.',
  },
  {
    id: 'gov',
    q: 'رفيق تطبيق حكومي؟',
    qEn: 'Is Rafeeq a government app?',
    a: 'لأ. رفيق تطبيق مصري مستقل ومش تابع لأي جهة حكومية. المصادر وتواريخ المراجعة بتظهر حيث تتوفر، وفيه بيانات لسه محتاجة تحقق، فاتأكد من المصدر الرسمي قبل أي إجراء.',
    aEn: 'No. Rafeeq is an independent Egyptian app and is not part of any government body. Sources and review dates appear where they are available, and some data still needs checking, so confirm with the official source before you act.',
  },
  {
    id: 'install',
    q: 'أنزّله إزاي على أندرويد؟',
    qEn: 'How do I install it on Android?',
    a: 'اضغط «حمّل التطبيق»، افتح الملف بعد ما يخلص، ولو الموبايل سألك اسمح بالتثبيت من المتصفح، وبعدين «تثبيت». التحديثات الجاية بتوصلك من جوه التطبيق.',
    aEn: 'Tap Download, open the file when it finishes, allow installs from your browser if your phone asks, then tap Install. Later updates arrive from inside the app.',
  },
  {
    id: 'offline',
    q: 'بيشتغل من غير نت؟',
    qEn: 'Does it work offline?',
    a: 'صفحات المصحف المحفوظة والخزنة متاحين من غير نت. المساعد الذكي وتحديث الأسعار محتاجين نت.',
    aEn: 'The saved Mushaf pages and the vault work offline. The assistant and price updates need a connection.',
  },
  {
    id: 'safe',
    q: 'بياناتي في أمان؟',
    qEn: 'Is my data safe?',
    a: 'صور الخزنة بتتحفظ على جهازك، ومش بتترفع على خوادمنا إلا لو فعّلت النسخة السحابية المشفّرة بنفسك. محادثات المساعد بتتحفظ، فمتكتبش فيها بيانات حساسة. تقدر تحذف حسابك من التطبيق، وسجلات المعاملات والتدقيق ليها استثناءات موضحة في سياسة الخصوصية.',
    aEn: 'Vault photos stay on your device and are not uploaded to our servers unless you turn on the encrypted cloud copy yourself. Assistant conversations are stored, so do not type anything sensitive into them. You can delete your account from the app; transaction and audit records have exceptions set out in the privacy policy.',
  },
])

// The four the landing shows, in the order it shows them.
export const LANDING_FAQ_IDS = Object.freeze(['free', 'gov', 'install', 'offline'])

export function helpFaqFor(lang = 'ar') {
  const en = lang === 'en'
  return HELP_FAQ.map(item => ({ id: item.id, q: en ? item.qEn : item.q, a: en ? item.aEn : item.a }))
}

export function landingFaqFor(lang = 'ar') {
  const en = lang === 'en'
  return LANDING_FAQ_IDS.map(id => {
    const item = HELP_FAQ.find(entry => entry.id === id)
    return { id, q: en ? item.qEn : item.q, a: en ? item.aEn : item.a }
  })
}
