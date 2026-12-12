// The preview entry: real components, synthetic fixtures, no network. Every screen here renders the code the
// dashboard ships; only the data comes from fixtures, and every write in the stub throws.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutDashboard, Ticket, CreditCard, Map, Package, Users, Settings } from 'lucide-react'
import AdminNavigation from '../src/admin/AdminNavigation.jsx'
import { AdminReleases } from '../src/admin/AdminGrowth.jsx'
import { proComparisonRows } from '../src/utils/proCopy.js'
import { __setFixture, __resetFixtures } from './stubs/firestore.js'

const NAV = [
  ['home', 'نظرة عامة', 'overview'],
  ['tickets', 'التذاكر', 'support', null, true],            // one page of a collection: a dot, never a number
  ['promos', 'الاشتراكات والمدفوعات', 'support', null, 3],   // a count the screen actually made
  ['radar', 'الرادار', 'services'],
  ['products', 'المنتجات', 'catalog'],
  ['users', 'المستخدمون', 'people'],
  ['set', 'الإعدادات', 'system']
]
const NAV_GROUPS = [['overview', 'نظرة'], ['support', 'الدعم'], ['services', 'الخدمات'], ['catalog', 'الدليل'], ['people', 'الناس'], ['system', 'النظام']]
const SECTIONS = [['نظرة', ['overview']], ['الدعم', ['support']], ['الخدمات', ['services']], ['الدليل', ['catalog']], ['الناس', ['people']], ['النظام', ['system']]]
const TAB_ICONS = { home: LayoutDashboard, tickets: Ticket, promos: CreditCard, radar: Map, products: Package, users: Users, set: Settings }

const users = [
  { appBuild: 451, appVersion: '2.11.0' },
  { appBuild: 451, appVersion: '2.11.0' },
  { appBuild: 400, appVersion: '2.10.58' },
  { appBuild: null, appVersion: '' }
]
const d = { users, usersLoaded: true, sources: { users: 'ready' } }

// The published release the server serves, and a stored draft one build ahead of it.
const MANIFEST = { version: '2.11.0', build: 451, apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk', apkSha256: 'a'.repeat(64), notes: ['الجديد'] }
const STORED = {
  latestVersion: '2.11.0', latestBuild: 452, apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk',
  apkSha256: 'a'.repeat(64), minSupportedBuild: 400, updateMode: 'optional', showWhatsNew: true,
  releaseNotesAr: 'الجديد في رفيق', releaseNotesEn: 'What is new'
}

export const screens = {
  nav: () => (
    // The sidebar's own styles are scoped to `.rf-admin-sidebar` (src/index.css), so the wrapper is part of the real
    // markup, not decoration: without it the section headers inherit the page colour and look dark on the dark panel.
    <div dir="rtl" className="rf-admin-sidebar bg-nile p-4" style={{ width: 280 }}>
      <AdminNavigation sidebarCollapsed={false} NAV={NAV} NAV_GROUPS={NAV_GROUPS} SECTIONS={SECTIONS} TAB_ICONS={TAB_ICONS}
        tab="tickets" go={() => {}} user={{ displayName: 'مراجع تجريبي' }} role="owner" onSignOut={() => {}} />
    </div>
  ),
  releases: () => (
    <div dir="rtl" className="bg-paper p-4">
      <AdminReleases d={d} setMsg={() => {}} />
    </div>
  ),
  pro: () => {
    const rows = proComparisonRows({ freeDocuments: 2, proDocuments: 40 }, 'ar')
    return (
      <div dir="rtl" className="bg-paper p-4">
        <table className="w-full text-xs" aria-label="مقارنة المجاني وبرو">
          <thead><tr><th className="p-2 text-start"></th><th className="p-2 text-start">المجاني</th><th className="p-2 text-start">برو</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.id} className="border-t border-slate-200/70"><th scope="row" className="p-2 text-start font-bold">{r.label}</th><td className="p-2">{r.free}</td><td className="p-2 font-bold">{r.pro}</td></tr>)}</tbody>
        </table>
      </div>
    )
  }
}

export function prepare() {
  __resetFixtures()
  __setFixture('settings/app', STORED)
  globalThis.fetch = async url => {
    const u = String(url)
    if (u.includes('android_release')) return { ok: true, json: async () => MANIFEST, text: async () => JSON.stringify(MANIFEST) }
    throw new Error('the preview has no network: ' + u)
  }
}

export function mount(name, el) {
  prepare()
  const root = createRoot(el)
  root.render(screens[name]())
  return root
}
