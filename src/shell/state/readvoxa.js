// ReadVoxa as it actually is on 26 Dec 2026, from the rawi-reader repository (README.md, docs/HANDOFF.md).
// The path (/readvoxa) comes from src/shell/apps.js, so a rename is one line there and one in the Pages middleware.
export default {
  repo: 'iamahmedgamal/rawi-reader',
  short: 'بيقرا الكتب والملفات بصوت',
  summary: 'بيفتح ملف PDF أو EPUB أو Word من على الموبايل ويقراه بصوت. القراءة بتحصل على الجهاز نفسه.',
  has: [
    ['الملفات', 'PDF و EPUB و Word والمقالات من لينك'],
    ['من غير نت', 'قراية الصور والملفات على الموبايل، من غير سيرفر'],
    ['التجربة', 'نسخ بتتثبّت على الموبايل بإيدنا'],
  ],
  missing: 'مش على المتجر، ومفيش مستخدمين لسه.',
  next: 'نسمع الصوت الطبيعي على موبايل حقيقي ونعتمده. بعدها ينزل على جوجل بلاي.',
  updated: '26 ديسمبر 2026',
}
