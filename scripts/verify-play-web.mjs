import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { INSTAPAY, PAYPAL } from '../src/config.js'
import { PLAY_MEDICAL_IDS } from '../src/utils/playContent.js'
const out=process.argv[2]||'dist', p=rel=>path.join(out,rel)
for(const rel of ['landing/screens/family.webp',...PLAY_MEDICAL_IDS.map(id=>`services/${id}`)])assert.ok(!fs.existsSync(p(rel)),`Play contains ${rel}`)
const svcIndex=fs.readFileSync(p('services/index.html'),'utf8')
for(const id of PLAY_MEDICAL_IDS)assert.ok(!svcIndex.includes(id),`Play services/index.html still names ${id}`)
const swText=fs.readFileSync(p('firebase-messaging-sw.js'),'utf8')
assert.ok(!swText.includes('tab=family')&&!/دواء|جرعة|تطعيم|بيتك/.test(swText),'Play firebase-messaging-sw.js keeps medical/family routing')
// Ahmed, 8 Dec: the full policy pages stay as they are in every build; the Play wording lives in its own -play file
// and the store listing links there. The Play package must ship those three files non-empty, and nothing may swap
// them over the pages a reader lands on.
for(const f of ['privacy-play.html','delete-account-play.html','official-sources-play.html'])assert.ok(fs.statSync(p(f)).size>0,`missing Play copy ${f}`)
for(const f of ['privacy.html','delete-account.html','official-sources.html'])assert.ok(fs.statSync(p(f)).size>0,`missing page ${f}`)
const files=fs.readdirSync(p('assets')).filter(f=>f.endsWith('.js'))
assert.ok(!fs.existsSync(p('preview')),'Play contains preview/ mockup pages')
assert.ok(files.length>0,'Missing web assets')
assert.ok(!files.some(f=>/^(Family|Admin|admin)[-_.]/.test(f)),'Play contains family or admin chunks')
const sentinels=['قراءاتي','بطاقة متابعة الأدوية','تضمين التطعيمات','الأدوية والجرعات','تذكيرات الأدوية والتطعيمات والحرارة','إضافة دواء أو مكمل','family-home-title','family-tab-vaccines','family-tab-meds','family-med-name-label','family-rem-heading','family-vac-filter-all','tour-family-about','بطاقة طوارئ QR','rfq_med_grace_end','مشاركات الصحة','daily health','الصحة اليومية','rfq_fam_meds','rfq_fam_members','rfq_fam_growth','rfq_fam_labs','rfq_fam_fevers','rfq_fam_vitals','rfq_fam_self_role','rfq_rem_on','rfq_rem_names','rfq_free_children','generateFamilyHealthCardPng','rafeeq-medications','تذكير دواء','مكمّل مش تطعيم','التهاب الكبدي الفيروسي','شلل أطفال','طعم الخماسي','السعال الديكي','تطعيمات وزارة الصحة','جدول وزارة الصحة','الجرعة الصفرية']
const legacyKeys=['freeMedication','proMedication','medicationGraceDays']
for(const f of files){const text=fs.readFileSync(p('assets/'+f),'utf8');for(const s of sentinels)assert.ok(!text.includes(s),`Play health sentinel ${s} in ${f}`);for(const s of legacyKeys)assert.ok(!text.includes(s),`Play legacy entitlement key ${s} in ${f}`)}
console.log(`Play web package check OK: ${files.length} JavaScript assets`)
// Donation sentinel (2.10.50, minimal): the constants stay bundled; no other donation link may appear in any Play asset.
const allowedDonation=new Set([INSTAPAY,PAYPAL])
for(const f of files){const text=fs.readFileSync(p('assets/'+f),'utf8');for(const m of text.matchAll(/https:\/\/(?:paypal\.me|ipn\.eg)\/[^"'`\s\\)]*/g))assert.ok(allowedDonation.has(m[0]),`Unexpected donation link ${m[0]} in ${f}`)}
