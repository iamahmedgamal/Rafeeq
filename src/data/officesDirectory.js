// Offices without coordinates, shown as a plain list (no map pins). Only rows with an official source, or two sources dated 2024 or later.
// Single-source rows and rows whose sources are older than 2024 are left out on purpose. Unknown fields stay empty.
// 1 ديسمبر 2026: qadaya-sourced courts rows retired (superseded by OFFICIAL_COURTS from the MOJ portal locator). Police (MOI directory), real-estate tax (rta.gov.eg), water (hcww.com.eg), notary (MOJ 2021 booklet - note on every row), health (mohp.gov.eg) added as official single-source cats; not wired to service pages yet.
// 1 ديسمبر 2026 wave 2: water customer-service branches (gcwc/alexwater/monofeya/dakahlia/canal official pages), Giza governorate directory (notary, public tax, sales tax, 5 new real-estate-tax areas), South Sinai governorate directory (gov bodies, insurance, post, health units, schools). All official single-source, dated 1 ديسمبر 2026; not wired to service pages yet.
import {ROWS as r0} from './offices/ambulance.js'
import {ROWS as r1} from './offices/civil.js'
import {ROWS as r2} from './offices/directorate.js'
import {ROWS as r3} from './offices/electricity.js'
import {ROWS as r4} from './offices/gas.js'
import {ROWS as r5} from './offices/government.js'
import {ROWS as r6} from './offices/health.js'
import {ROWS as r7} from './offices/health_teaching.js'
import {ROWS as r8} from './offices/insurance.js'
import {ROWS as r9} from './offices/labour.js'
import {ROWS as r10} from './offices/labour_abroad.js'
import {ROWS as r11} from './offices/labour_training.js'
import {ROWS as r12} from './offices/moss.js'
import {ROWS as r13} from './offices/notary.js'
import {ROWS as r14} from './offices/passport.js'
import {ROWS as r15} from './offices/police.js'
import {ROWS as r16} from './offices/post.js'
import {ROWS as r17} from './offices/rta.js'
import {ROWS as r18} from './offices/school.js'
import {ROWS as r19} from './offices/tax.js'
import {ROWS as r20} from './offices/traffic.js'
import {ROWS as r21} from './offices/water.js'
import {ROWS as rExtra} from './offices/officialPlacesExtra.js'
import {WATER_COORDINATES} from './offices/waterCoordinates.js'
import {buildGovernorateResolver} from './officesGovernorate.js'
// الدليل كامل زي ما كان، مجمّع من ملف كل قسم عشان الشاشة تقدر تحمّل قسم واحد بس.
// الشكل اللي الشاشة والخادم بيقرأوه: كل صف بياخد governorate محسوبة من group وعنوانه، والـgroup الأصلي بيفضل زي ما المصدر كتبه.
// القاعدة في officesGovernorate.js، وبتتنفذ هنا كمان مش في الشاشة بس، عشان سينك الداشبورد يكتب القيمة الصح بدل ما يرجّع العيب.
// rExtra: المكاتب اللي المصدر الرسمي بينشر إحداثيها (محاكم، تأمينات، ضرائب عقارية، مرور، مياه).
// كانت في التطبيق وغيبة عن دليل الويب، ومعاها إحداثيها ومصدره، فبتتجمّع هنا بدل ما تفضل ناقصة.
const RAW=[...r0,...r1,...r2,...r3,...r4,...r5,...r6,...r7,...r8,...r9,...r10,...r11,...r12,...r13,...r14,...r15,...r16,...r17,...r18,...r19,...r20,...r21,...rExtra]
const governorateOfRow=buildGovernorateResolver(RAW)
// إحداثي المياه بينتقل للصف القديم (نفس المكتب، معرّف مختلف) بدل ما المكتب يتكرر مرتين.
export const OFFICES_DIRECTORY=RAW.map(row=>{
  const water=WATER_COORDINATES[row.id]
  const withCoord=water?{...row,...water}:row
  return {...withCoord,governorate:governorateOfRow(withCoord)}
})
