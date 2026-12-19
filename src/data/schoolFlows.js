// School admission flows: what a parent does, and where each step comes from.
//
// Read and checked 20 December 2026, against the ministry's own statement and its letter to the
// directorates. What those say, and what this file used to say without either:
//   - First grade: age is 6 to 9 years on 1 October of the new school year; kindergarten is 4 full
//     years minimum. Registration runs 1-30 June through emis.gov.eg only. Coordination is done by
//     each educational directorate by density and local conditions. The paper file goes to the school
//     after the preliminary result is announced, and the electronic registration is not final until
//     the papers match it. Egyptian nationality only.
//   - Two things this file used to state as fact have no published text behind them: a 15-day
//     deadline for the paper file (the ministry says «في المواعيد المحددة»), and choosing wishes by
//     residential square with a utility receipt (the ministry's letter speaks of density and
//     geographic conditions). Both are marked «مش متأكد» in place rather than deleted: the school
//     still asks for proof of residence, and the parent still has to ask when the file is due.
//   - Transfers: Cairo's directorate opened electronic transfers from 1 July to 15 August 2026 for
//     2026-2027, submitted at eduserv.cairo.gov.eg/Transfers. Every governorate publishes its own
//     window, so the dates on that row are Cairo's and the row says so.
//   - Private schools: age and interview are the school's own published rules, not the ministry's.
//   - Nile / Japanese / STEM: each step already carries its own page and read date in its text.
// Sources, read 20 December 2026:
//   https://www.maspero.eg/egypt/2026/05/09/952622/  (ministry statement, 9 May 2026)
//   https://www.matnnews.com/282568                  (the letter to the directorates, 10 May 2026)
//   https://tansikgprim.emis.gov.eg/                 (the application platform itself)
//   https://moe.gov.eg/what-s-on/news/regis/         (the ministry's page, same rules, 2025 edition)
//   https://www.cairomoe.net/                        (Cairo directorate transfers, 30 June 2026)
export const SCHOOL_FLOWS = [
  {
    id: 'gov_first',
    label: 'أول مرة — مدرسة حكومية / تجريبية لغات',
    age: 'السن المعتمد: من 4 سنوات لـ KG1، ومن 6 لـ 9 سنوات للصف الأول الابتدائي (يُحسب في 1 أكتوبر). المصدر: خطاب الوزارة للمديريات، مايو 2026.',
    steps: [
      'التقديم الإلكتروني عبر منصة وزارة التربية والتعليم (emis.gov.eg) من 1 إلى 30 يونيو — ده الموعد المنشور لـ2026/2027.',
      'اختيار الرغبات — مش متأكد: إحنا بنقول «حسب المربع السكني وإيصال المرافق»، وخطاب الوزارة المنشور بيقول التنسيق حسب الكثافة والظروف الجغرافية ومش بينص على المربع السكني ولا على إيصال المرافق. المدرسة ممكن تطلب إثبات سكن، فاسأل الإدارة التعليمية.',
      'متابعة نتيجة القبول المبدئي على نفس موقع التقديم، وبعدها تسليم الملف الورقي للمدرسة — مش متأكد من مدة الـ15 يوم: المنشور بيقول «في المواعيد المحددة» من غير رقم، فاسأل المدرسة عن آخر ميعاد.'
    ],
    docs: [
      { label: 'شهادة ميلاد كمبيوتر حديثة للطفل + 5 صور منها', serviceId: 'birth-cert' },
      { label: 'صورة بطاقة الرقم القومي لولي الأمر (سارية)', serviceId: 'id-card' },
      { label: 'استمارة التقديم الإلكتروني مطبوعة من الموقع', serviceId: null },
      { label: 'إيصال مرافق حديث أو عقد إيجار موثق لإثبات السكن', serviceId: null },
      { label: 'صور شخصية حديثة للطفل + البطاقة الصحية وطوابع التأمين الصحي', serviceId: null }
    ]
  },
  {
    id: 'priv_first',
    label: 'أول مرة — مدرسة خاصة / دولية',
    age: 'القبول يخضع لسن المدرسة المعلن (عادة من 3.5 إلى 4 سنوات لـ KG1) مع مقابلة شخصية للطفل وولي الأمر. مفيش قاعدة مركزية من الوزارة للمدارس الخاصة، فالصفحة الرسمية للمدرسة هي المصدر.',
    steps: [
      'التواصل مع المدرسة وسحب ملف التقديم وتحديد ميعاد المقابلة الشخصية (Interview).',
      'اجتياز الطفل للمقابلة وسداد المصروفات المقررة لحجز المكان.',
      'تسليم أصل المستندات والبطاقة الصحية قبل بدء العام الدراسي.'
    ],
    docs: [
      { label: 'أصل شهادة ميلاد كمبيوتر للطفل', serviceId: 'birth-cert' },
      { label: 'صورة بطاقة الرقم القومي للأب والأم', serviceId: 'id-card' },
      { label: 'صور شخصية للطفل + البطاقة الصحية', serviceId: null }
    ]
  },
  {
    id: 'nile_ejs_stem',
    label: 'مدارس النيل / اليابانية / STEM',
    age: 'تقديم إلكتروني مركزي على المنصات الرسمية مع مقابلة شخصية أو اختبارات قبول.',
    steps: [
      'مدارس النيل (صفحة التقديم الرسمية لعام 2027/2028، اتقرت 22 نوفمبر 2026): KG1 السن من 4 سنوات (النص العربي) ولا يزيد عن 4 سنوات و11 شهر و29 يوم في 1 أكتوبر 2027، وPre-KG لا يزيد عن 3 سنوات و11 شهر و29 يوم. أحد الوالدين على الأقل مؤهل جامعي، واختبارات للطفل ومقابلة شخصية لولي الأمر. ده مش كل شروط القبول: باقي الشروط في الصفحة الرسمية.',
      'المدارس اليابانية (الصفحة الرسمية ejs4students.moe.gov.eg، اتقرت 22 نوفمبر 2026): الصفحة بتقول إن الطفل لازم يكون مصري من أبوين مصريين الجنسية، والتقديم عن طريق المنصة الإلكترونية فقط ومفيش طلبات بأي وسيلة تانية أو خارج المواعيد، ولغة التدريس الإنجليزية والمنهج المصري 2.0 مع أنشطة التوكاتسو. ده لمدارس بتشتغل 2026/2027 وبتقول إن القواعد دي مش على مدارس تانية. الصفحة الرئيسية اللي اتقرت مفيهاش سن ولا مواعيد ولا أوراق ولا مصاريف، فدول غير مؤكدة، واسأل المنصة.',
      'مدارس STEM (بعد الإعدادية): صفحة exls.emis.gov.eg (اتقرت 22 نوفمبر 2026) بتعرض التقديم "غير متاحة" وإن اختبار 23 أغسطس 2026 كان لدورة 2026/2027 وفيها رابط ملف الشروط. ملف الشروط ما اتقراش كامل، وفي مقتطفات بحث منه بس (توقيت تسجيل واختبارات في أغسطس 2026، وفئات متقدمين بينها الناجحين في الإعدادية، وفيه فئات تانية) فمعتبرها مبدئية. الحد الأدنى للمجموع وشروط الدورة الجاية غير مؤكدة.'
    ],
    docs: [
      { label: 'شهادة ميلاد مميكنة حديثة', serviceId: 'birth-cert' },
      { label: 'بطاقة الرقم القومي لولي الأمر', serviceId: 'id-card' },
      { label: 'مدارس النيل بعد القبول (حسب صفحتهم الرسمية): الاستمارة مطبوعة، 8 صور حديثة للطفل، أصل شهادة الميلاد الإلكترونية، أصل أو صورة معتمدة من مؤهل أحد الوالدين (إلا لو مكتوب في البطاقة)، وصورة بطاقة ولي الأمر مع الأصل للمراجعة', serviceId: null }
    ]
  },
  {
    id: 'transfer_gov_priv',
    label: 'تحويل من حكومي إلى خاص (أو العكس)',
    age: 'التحويل الإلكتروني بالقاهرة لـ2026/2027: من 1 يوليو إلى 15 أغسطس 2026 عبر eduserv.cairo.gov.eg/Transfers (مديرية التربية والتعليم بالقاهرة، 30 يونيو 2026). كل محافظة بتعلن مواعيدها، فاتأكد من مديريتك.',
    steps: [
      'سحب طلب التحويل (4 نسخ) من المدرسة الحالية أو التقديم الإلكتروني بالمحافظة.',
      'الحصول على موافقة المدرسة المحوَّل إليها (حسب الكثافة) ثم موافقة المدرسة الحالية.',
      'اعتماد الطلب من الإدارة التعليمية التابع لها، ونقل ملف الطالب وبيان النجاح.'
    ],
    docs: [
      { label: 'طلب تحويل معتمد من المدرستين والإدارة التعليمية', serviceId: null },
      { label: 'بيان نجاح / قيد معتمد من المدرسة المحوّل منها', serviceId: null },
      { label: 'صورة بطاقة ولي الأمر', serviceId: 'id-card' },
      { label: 'شهادة ميلاد الطالب المميكنة', serviceId: 'birth-cert' }
    ]
  }
]
