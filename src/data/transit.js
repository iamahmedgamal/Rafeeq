// بيانات المواصلات: مترو القاهرة (89 محطة عاملة + المرحلة الأولى من الخط الرابع)، LRT، المونوريل، وقطارات السكة الحديد
// المصادر: الهيئة القومية للأنفاق (nat.gov.eg)، مترو القاهرة (cairometro.gov.eg)، وسكك حديد مصر (obs.enr.gov.eg)

export const TRANSIT_SOURCES={
  metro:{source:'الهيئة القومية للأنفاق (nat.gov.eg) وشركة مترو القاهرة',verifiedAt:'نوفمبر 2026',note:'عدد المحطات العاملة بالخطوط الثلاثة 89 محطة (35 أول + 20 ثاني + 34 ثالث، بينها محطات تبادلية مشتركة). الخط الرابع قيد التنفيذ.'},
  rail:{source:'الهيئة القومية لسكك حديد مصر (obs.enr.gov.eg)',verifiedAt:'نوفمبر 2026',note:'تُراجع المواعيد والأسعار النهائية على موقع الحجز الرسمي قبل السفر.'}
}

export const METRO_LINES={
  line1:{id:'line1',name:'الخط الأول (حلوان - المرج الجديدة)',color:'#2563EB',stations:['حلوان','عين حلوان','جامعة حلوان','وادي حوف','حدائق حلوان','المعصرة','طرة الأسمنت','كوتسيكا','طرة البلد','ثكنات المعادي','المعادي','حدائق المعادي','دار السلام','الزهراء','مار جرجس','الملك الصالح','السيدة زينب','سعد زغلول','السادات','جمال عبد الناصر','أحمد عرابي','الشهداء','غمرة','الدمرداش','منشية الصدر','كوبري القبة','حمامات القبة','سراي القبة','حدائق الزيتون','حلمية الزيتون','المطرية','عين شمس','عزبة النخل','المرج','المرج الجديدة']},
  line2:{id:'line2',name:'الخط الثاني (المنيب - شبرا الخيمة)',color:'#DC2626',stations:['المنيب','ساقية مكي','أم المصريين','الجيزة','فيصل','جامعة القاهرة','البحوث','الدقي','الأوبرا','السادات','محمد نجيب','العتبة','الشهداء','مسرة','روض الفرج','سانت تريزا','الخلفاوي','المظلات','كلية الزراعة','شبرا الخيمة']},
  line3:{id:'line3',name:'الخط الثالث (عدلي منصور - روض الفرج / جامعة القاهرة)',color:'#10B981',stations:['عدلي منصور','الهايكستب','عمر بن الخطاب','قباء','هشام بركات','النزهة','نادي الشمس','ألف مسكن','هليوبوليس','هارون','الأهرام','كلية البنات','الاستاد','أرض المعارض','العباسية','عبده باشا','الجيش','باب الشعرية','العتبة','جمال عبد الناصر','ماسبيرو','صفاء حجازي','الكيت كات','السودان','إمبابة','البوهي','القومية العربية','الطريق الدائري','محور روض الفرج'],branch:['الكيت كات','التوفيقية','وادي النيل','جامعة الدول العربية','بولاق الدكرور','جامعة القاهرة']},
  line4:{id:'line4',name:'الخط الرابع (قيد التنفيذ: حدائق الأشجار - الفسطاط)',color:'#D97706',stations:['حدائق الأشجار','حدائق الأهرام','النصر','المتحف المصري الكبير','ميدان الرماية','الأهرامات','المريوطية','العريش','المطبعة','الطالبية','مدكور','المساحة','الجيزة','ميدان الجيزة','الروضة','الملك الصالح','الفسطاط']}
}

