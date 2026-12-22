// ملف النقص المعروف: كل صف في التطبيق مالوش إحداثي منشور، بسطر واحد.
// المصدر: داتا التطبيق نفسها (مدارس + دليل المكاتب) بعد مطابقة ملف الـ6,709.
import fs from 'fs'
const {SCHOOLS}=await import('../src/data/schools.js')
const {OFFICES_DIRECTORY}=await import('../src/data/officesDirectory.js')
const {COORD_QUALITY_OVERRIDES}=await import('../src/data/coordQualityOverrides.js')
const {PUBLISHED_ADDRESSES}=await import('../src/data/publishedAddresses.js')
const {PUBLISHED_POINTS}=await import('../src/data/publishedPoints.js')
const {OFFICIAL_POINTS}=await import('../src/data/officialPoints.js')

const CAT_AR={labour:'مكاتب العمل',health:'الصحة',insurance:'التأمينات',notary:'الشهر العقاري',school:'مدارس (دليل المكاتب)',electricity:'الكهرباء',tax:'الضرائب',rta:'المرور',water:'المياه',directorate:'المديريات',civil:'الأحوال المدنية',gas:'الغاز',moss:'القوى العاملة',police:'الشرطة',labour_training:'تدريب العمالة',health_teaching:'المستشفيات التعليمية',courts:'المحاكم',traffic:'المرور'}
const AR=/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g
const base=s=>String(s||'').normalize('NFKC').replace(AR,'')
 .replace(/[\u0623\u0625\u0622\u0671]/g,'ا').replace(/\u0649/g,'ي').replace(/\u0626/g,'ي').replace(/\u0624/g,'و').replace(/\u0629/g,'ه')
 .toLowerCase().replace(/[^\w\u0600-\u06ff]+/g,' ').replace(/\s+/g,' ').trim()
// اسم منطقة/مدينة لوحده = مستحيل يحدد مكتب، فسببه مختلف عن «مفيش مصدر»
const GENERIC=new Set(['كهرباء','مياه','غاز','صحة','بريد','تامينات','تأمينات'])
const hasCat=s=>{const t=base(s).split(' ');return t.some(x=>['سجل','مدني','احوال','شهر','عقاري','توثيق','ماموريه','مصلحه','اداره','مستشفى','مستشفي','بنك','دم','مرور','جوازات','هجره','جنسيه','تامينات','تأمينات','صحة','صحه','تعليم','عمل','قوى','كهرباء','مياه','غاز','محكمه','نيابه','ضرائب','جمارك','بريد','مديريه','هيئه','شركه','مركز','مكتب','وحده'].includes(x))}
const esc=s=>String(s||'').replace(/\|/g,'\\|').replace(/\n/g,' ').trim()

const rows=[]
// المدرسة بتاخد نقطتها إما من صفها أو من نقطة منشورة في PUBLISHED_POINTS — الاتنين لازم يتشالوا من القايمة،
// وإلا الملف يفضل يقول إنها ناقصة والتطبيق بيرسم لها دبوس.
for(const s of SCHOOLS){ if((s.lat&&s.lng)||PUBLISHED_POINTS[s.id]||OFFICIAL_POINTS[s.id]) continue
  const pub=PUBLISHED_ADDRESSES[s.id]
  const reason=pub&&pub.official===false?'عندها عنوان من مصدر غير رسمي (موسوم «غير رسمي»)، ومفيش إحداثي منشور'
    :pub?'عندها عنوان منشور من الجهة (وحدة المدارس المصرية اليابانية)، لكن مفيش إحداثي منشور'
    :/حضان/.test(s.type||'')?'مش في سجل الحضانات المنشور للمحافظة، أو اسمها متكرر في أكتر من منطقة والسجل مش بيحدد أي واحدة'
    :/اليابانية/.test(s.type||'')?'مش في جدول المدارس المصرية اليابانية المنشور'
    :'مدرسة مش في أي سجل حكومي منشور بعناوين أو إحداثيات (النيل/الدولية/STEM/التكنولوجيا التطبيقية)'
  rows.push({kind:'مدرسة',name:s.name,area:s.area||s.address||'',reason})}
