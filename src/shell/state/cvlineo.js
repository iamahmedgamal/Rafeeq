// CVLineo as it actually is on 29 Dec 2026: the website is live, the console is not built.
// The CV itself never reaches a server, so there is no user data for a dashboard to count — and this page does not
// invent any. Facts come from the cv-app repository (README, app-name.json, branding/tokens.json) and the live site.
export default {
  summary: 'سيرة ذاتية عربي وإنجليزي: استيراد من PDF أو Word، تعديل كل حقل، وتصدير PDF من نفس المحرك اللي على الشاشة.',
  facts: [
    { k: 'الموقع', v: 'cv-studio-0i4.pages.dev شغال — والاسم الظاهر عليه لسه «CV Studio»' },
    { k: 'المحرك', v: 'استيراد وتصدير في المتصفح، من غير حساب' },
    { k: 'بيانات المستخدم', v: 'السيرة بتفضل في المتصفح — مفيش نسخة على السيرفر' },
    { k: 'الحساب', v: 'مزامنة على مشروع Firebase خاص بالتطبيق' },
    { k: 'اللوحة', v: 'مفيش لوحة إدارة — الموجود لاب سياسات AI بس' },
  ],
  verdict: 'مفيش داشبورد لسه، ومفيش أرقام مستخدمين تتعدّ لأن مفيش داتا على السيرفر. القسم ده بيقول حالة التطبيق الحقيقية.',
  source: 'iamahmedgamal/cv-app · README.md · app-name.json',
  updated: '٢٩ ديسمبر ٢٠٢٦',
}