export const METRO_STATIONS=[
  {name:'حلوان',lines:['line1'],lat:29.8489,lng:31.3342},{name:'عين حلوان',lines:['line1'],lat:29.8628,lng:31.3249},
  {name:'جامعة حلوان',lines:['line1'],lat:29.8689,lng:31.3202},{name:'وادي حوف',lines:['line1'],lat:29.8794,lng:31.3133},
  {name:'حدائق حلوان',lines:['line1'],lat:29.8971,lng:31.3041},{name:'المعصرة',lines:['line1'],lat:29.9061,lng:31.2996},
  {name:'طرة الأسمنت',lines:['line1'],lat:29.9258,lng:31.2877},{name:'كوتسيكا',lines:['line1'],lat:29.9361,lng:31.2818},
  {name:'طرة البلد',lines:['line1'],lat:29.9463,lng:31.2735},{name:'ثكنات المعادي',lines:['line1'],lat:29.9531,lng:31.2631},
  {name:'المعادي',lines:['line1'],lat:29.9602,lng:31.2577},{name:'حدائق المعادي',lines:['line1'],lat:29.9701,lng:31.2506},
  {name:'دار السلام',lines:['line1'],lat:29.9821,lng:31.2422},{name:'الزهراء',lines:['line1'],lat:29.9954,lng:31.2317},
  {name:'مار جرجس',lines:['line1'],lat:30.0061,lng:31.2296},{name:'الملك الصالح',lines:['line1','line4'],lat:30.0172,lng:31.2311},
  {name:'السيدة زينب',lines:['line1'],lat:30.0292,lng:31.2353},{name:'سعد زغلول',lines:['line1'],lat:30.0368,lng:31.2382},
  {name:'السادات',lines:['line1','line2'],lat:30.0444,lng:31.2357},{name:'جمال عبد الناصر',lines:['line1','line3'],lat:30.0536,lng:31.2389},
  {name:'أحمد عرابي',lines:['line1'],lat:30.0569,lng:31.2422},{name:'الشهداء',lines:['line1','line2'],lat:30.0626,lng:31.2466},
  {name:'غمرة',lines:['line1'],lat:30.0689,lng:31.2647},{name:'الدمرداش',lines:['line1'],lat:30.0772,lng:31.2778},
  {name:'منشية الصدر',lines:['line1'],lat:30.0822,lng:31.2878},{name:'كوبري القبة',lines:['line1'],lat:30.0872,lng:31.2939},
  {name:'حمامات القبة',lines:['line1'],lat:30.0906,lng:31.2981},{name:'سراي القبة',lines:['line1'],lat:30.0981,lng:31.3047},
  {name:'حدائق الزيتون',lines:['line1'],lat:30.1053,lng:31.3100},{name:'حلمية الزيتون',lines:['line1'],lat:30.1144,lng:31.3139},
  {name:'المطرية',lines:['line1'],lat:30.1214,lng:31.3139},{name:'عين شمس',lines:['line1'],lat:30.1311,lng:31.3192},
  {name:'عزبة النخل',lines:['line1'],lat:30.1394,lng:31.3244},{name:'المرج',lines:['line1'],lat:30.1522,lng:31.3356},
  {name:'المرج الجديدة',lines:['line1'],lat:30.1633,lng:31.3383},
  {name:'المنيب',lines:['line2'],lat:29.9814,lng:31.2119},{name:'ساقية مكي',lines:['line2'],lat:29.9956,lng:31.2086},
  {name:'أم المصريين',lines:['line2'],lat:30.0053,lng:31.2081},{name:'الجيزة',lines:['line2','line4'],lat:30.0106,lng:31.2072},
  {name:'فيصل',lines:['line2'],lat:30.0172,lng:31.2039},{name:'جامعة القاهرة',lines:['line2','line3'],lat:30.0261,lng:31.2011},
  {name:'البحوث',lines:['line2'],lat:30.0358,lng:31.2003},{name:'الدقي',lines:['line2'],lat:30.0383,lng:31.2119},
  {name:'الأوبرا',lines:['line2'],lat:30.0422,lng:31.2253},{name:'محمد نجيب',lines:['line2'],lat:30.0453,lng:31.2442},
  {name:'العتبة',lines:['line2','line3'],lat:30.0525,lng:31.2469},{name:'مسرة',lines:['line2'],lat:30.0711,lng:31.2450},
  {name:'روض الفرج',lines:['line2'],lat:30.0806,lng:31.2453},{name:'سانت تريزا',lines:['line2'],lat:30.0883,lng:31.2456},
  {name:'الخلفاوي',lines:['line2'],lat:30.0981,lng:31.2456},{name:'المظلات',lines:['line2'],lat:30.1050,lng:31.2467},
  {name:'كلية الزراعة',lines:['line2'],lat:30.1139,lng:31.2486},{name:'شبرا الخيمة',lines:['line2'],lat:30.1225,lng:31.2447},
  {name:'عدلي منصور',lines:['line3'],lat:30.1469,lng:31.4214},{name:'الهايكستب',lines:['line3'],lat:30.1439,lng:31.4047},
  {name:'عمر بن الخطاب',lines:['line3'],lat:30.1406,lng:31.3942},{name:'قباء',lines:['line3'],lat:30.1347,lng:31.3839},
  {name:'هشام بركات',lines:['line3'],lat:30.1311,lng:31.3728},{name:'النزهة',lines:['line3'],lat:30.1283,lng:31.3600},
  {name:'نادي الشمس',lines:['line3'],lat:30.1222,lng:31.3439},{name:'ألف مسكن',lines:['line3'],lat:30.1181,lng:31.3397},
  {name:'هليوبوليس',lines:['line3'],lat:30.1081,lng:31.3383},{name:'هارون',lines:['line3'],lat:30.1011,lng:31.3328},
  {name:'الأهرام',lines:['line3'],lat:30.0914,lng:31.3264},{name:'كلية البنات',lines:['line3'],lat:30.0836,lng:31.3289},
  {name:'الاستاد',lines:['line3'],lat:30.0731,lng:31.3175},{name:'أرض المعارض',lines:['line3'],lat:30.0733,lng:31.3011},
  {name:'العباسية',lines:['line3'],lat:30.0697,lng:31.2808},{name:'عبده باشا',lines:['line3'],lat:30.0647,lng:31.2747},
  {name:'الجيش',lines:['line3'],lat:30.0619,lng:31.2669},{name:'باب الشعرية',lines:['line3'],lat:30.0539,lng:31.2561},
  {name:'ماسبيرو',lines:['line3'],lat:30.0556,lng:31.2322},{name:'صفاء حجازي',lines:['line3'],lat:30.0625,lng:31.2225},
  {name:'الكيت كات',lines:['line3'],lat:30.0667,lng:31.2131},{name:'السودان',lines:['line3'],lat:30.0697,lng:31.2053},
  {name:'إمبابة',lines:['line3'],lat:30.0758,lng:31.2075},{name:'البوهي',lines:['line3'],lat:30.0825,lng:31.2106},
  {name:'القومية العربية',lines:['line3'],lat:30.0933,lng:31.2089},{name:'الطريق الدائري',lines:['line3'],lat:30.0969,lng:31.1997},
  {name:'محور روض الفرج',lines:['line3'],lat:30.1019,lng:31.1842},{name:'التوفيقية',lines:['line3'],lat:30.0653,lng:31.2025},
  {name:'وادي النيل',lines:['line3'],lat:30.0583,lng:31.2011},{name:'جامعة الدول العربية',lines:['line3'],lat:30.0508,lng:31.1997},
  {name:'بولاق الدكرور',lines:['line3'],lat:30.0372,lng:31.1964},
  {name:'حدائق الأشجار',lines:['line4'],lat:29.9692,lng:31.0584},{name:'حدائق الأهرام',lines:['line4'],lat:29.9748,lng:31.0882},
  {name:'النصر',lines:['line4'],lat:29.9815,lng:31.1114},{name:'المتحف المصري الكبير',lines:['line4'],lat:29.9936,lng:31.1197},
  {name:'ميدان الرماية',lines:['line4'],lat:29.9882,lng:31.1286},{name:'الأهرامات',lines:['line4'],lat:29.9912,lng:31.1425},
  {name:'المريوطية',lines:['line4'],lat:29.9945,lng:31.1538},{name:'العريش',lines:['line4'],lat:29.9972,lng:31.1642},
  {name:'المطبعة',lines:['line4'],lat:29.9998,lng:31.1739},{name:'الطالبية',lines:['line4'],lat:30.0024,lng:31.1821},
  {name:'مدكور',lines:['line4'],lat:30.0051,lng:31.1904},{name:'المساحة',lines:['line4'],lat:30.0079,lng:31.1988},
  {name:'ميدان الجيزة',lines:['line4'],lat:30.0132,lng:31.2125},{name:'الروضة',lines:['line4'],lat:30.0158,lng:31.2234},
  {name:'الفسطاط',lines:['line4'],lat:30.0068,lng:31.2361}
]

