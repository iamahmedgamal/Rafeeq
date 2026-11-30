// Other household prices (research 30/11/2026). state: official = read on the official page, estimate = press/people only.
export const UTILITY_RATES = [
  { id: 'butane', title: 'أنبوبة البوتاجاز', state: 'official', checkedAt: '2026-11-30',
    lines: ['أنبوبة 12.5 كجم منزلي: 275 جنيه', 'أنبوبة 25 كجم تجاري: 550 جنيه', 'سارية من 10/03/2026'],
    source: 'https://www.petroleum.gov.eg/ar-eg/Pages/HomePage.aspx', note: 'الصفحة الرسمية بدون تاريخ، والقرار مؤكد من الصحافة (مصراوي 10/03/2026).' },
  { id: 'we-internet', title: 'باقات إنترنت المنزل (WE)', state: 'official', checkedAt: '2026-11-30',
    lines: ['150 جيجا: 260 جنيه في الشهر', '200 جيجا: 330', '250 جيجا: 395', '300 جيجا: 460', '400 جيجا: 580', '500 جيجا: 660', 'الأسعار قبل ضريبة القيمة المضافة 14%'],
    source: 'https://te.eg/personal/home/we-internet/we-space', note: 'فودافون وأورنج واتصالات: ما قريناش أسعارهم من صفحات رسمية، فمش مكتوبة هنا.' },
  { id: 'water-status', title: 'تعريفة المياه', state: 'official', checkedAt: '2026-11-30',
    lines: ['الشركة القابضة قالت في 02/08/2026 إن مفيش زيادة جديدة معتمدة، والفاتورة بالتعريفة الحالية (سارية من أبريل 2022).'],
    source: 'https://dsp.hcww.com.eg/calcBill', note: 'الحاسبة الرسمية بتقول إن السعر مش شامل الضرائب والدمغات وأقساط المديونية.' },
  { id: 'gas-tiers', title: 'الغاز الطبيعي المنزلي (شرائح)', state: 'estimate', checkedAt: '2026-11-30',
    lines: ['تقدير من 3 مصادر صحفية: من 0 إلى 30 م³ بـ 6 جنيه، من 30 إلى 60 بـ 8، أكتر من 60 بـ 12', 'سارية من مارس 2026'],
    source: '', note: 'مفيش صفحة رسمية لقيت فيها الجدول.' },
  { id: 'water-tiers', title: 'شرائح المياه (للمتر المكعب)', state: 'estimate', checkedAt: '2026-11-30',
    lines: ['تقدير من مصدرين صحفيين: 0 إلى 10 م³ بـ 2.00، 11 إلى 20 بـ 3.00، 21 إلى 30 بـ 4.00، أكتر من 30 بـ 4.50 جنيه', 'بالإضافة للصرف ورسوم أخرى وضريبة'],
    source: '', note: 'مفيش صفحة رسمية بتعرض قيم الشرائح.' }
]
