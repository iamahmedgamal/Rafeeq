function to24h(h,meridiem){
  const n=Number(h)
  if(Number.isNaN(n))return null
  if(meridiem==='ص')return n===12?0:n
  if(meridiem==='م')return n===12?12:n+12
  return n
}

export function getPlaceStatus(hours='',now=new Date()){
  const h=String(hours||'')
  if(!h)return{isOpen:null,isEvening:false,label:'راجع المواعيد'}
  if(h.includes('24 ساعة'))return{isOpen:true,isEvening:true,label:'مفتوح 24 ساعة'}

  const isEvening=/(5\s*م|6\s*م|7\s*م|8\s*م|9\s*م|10\s*م|مسائي)/.test(h)
  const day=now.getDay() // 0=Sun .. 5=Fri .. 6=Sat
  if(day===5&&!h.includes('الجمعة')&&!h.includes('يومياً'))return{isOpen:false,isEvening,label:'مغلق (الجمعة)'}
  if(day===6&&h.includes('الأحد إلى الخميس')&&!h.includes('السبت')&&!h.includes('يومياً'))return{isOpen:false,isEvening,label:'مغلق (السبت)'}

  const m=h.match(/(\d{1,2})(?::(\d{2}))?\s*(ص|م)\s*[-–إلى]+\s*(\d{1,2})(?::(\d{2}))?\s*(ص|م)/)
  if(!m)return{isOpen:null,isEvening,label:isEvening?'فترة مسائية':'مواعيد صباحية'}

  const startH=to24h(m[1],m[3]),startM=Number(m[2]||0)
  const endH=to24h(m[4],m[6]),endM=Number(m[5]||0)
  if(startH===null||endH===null)return{isOpen:null,isEvening,label:isEvening?'فترة مسائية':'مواعيد صباحية'}

  const curMins=now.getHours()*60+now.getMinutes()
  const openMins=startH*60+startM
  const closeMins=endH*60+endM
  const isOpen=closeMins>openMins?(curMins>=openMins&&curMins<closeMins):(curMins>=openMins||curMins<closeMins)
  return{isOpen,isEvening,label:isOpen?'مفتوح الآن':'مغلق حالياً'}
}

// A registry name can carry a parenthetical, and the parenthetical is a disambiguator, not the identity. The
// brackets used to be read first, so «سجل مدني الإسماعيلية 3 (الشيخ زايد)» landed under الجيزة و6 أكتوبر: «زايد» is
// a Giza keyword and the office sits in حي الشيخ زايد inside الإسماعيلية, not in مدينة الشيخ زايد. The name before
// the bracket decides, and the bracket is consulted only when the name itself names no governorate.
const GOVERNORATE_RULES=[
  ['الجيزة و6 أكتوبر',/(أكتوبر|زايد|الشيخ زايد|الجيزة|الدقي|العجوزة|فيصل|الهرم|بولاق الدكرور|حدائق الأهرام|العمرانية|البكاري|داندي|مول العرب|مول مصر|دولفين)/],
  ['الإسكندرية',/(الإسكندرية|المنتزه|محرم بك|سموحة|تيفولي|برج العرب|جرين بلازا|حي غرب)/],
  ['القاهرة',/(القاهرة|التحرير|العباسية|مدينة نصر|المعادي|التجمع|حلوان|شبرا(?!خيت)|الساحل|النزهة|رمسيس|مصر الجديدة|السيدة زينب|المقطم|العبور|الفجالة|عين شمس|قصر العيني|سيتي ستارز|كايرو فيستيفال)/],
  // A short keyword fires inside a longer name, and the chip then names a governorate the office is not in.
  // القناطر and القنايات are القليوبية and الشرقية, شبراخيت is البحيرة: none of them is قنا or شبرا. The keywords
  // that collide are guarded and the three towns are listed in their own governorate.
  ['الدلتا والقناة',/(المنصورة|الدقهلية|طنطا|الغربية|الزقازيق|الشرقية|بنها|القليوبية|القناطر|القنايات|شبراخيت|شبين الكوم|المنوفية|دمنهور|البحيرة|كفر الشيخ|الإسماعيلية|بورسعيد|السويس|دمياط)/],
  ['الصعيد',/(أسيوط|سوهاج|المنيا|أسوان|قنا(?!طر|يات)|بني سويف|الفيوم|الأقصر)/],
]
const governorateOf=text=>{
  const s=String(text||'')
  for(const [gov,re] of GOVERNORATE_RULES)if(re.test(s))return gov
  return null
}
export function getGovernorate(name=''){
  const s=String(name||'')
  return governorateOf(s.split(/[(（]/)[0])||governorateOf(s)||'أخرى'
}
