// Refused on purpose, and specific about why: the grant is a field on the staff record, so the person reading this
// can ask for exactly that field instead of "access". Being on the Rafeeq team does not open another app's section —
// each app is a separate product with separate data (Ahmed, 29 Dec 2026).
export default function NoAccess({ app }) {
  return (
    <div className="rfq-no-access" data-app={app.id}>
      <h1>{app.nameAr}: مش عندك صلاحية على القسم ده</h1>
      <p>حسابك بيفتح لوحة رفيق، ومش بيفتح أقسام التطبيقات التانية. كل تطبيق له صلاحية لوحده، والصلاحية بتيجي من سجل الفريق.</p>
      <p>الصلاحية المطلوبة: <code>{`app:${app.id}`}</code> على سجل الحساب في <code>admins</code>.</p>
    </div>
  )
}
