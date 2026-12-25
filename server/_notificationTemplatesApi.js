// The one screen that edits the copy a person receives. Reading and writing are both staff with the settings
// permission, and a write has to arrive with an explicit confirmation, because the change lands in other people's
// inboxes the next time the code sends that message.
import { requireStaff } from './_auth.js'
import { normalizeNotificationTemplates } from '../src/utils/notificationTemplates.js'
import { readNotificationTemplates, saveNotificationTemplates } from './_notificationTemplatesStore.js'

export async function handleNotificationTemplates(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const action = String(req.body?.action || req.query?.action || '')
  if (action !== 'notification_templates_read' && action !== 'notification_templates_save') return res.status(400).json({ error: 'Unknown action' })
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  if (action === 'notification_templates_read') {
    const { available, templates, revision } = await readNotificationTemplates({ fresh: true })
    if (!available) return res.status(503).json({ error: 'نصوص الرسائل مش متاحة من الخادم دلوقتي.', code: 'notification_templates_unavailable' })
    return res.status(200).json({ ok: true, templates, revision })
  }
  const { templates, confirmed, baseRevision = null } = req.body || {}
  if (confirmed !== true) return res.status(400).json({ error: 'راجع المعاينة وأكّد الحفظ قبل ما النص يتغير.' })
  const normalized = normalizeNotificationTemplates(templates)
  if (!normalized.ok) return res.status(400).json({ error: normalized.error })
  const saved = await saveNotificationTemplates(normalized.templates, baseRevision, { actor: staff.email || '' })
  if (saved.unavailable) return res.status(503).json({ error: 'حفظ النصوص مش متاح حاليًا.', code: 'notification_templates_save_unavailable' })
  if (saved.conflict) return res.status(409).json({ error: 'فيه نسخة أحدث من النصوص. حدّث الصفحة وراجعها قبل الحفظ.' })
  if (!saved.ok) return res.status(503).json({ error: 'الحفظ ما اتأكدش. جرّب تاني.', code: 'notification_templates_save_unconfirmed' })
  return res.status(200).json({ ok: true, templates: normalized.templates, revision: saved.revision })
}
