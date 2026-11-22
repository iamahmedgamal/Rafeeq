export function communityDeletePrompt(targetType, preview = '') {
  if (!['post','comment'].includes(targetType)) throw new Error('Unsupported community deletion target')
  const comment = targetType === 'comment'
  const name = comment ? 'التعليق' : 'المنشور'
  const text = String(preview || '').replace(/\s+/g,' ').trim()
  const short = text.length > 70 ? text.slice(0,70) + '…' : text
  return {
    title: `حذف ${name}`,
    message: `تحذف ${name}${short ? ` «${short}»` : ''}؟ مش هتقدر ترجعه من التطبيق. قد تفضل نسخة في سجل الإدارة حسب سياسة الخصوصية.`,
    confirmText: `احذف ${name}`,
  }
}
