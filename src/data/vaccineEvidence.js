// Product-specific Egyptian regulatory evidence. Not a national optional schedule,
// a clinic availability feed, or authority to change a child's saved records.
const eda = (title, path) => ({title, jurisdiction:'مصر · تقرير هيئة الدواء', url:`https://www.edaegypt.gov.eg/media/${path}`})
const ema = (title, path) => ({title, jurisdiction:'الاتحاد الأوروبي · نشرة المنتج، مش اعتماد مصري',url:`https://www.ema.europa.eu/en/documents/product-information/${path}`})
export const VACCINE_EVIDENCE = {
  rotavirus: {
    title:'فيروس الروتا', status:'product-dependent',
    summary:'عدد الجرعات مش واحد لكل المنتجات: تقرير هيئة الدواء لروتاريكس يذكر جرعتين بفاصل 4 أسابيع على الأقل. تقرير روتاتك يذكر 3 جرعات، وبداية من 6 إلى 12 أسبوعًا. ما ينفعش نفترض إن بندين في التطبيق يكملوا أي منتج.',
    limit:'مواعيد البدء والانتهاء لازم تتراجع مع الطبيب حسب اسم المنتج والسجل. عمر الشهرين والأربعة هنا مش جدول موحّد معتمد. ما تبدأش أو تستكمل جرعة اعتمادًا على عنوان العمر هنا.',
    details:[{product:'Rotarix · نشرة الاتحاد الأوروبي',text:'جرعتان بالفم، البداية من 6 أسابيع والفاصل 4 أسابيع على الأقل. يفضّل إكمال الكورس قبل 16 أسبوعًا، ولازم يكتمل بحلول 24 أسبوعًا حسب النشرة الأوروبية. مش تعليمات مصرية بديلة.'},{product:'RotaTeq · تقرير هيئة الدواء المصرية',text:'التقرير يذكر 3 جرعات بالفم، بداية من 6 إلى 12 أسبوعًا وفواصل شهر إلى شهرين. الاستخدام المذكور من 6 إلى 32 أسبوعًا. ما تكمّلش منتج من سجل منتج تاني تلقائيًا.'}],
    sources:[eda('هيئة الدواء: Rotarix','0xrlhubd/par-rotarix_.pdf'),eda('هيئة الدواء: RotaTeq','lpdlc1oy/par_rotateq-5-2026.pdf'),ema('النشرة الأوروبية: Rotarix','rotarix-epar-product-information_en.pdf')]
  },
  pneumococcal:{
    title:'المكورات الرئوية', status:'schedule-unresolved',
    summary:'تقرير هيئة الدواء لمنتج Prevenar 13 يذكر استخدامه للأطفال من 6 أسابيع. ده لا يثبت جدول الجرعات الموجود هنا عند شهرين و4 و6 و12 شهرًا لكل منتج أو طفل.',
    limit:'جدول مصر والمنتج وسجل الطفل لسه محتاجين مراجعة. البدائل الأوروبية دي مش تصريح باختيار كورس أو تغيير سجل الطفل، ومش جدول لكل لقاحات المكورات الرئوية.',
    details:[{product:'Prevenar 13 · نشرة الاتحاد الأوروبي',text:'للرضّع من 6 أسابيع إلى 6 شهور: 3 جرعات أساسية، الأولى عادة عند شهرين ويمكن من 6 أسابيع، بفاصل شهر على الأقل، ثم منشطة من 11 إلى 15 شهرًا. بديل ضمن برنامج تطعيم روتيني: جرعتان من عمر شهرين بفاصل شهرين ثم منشطة من 11 إلى 15 شهرًا. البداية المتأخرة والخداج ليهم تعليمات منفصلة.'}],
    sources:[eda('هيئة الدواء: Prevenar 13','z3bjmgxa/par-prevenar.pdf'),ema('النشرة الأوروبية: Prevenar 13','prevenar-13-epar-product-information_en.pdf')]
  },
  influenza:{
    title:'الإنفلونزا الموسمية', status:'product-age-supported',
    summary:'تقرير هيئة الدواء لمنتج Influvac يذكر استخدامه من عمر 6 شهور. المعلومة تخص المنتج ده، ومش تأكيد لتوفره أو لتركيبة الموسم الحالي.',
    limit:'عدد الجرعات والمنتج المناسب بيتحددوا حسب السن والتطعيمات السابقة وتعليمات الموسم. التطبيق مش بيحسبهم تلقائيًا.',
    sources:[eda('هيئة الدواء: Influvac','wrkj1zbw/influvac.pdf')]
  },
  meningococcal:{
    title:'الحمى الشوكية المقترن الرباعي', status:'age-conflict',
    summary:'تنبيه مهم: تقرير هيئة الدواء المتاح لمنتج Nimenrix يذكر استخدامه من عمر 12 شهرًا، مش 9 شهور. ما تعمّمش سن 9 شهور على أي لقاح رباعي.',
    limit:'وجود السجل هنا تحت 9 شهور للترتيب القديم فقط، مش توصية. فيه اختلاف بين المصدر المصري والأوروبي؛ الطبيب يراجع النشرة المصرية الحالية للمنتج المتاح، وما نعتمدش السن الأوروبي بدلها.',
    details:[{product:'Nimenrix · اختلاف الجهات',text:'النشرة الأوروبية الحالية تبدأ من 6 أسابيع، على خلاف تقرير التقييم المصري المتاح الذي يبدأ من 12 شهرًا. أوروبيًا: قبل 6 شهور جرعتان بفاصل شهرين؛ من 6 شهور جرعة أساسية، وقد تلزم جرعة إضافية لبعض الحالات. إكمال البداية قبل سنة يتبعه منشط عند 12 شهرًا وبفاصل شهرين على الأقل من آخر جرعة. دي مقارنة مصادر فقط، مش توصية مصرية عند 9 شهور.'}],
    sources:[eda('هيئة الدواء: Nimenrix','zj1ixkis/par-nimenrix.pdf'),ema('النشرة الأوروبية: Nimenrix','nimenrix-epar-product-information_en.pdf')]
  },
  varicella:{
    title:'الجديري المائي', status:'schedule-unresolved',
    summary:'تقريرا هيئة الدواء لمنتجي VARIVAX وVaricella Vaccine, Live يذكران الاستخدام من 12 شهرًا. تقرير Varilrix نفسه فيه اختلاف بين 12 شهرًا في بيانات الاستخدام و9 شهور في المناقشة الإكلينيكية.',
    limit:'المصادر دي مش كفاية لتأكيد جرعة ثانية موحّدة عند 18 شهرًا. الطبيب يراجع نشرة المنتج الحالي والفاصل المناسب، من غير نقل نتائج الدراسات لجدول شخصي.',
    sources:[eda('هيئة الدواء: VARIVAX','kkgfp3de/par-v210_egyptvarivax_.pdf'),eda('هيئة الدواء: Varicella Vaccine, Live','nevhnjix/par-varicella.pdf'),eda('هيئة الدواء: Varilrix','iazjdnoo/par-varlirix.pdf')]
  },
  hepatitisA:{
    title:'الالتهاب الكبدي (أ)', status:'product-schedule-supported',
    summary:'تقرير هيئة الدواء لمنتج Havrix Junior 720 يذكر الاستخدام من عمر سنة، وجرعة منشطة بعد 6 إلى 12 شهرًا من الأولى. ده يدعم إمكان 12 ثم 18 شهرًا لهذا المنتج فقط، مش لكل المنتجات أو أي جرعة أولى متأخرة.',
    limit:'اتأكد من اسم المنتج وتاريخ الجرعة الأولى مع الطبيب. التطبيق ما بيستنتجش ميعاد الجرعة التالية من عنوان العمر، وما بيحددش جرعة شخصية.',
    sources:[eda('هيئة الدواء: Havrix Junior 720','alafwazd/par-havrix.pdf')]
  }
}
export const OPTIONAL_VACCINE_EVIDENCE_KEYS={v_r1:'rotavirus',v_r2:'rotavirus',v_pc1:'pneumococcal',v_pc2:'pneumococcal',v_pc3:'pneumococcal',v_pcb:'pneumococcal',v_flu:'influenza',v_men:'meningococcal',v_var1:'varicella',v_var2:'varicella',v_ha1:'hepatitisA',v_ha2:'hepatitisA'}
export const VACCINE_EVIDENCE_CHECKED_AT='2026-11-23'
export function vaccineEvidenceFor(id){return VACCINE_EVIDENCE[OPTIONAL_VACCINE_EVIDENCE_KEYS[id]] || null}