export function solveMetroRoute(from,to,includeLine4=false){
  if(!from||!to||from===to)return null
  const adj={}
  const link=(a,b,line)=>{if(!adj[a])adj[a]=[];if(!adj[b])adj[b]=[];adj[a].push({n:b,line});adj[b].push({n:a,line})}
  const addLine=(arr,line)=>{for(let i=0;i<arr.length-1;i++)link(arr[i],arr[i+1],line)}
  addLine(METRO_LINES.line1.stations,'line1')
  addLine(METRO_LINES.line2.stations,'line2')
  addLine(METRO_LINES.line3.stations,'line3')
  addLine(METRO_LINES.line3.branch,'line3')
  if(includeLine4)addLine(METRO_LINES.line4.stations,'line4')

  const q=[[{station:from,line:null}]],vis=new Set([from])
  while(q.length){
    const path=q.shift(),cur=path[path.length-1]
    if(cur.station===to){
      const steps=path.map((p,i)=>({station:p.station,line:i===0&&path[1]?path[1].line:p.line}))
      const interchanges=[]
      for(let i=1;i<steps.length-1;i++){
        if(steps[i].line!==steps[i+1].line)interchanges.push({station:steps[i].station,from:steps[i].line,to:steps[i+1].line})
      }
      const count=steps.length
      const fare=count<=9?10:count<=16?12:count<=23?15:20
      return {from,to,count,minutes:Math.max(4,(count-1)*2+interchanges.length*5),fare,interchanges,steps}
    }
    for(const nx of (adj[cur.station]||[])){
      if(!vis.has(nx.n)){vis.add(nx.n);q.push([...path,{station:nx.n,line:nx.line}])}
    }
  }
  return null
}

