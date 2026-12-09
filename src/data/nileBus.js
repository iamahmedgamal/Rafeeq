// Nile bus (الأتوبيس النهري), sourced from 2026 press (read 29 نوفمبر 2026). No fares and no coordinates are stored:
// sources conflict on the Qanater fare and nothing official gives landing coordinates.
export const NILE_BUS = {
  mode: 'الأتوبيس النهري',
  verifiedAt: '2026-11-29',
  note: 'خدمة نيلية يومية. ماسبيرو مش نقطة انطلاق حالية لرحلات القناطر.',
  landings: [
    { id: 'nb_mazallat', name: 'مرسى هابي لاند، المظلات', detail: 'بجوار كوبري تحيا مصر' },
    { id: 'nb_imbaba', name: 'مرسى الراعي، إمبابة' }
  ],
  routes: [
    {
      id: 'nb_qanater',
      from: 'المظلات (هابي لاند)', to: 'القناطر الخيرية',
      departs: 'تجمع 9:00 صباحًا من المظلات، ورحلات متتالية كل ساعتين تقريبًا. رحلة إمبابة تجمع 7:00 وتنطلق 7:30',
      returns: 'من 3:00 لـ 4:00 عصرًا',
      duration: 'من ساعتين لـ 4 ساعات ذهابًا وعودة، مع توقف من ساعتين لـ 3 ساعات في القناطر',
      sources: ['https://www.almasryalyoum.com/news/details/4242915', 'https://www.youm7.com/story/2026/3/20/7348283', 'https://www.algomhor.com/415140']
    },
    {
      id: 'nb_short',
      from: 'المظلات (هابي لاند)', to: 'رحلة نيلية قصيرة',
      departs: 'من 9:00 صباحًا', duration: 'حوالي ساعة',
      sources: ['https://www.algomhor.com/415140']
    }
  ],
  caveats: 'الأسعار مختلفة بين المصادر الصحفية ومفيش مصدر رسمي بالتعريفة، فمش بنعرضها. اسأل في المرسى قبل ما تروح. الميعاد بيتبني على التجمع قبل الانطلاق. لو رايح القناطر بالبر، خطوط الميكروباص من المؤسسة أو عتبة الجنينة موجودة في بيانات المواقف.'
}
