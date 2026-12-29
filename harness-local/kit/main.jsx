import React from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/index.css'
import '../../src/admin/dashboard.css'
import { Card, Stat, Badge, Button, DataTable, BarList, ColumnChart, PageHeader, Toggle, Segmented } from '../../src/admin/ui.jsx'
import { Download, Users, Flag, Activity } from 'lucide-react'
const dark = location.hash.includes('dark'); if (dark) document.documentElement.classList.add('dark')
const rows = [{id:1,name:'أحمد محمد',plan:'Pro',city:'القاهرة',joined:'2026-12-20'},{id:2,name:'سارة علي',plan:'مجاني',city:'الجيزة',joined:'2026-12-22'},{id:3,name:'محمود حسن',plan:'مجاني',city:'الإسكندرية',joined:'2026-12-24'},{id:4,name:'منى سمير',plan:'Pro',city:'القاهرة',joined:'2026-12-27'}]
function App(){ const [s,setS]=React.useState('7')
 return <div className="rf-admin mx-auto max-w-6xl space-y-4 p-6">
  <PageHeader title="نظرة عامة" subtitle="ملخص اليوم: التنزيلات، المستخدمين الجداد، والبلاغات المفتوحة." actions={<><Button>تحديث</Button><Button variant="primary">تصدير</Button></>} />
  <div className="grid grid-cols-4 gap-3">
   <Stat label="تنزيلات Google Play" value="1,284" delta={12} deltaLabel="%" foot="آخر ٧ أيام" icon={Download}/>
   <Stat label="مستخدمين نشطين" value="934" delta={-3} deltaLabel="%" foot="آخر ٧ أيام" icon={Users}/>
   <Stat label="بلاغات مفتوحة" value="8" foot="٢ محتاجين رد" icon={Flag} />
   <Stat label="مشتركين Pro" value="—" foot="لسه ما اتحمّلش" icon={Activity}/>
  </div>
  <div className="grid grid-cols-3 gap-3">
   <Card className="col-span-2" title="أول فتح للتطبيق يومياً" subtitle="آخر ٣٠ يوم" actions={<Segmented value={s} onChange={setS} options={[['7','7 أيام'],['30','30 يوم']]}/>}>
    <ColumnChart data={Array.from({length:14},(_,i)=>({x:String(i+16),label:String(i+16),y:[12,18,9,22,30,26,41,38,35,52,47,60,58,71][i]}))}/>
   </Card>
   <Card title="أكتر الأقسام استخدام"><BarList items={[{label:'المواصلات',value:420},{label:'المصحف',value:310},{label:'الخدمات',value:260},{label:'المنتجات',value:120}]}/></Card>
  </div>
  <Card title="مستخدمين جداد" actions={<><Badge tone="good">نشط</Badge><Badge tone="pro">Pro</Badge><Badge tone="warn">مراجعة</Badge></>} pad={false}>
   <DataTable label="مستخدمين" columns={[{key:'name',label:'الاسم'},{key:'plan',label:'الباقة'},{key:'city',label:'المدينة'},{key:'joined',label:'التسجيل'}]} rows={rows}/>
  </Card>
  <Card title="إعدادات"><Toggle checked label="إشعارات الصلاة" hint="تتبعت لكل المستخدمين" onChange={()=>{}}/></Card>
 </div>}
createRoot(document.getElementById('root')).render(<App/>)