export const LRT_AND_MONORAIL=[
  {
    id:'lrt',name:'القطار الكهربائي الخفيف (LRT - عدلي منصور / بدر / العاصمة الإدارية)',
    fares:'حتى 3 محطات: 15 ج · حتى 7 محطات: 20 ج · أكثر من 7: 30 ج',
    stations:[{name:'عدلي منصور',lat:30.1469,lng:31.4214},{name:'العبور',lat:30.1682,lng:31.4581},{name:'المستقبل',lat:30.1614,lng:31.5228},{name:'الشروق',lat:30.1589,lng:31.6025},{name:'بدر',lat:30.1411,lng:31.7145},{name:'مدينة الفنون والثقافة',lat:30.0138,lng:31.7456}]
  },
  {
    id:'monorail_east',name:'مونوريل شرق النيل (الاستاد - التجمع - العاصمة الإدارية)',
    fares:'تعريفة ذكية تبدأ من 15 ج حسب المسافة',
    stations:[{name:'الاستاد',lat:30.0731,lng:31.3175},{name:'الحي السابع',lat:30.0458,lng:31.3422},{name:'كايرو فيستيفال',lat:30.0278,lng:31.4085},{name:'المستشفى الجوي',lat:30.0182,lng:31.4348},{name:'حي المال والأعمال',lat:30.0124,lng:31.7245}]
  },
  {
    id:'monorail_west',name:'مونوريل غرب النيل (وادي النيل - بشتيل - الشيخ زايد - 6 أكتوبر)',
    fares:'تعريفة ذكية تبدأ من 15 ج حسب المسافة',
    stations:[{name:'وادي النيل',lat:30.0583,lng:31.2011},{name:'بشتيل (صعيد مصر)',lat:30.0685,lng:31.1892},{name:'هايبر وان',lat:30.0325,lng:31.0185},{name:'ميدان جهينة',lat:30.0082,lng:30.9785},{name:'ميدان الحصري',lat:29.9728,lng:30.9442}]
  }
]

