// ReadVoxa as it actually is on 15 Dec 2026, from the rawi-reader repository (README.md, docs/HANDOFF.md).
// The repo calls it ReadVoxa; that is the name this section carries, and the path (/readvoxa) comes from the same
// entry in src/shell/apps.js, so a rename is one line there and one line in the Pages middleware.
export default {
  summary: 'قارئ PDF و EPUB و DOCX بصوت طبيعي: يفتح ملف المستخدم نفسه، والتعرّف على النص والقراءة بيشتغلوا على الجهاز.',
  has: [
    { k: 'الملفات', v: 'PDF و EPUB و DOCX والمقالات، من ملفات المستخدم نفسه' },
    { k: 'التشغيل', v: 'OCR ومعالجة الملفات على الجهاز، من غير سيرفر' },
    { k: 'البناء', v: 'إصدارات محلية بتتثبّت على الموبايل للتجربة' },
  ],
  missing: 'مفيش نسخة على المتجر ولا مستخدمين، فمفيش لوحة بيانات.',
  next: 'الخطوة اللي واقف عليها: اعتماد الصوت الطبيعي على جهاز حقيقي، وبعدها النشر.',
  source: 'iamahmedgamal/rawi-reader · README.md · docs/HANDOFF.md',
  updated: '١٥ ديسمبر ٢٠٢٦',
}
