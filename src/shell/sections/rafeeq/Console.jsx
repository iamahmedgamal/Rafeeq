// Rafeeq's console is the dashboard that already existed. It keeps its own sidebar, header, permissions and data
// reads; the shell only gives it the page and the rail beside it. Nothing about it was rewritten to fit here.
import { lazy, Suspense } from 'react'

const Admin = lazy(() => import('../../../Admin'))

export default function RafeeqConsole() {
  return (
    <Suspense fallback={<div className="rfq-shell-boot">جاري فتح لوحة رفيق…</div>}>
      <Admin />
    </Suspense>
  )
}