export const TRAIN_STATIONS=[
  {name:'محطة مصر برمسيس (القاهرة)',lat:30.0632,lng:31.2468},
  {name:'محطة قطارات صعيد مصر (بشتيل)',lat:30.0685,lng:31.1892},
  {name:'محطة قطار الجيزة',lat:30.0102,lng:31.2075},
  {name:'محطة سيدي جابر (الإسكندرية)',lat:31.2189,lng:29.9422}
]

export const TRAINS=[
  {no:'2025',line:'القاهرة - الإسكندرية',type:'تالجو (Talgo)',dep:'08:00 ص',arr:'10:30 ص',price:'أولى 350 ج · ثانية 250 ج',stops:['رمسيس','سيدي جابر','الإسكندرية']},
  {no:'2023',line:'القاهرة - الإسكندرية',type:'تالجو (Talgo)',dep:'02:00 م',arr:'04:30 م',price:'أولى 350 ج · ثانية 250 ج',stops:['رمسيس','سيدي جابر','الإسكندرية']},
  {no:'905',line:'القاهرة - الإسكندرية',type:'VIP مكيف',dep:'09:00 ص',arr:'11:30 ص',price:'أولى 185 ج · ثانية 145 ج',stops:['رمسيس','سيدي جابر','الإسكندرية']},
  {no:'1131',line:'القاهرة - الإسكندرية',type:'روسي ثالثة مكيفة',dep:'07:00 ص',arr:'09:55 ص',price:'70 ج',stops:['رمسيس','بنها','طنطا','دمنهور','سيدي جابر','الإسكندرية']},
  {no:'2030',line:'القاهرة - الصعيد / أسوان',type:'تالجو (Talgo)',dep:'07:00 م',arr:'06:40 ص',price:'لأسوان: أولى 700 ج · ثانية 500 ج',stops:['رمسيس','بشتيل','الجيزة','أسيوط','سوهاج','قنا','الأقصر','أسوان']},
  {no:'980',line:'القاهرة - الصعيد / أسوان',type:'VIP مكيف',dep:'08:00 ص',arr:'10:25 م',price:'لأسوان: أولى 425 ج · ثانية 275 ج',stops:['رمسيس','بشتيل','الجيزة','المنيا','أسيوط','سوهاج','الأقصر','أسوان']},
  {no:'1006',line:'القاهرة - الصعيد / أسوان',type:'روسي ثالثة مكيفة',dep:'06:00 ص',arr:'07:30 م',price:'أسيوط 105 ج · أسوان 150-195 ج',stops:['رمسيس','الجيزة','بني سويف','المنيا','أسيوط','سوهاج']},
  {no:'955',line:'مدن القناة (الإسماعيلية / بورسعيد)',type:'ثالثة مكيفة',dep:'02:40 م',arr:'06:30 م',price:'الإسماعيلية 65 ج · بورسعيد 85 ج',stops:['رمسيس','بنها','الزقازيق','الإسماعيلية','بورسعيد']}
]
