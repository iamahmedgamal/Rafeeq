// Refused on purpose, and specific about why: the grant is a field on the staff record, so the person reading this can
// ask for exactly that field. Being on the Rafeeq team does not open another app's section (Ahmed, 29 Dec 2026).
import AppIcon from './AppIcon'

export default function NoAccess({ app }) {
  return (
    <div className="rfq-page rfq-no-access">
      <AppIcon id={app.id} size={64} />
      <h1>حسابك مش بيفتح {app.nameAr}</h1>
      <p>كل تطبيق له صلاحية لوحده. اطلب من صاحب اللوحة يضيف لحسابك صلاحية <code>{`app:${app.id}`}</code>.</p>
    </div>
  )
}
