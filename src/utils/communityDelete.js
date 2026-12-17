import { ct } from './communityI18n.js'

export function communityDeletePrompt(targetType, preview = '') {
  if (!['post','comment'].includes(targetType)) throw new Error('Unsupported community deletion target')
  const comment = targetType === 'comment'
  const name = ct(comment ? 'التعليق' : 'المنشور')
  const text = String(preview || '').replace(/\s+/g,' ').trim()
  const short = text.length > 70 ? text.slice(0,70) + '…' : text
  return {
    title: ct('حذف {name}', { name }),
    message: ct('تحذف {name}{preview}؟ مش هتقدر ترجعه من التطبيق. قد تفضل نسخة في سجل الإدارة حسب سياسة الخصوصية.', { name, preview: short ? ` «${short}»` : '' }),
    confirmText: ct('احذف {name}', { name }),
  }
}