for(const o of OFFICES_DIRECTORY){ if((o.lat&&o.lng)||PUBLISHED_POINTS[o.id]||OFFICIAL_POINTS[o.id]) continue
  const pub=PUBLISHED_ADDRESSES[o.id]
  // سبب مخصوص لكل جهة اتأكد إنها مش ناشرة دليل: يبقى الصف «مستحيل + السبب»، مش صف مجهول.
  // عناوين اتشالت لأن مصدرها الوحيد مدونة أو دليل تجاري. الصف مش سايب فاضي: السبب مكتوب عليه.
  const REMOVED_PRESS_ADDRESS={"office-1684":1,"office-6088":1,"office-6116":1,"office-6119":1,"office-6292":1,"office-3477":1,"office-3483":1,"office-3485":1,"office-3498":1,"office-5933":1,"office-2784":1,"office-2830":1,"office-2852":1,"office-2891":1,"office-2940":1,"office-2943":1,"office-3017":1,"office-3080":1,"office-3128":1,"office-3154":1,"office-3185":1}
  const REMOVED_ADDRESS={"office-6118":1,"office-3298":1,"office-3495":1,"office-2873":1,"office-2933":1,"office-3012":1,"office-3093":1}
  const NO_DIRECTORY={
    insurance:'الهيئة القومية للتأمين الاجتماعي مش ناشرة دليل فروع مقروء، فمفيش عنوان رسمي منشور لفرعها',
    rta:'وزارة الداخلية مش ناشرة جدول وحدات مرور بعناوين؛ صفحة الخدمات الجغرافية على بوابة المرور بتطلب تسجيل دخول، فمفيش عنوان منشور للوحدة',
    notary:'مش في طبعة كتيب وزارة العدل المنشورة، وممكن يكون اتفتح بعدها؛ محتاج عنوان منشور أحدث',
    health:'الجهة مش ناشرة عنوان لكل مستشفى؛ المصادر اللي اتجربت ونتايجها في docs/health-sources-checked.md',
    civil:'قطاع الأحوال المدنية مش ناشر عناوين مكاتب السجل المدني؛ المصادر ونتايجها في docs/civil-and-directorates-sources.md',
    directorate:'بوابة المحافظة مش متاحة من الشبكة الحالية أو مش ناشرة عناوين المديريات؛ التفاصيل في docs/civil-and-directorates-sources.md',
    health_teaching:'الجهة مش ناشرة عنوان لكل مستشفى؛ المصادر اللي اتجربت ونتايجها في docs/health-sources-checked.md',
  }
  // منفذ داخل مول أو منشأة: اسمه اسم المكان اللي هو جواه، مش عنوان مكتب منشور
  const GAS_REASON={
    "office-4461":"صفحة «جنوب الوادي» على موقع الشركة الرسمي موجودة لكن فاضية من أي مركز منشور، فمفيش عنوان",
    "office-4462":"صفحة «جنوب الوادي» على موقع الشركة الرسمي موجودة لكن فاضية من أي مركز منشور، فمفيش عنوان",
    "office-4435":"خانة العنوان على موقع الشركة الرسمية فيها اسم المدينة بس («رأس شقير»)، مش عنوان",
    "office-4460":"خانة العنوان على موقع الشركة الرسمية فيها اسم المدينة بس («مدينة ابو رديس»)، مش عنوان",
  }
  // صف اسمه جامع منطقتين: الوزارة ناشرة لكل منطقة مكتب بعنوان منفصل، والصف بيفضل واحد (قرار 19 Dec)
  const TWO_AREA=(n)=>{const s=String(n||'');return s.includes('/')||(s.match(/-/g)||[]).length>=2||/\sو\s/.test(s.replace(/\s*-\s*(تشغيل|تفتيش|علاقات|سلامة وصحة مهنية)\s*$/,''))}
  // وزارة العمل ناشرة جداول عناوين لـ٢٣ محافظة بس (docs/labour-offices-source.md).
  const LABOUR_COVERED=new Set(['القاهرة','الجيزة','الإسكندرية','الدقهلية','الشرقية','كفر الشيخ','المنوفية','دمياط','الإسماعيلية','السويس','البحر الاحمر','جنوب سيناء','اسيوط','البحيرة','الفيوم','المنيا','شمال سيناء','بور سعيد','سوهاج','الغربية','أسوان','الاقصر','حلوان'])
  const LABOUR_REASON=(o)=>{
    if(o.cat!=='labour') return null
    const g=String(o.group||'').trim()
    return LABOUR_COVERED.has(g)
      ? 'اسم المكتب مش في جدول محافظته اللي وزارة العمل نشرته، فمفيش عنوان رسمي منشور ليه'
      : 'وزارة العمل ناشرة جداول عناوين لـ٢٣ محافظة، ومحافظة الصف مش منهم؛ والموقع الجديد مش ناشر دليل مكاتب'
  }
  const ELEC_REASON={
    "office-4504":"مركز «برج العرب الجديد» مش في قايمة مراكز الشركة المنشورة (فيه «برج العرب» و«برج العرب القديم» بس)، فمفيش عنوان منشور ليه",
    "office-6161":"اسم الصف عنوان مش اسم مركز، والشركة ناشرة نفس العنوان لمركزين (الحمام والبيطاش)، فمينفعش يتحدد أي واحد",
  }
  // قطاع الجوازات: الصفحة الرسمية بتوصف موقع كل قسم بالكلام (اسم المجمع/الشارع) ومفيش إحداثي منشور.
  const PASS_REASON=(o)=>o.cat==='passport'?'صفحة قطاع الجوازات على moi.gov.eg بتوصف موقع القسم بالكلام (اسم المجمع/الشارع) بدون إحداثي منشور':null
  const MALL=/مول|سيتي ستارز|سيتى ستارز|كارفور|افينيو|منفذ|ميناء|الماظة|الرحاب/
  const reason=(o.cat==='labour'&&TWO_AREA(o.name)&&!pub)?'اسم الصف جامع أكتر من منطقة، والوزارة ناشرة لكل منطقة مكتب بعنوان منفصل؛ الصف سايب واحد بلا عنوان لحد ما يتقرر التقسيم'
    :MALL.test(o.name)&&!pub?'منفذ داخل مول أو منشأة؛ عنوانه عنوان المكان نفسه، ومفيش عنوان منشور للمكتب'
    :LABOUR_REASON(o)?LABOUR_REASON(o)
    :ELEC_REASON[o.id]?ELEC_REASON[o.id]
    :GAS_REASON[o.id]?GAS_REASON[o.id]
    :PASS_REASON(o)?PASS_REASON(o)
    :REMOVED_PRESS_ADDRESS[o.id]?'مستحيل مؤقتًا: العنوان الوحيد المتاح كان من مصدر غير رسمي، ومفيش مصدر رسمي بينشر عنوان الفرع'
    :REMOVED_ADDRESS[o.id]?'مستحيل مؤقتًا: العنوان الوحيد المتاح كان من مصدر غير رسمي (مدونة أو دليل تجاري)، فاتشال'
    :pub&&pub.official===false?'عندها عنوان من مصدر غير رسمي (موسوم «غير رسمي»)، ومفيش إحداثي منشور'
    :pub?'عندها عنوان منشور من الجهة (كتيب وزارة العدل أو دليل مكاتب العمل)، لكن مفيش إحداثي منشور'
    :(NO_DIRECTORY[o.cat]&&hasCat(o.name)?NO_DIRECTORY[o.cat]
      :(hasCat(o.name)?'مفيش مصدر منشور بنقطة للمكتب، والجهة مش ناشرة إحداثيات فرعها':'الاسم اسم منطقة/مدينة بس، فمستحيل يحدد فرع المكتب؛ محتاج عنوان منشور من الجهة'))
  rows.push({kind:CAT_AR[o.cat]||o.cat||'مكتب',name:o.name,area:o.group||'',reason})}
const byKind={},byReason={}
for(const r of rows){byKind[r.kind]=(byKind[r.kind]||0)+1;byReason[r.reason]=(byReason[r.reason]||0)+1}
const sortK=Object.entries(byKind).sort((a,b)=>b[1]-a[1])
const md=[]
md.push('# النقص المعروف في إحداثيات رفيق','')
md.push(`مولّد من داتا التطبيق نفسها. الصف اللي مش هنا معناه إن له إحداثي في التطبيق أو في ملف الـ6,709 المتحقق.`)
md.push(`إجمالي الصفوف اللي مالهاش إحداثي: **${rows.length}** من ${SCHOOLS.length+OFFICES_DIRECTORY.length} صف.`,'')
// حدّ لازم يتقال في الملف نفسه: الصفوف دي مالهاش نقطة، فمفيش طريقة نقيس بيها محافظتها على حدود
// المحافظات. رقم المحافظات الغلط في التطبيق أكبر من اللي اتقاس، ومحدش يعرف بكام.
md.push('> **حد القياس:** الصفوف اللي في الملف ده مالهاش إحداثي، فمحافظتها **مش مقاسة على حدود المحافظات**. القياس بالحدود اتعمل على الصفوف اللي عندها نقطة بس. يعني عدد الصفوف اللي محافظتها غلط في التطبيق **أكبر من المقاس ومش معروف بالظبط**، وأي رقم بيتقال عن المحافظات لازم يوضّح إنه من الصفوف اللي عندها نقطة.','')
md.push('## التوزيع','')
md.push('| النوع | عدد الصفوف |','|---|---|')
for(const [k,v] of sortK) md.push(`| ${k} | ${v} |`)
md.push('','## الأسباب','')
md.push('| السبب | عدد الصفوف |','|---|---|')
for(const [k,v] of Object.entries(byReason).sort((a,b)=>b[1]-a[1])) md.push(`| ${k} | ${v} |`)
md.push('','## الصفوف','')
md.push('| النوع | الاسم | المنطقة | سبب النقص |','|---|---|---|---|')
for(const r of rows) md.push(`| ${esc(r.kind)} | ${esc(r.name)} | ${esc(r.area)} | ${esc(r.reason)} |`)
fs.writeFileSync(new URL('../docs/known-data-gaps.md',import.meta.url),md.join('\n')+'\n')
console.log('rows',rows.length,'| by kind',JSON.stringify(byKind),'| by reason',JSON.stringify(byReason))
