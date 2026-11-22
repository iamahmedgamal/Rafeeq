// These are loaded document/identifier counts, never a count of unique people.
export const STORED_CONVERSATION_WINDOW = 60
const knownCount = value => Number.isSafeInteger(value) && value >= 0
export function storedConversationMetrics(conversation = {}) {
  const messages = conversation.messages
  const available = Array.isArray(messages) && messages.every(message => message && typeof message === 'object' && ['user', 'assistant'].includes(message.role) && typeof message.text === 'string')
  const lastQuestion = available ? [...messages].reverse().find(message => message.role === 'user')?.text || '' : ''
  return {
    messageCount: available ? messages.length : null,
    questions: available ? messages.filter(message => message.role === 'user').length : null,
    fallbacks: available ? messages.filter(message => message.role === 'assistant' && String(message.model || '').startsWith('fallback')).length : null,
    lastQuestion: lastQuestion.slice(0, 140),
    anonymous: typeof conversation.anonymous === 'boolean' ? conversation.anonymous : null,
    storedMessageLimit: STORED_CONVERSATION_WINDOW,
    messageDataAvailable: available,
  }
}
export function mergeConversationPages(previous, incoming) {
  const rows = new Map()
  for (const row of [...(Array.isArray(previous) ? previous : []), ...(Array.isArray(incoming) ? incoming : [])]) {
    rows.set(typeof row?.docId === 'string' && row.docId ? row.docId : Symbol(), row)
  }
  return [...rows.values()]
}
export function loadedConversationMetrics(conversations) {
  if (!Array.isArray(conversations)) return null
  const ids = new Set(conversations.map(row => typeof row?.uid === 'string' ? row.uid.trim() : '').filter(Boolean))
  const questions = conversations.filter(row => knownCount(row?.questions))
  const fallbacks = conversations.filter(row => knownCount(row?.fallbacks))
  return {
    conversations: conversations.length,
    identifiers: ids.size,
    questions: !conversations.length || questions.length ? questions.reduce((total, row) => total + row.questions, 0) : null,
    unknownQuestions: conversations.length - questions.length,
    fallbackConversations: !conversations.length || fallbacks.length ? fallbacks.filter(row => row.fallbacks > 0).length : null,
    unknownFallbacks: conversations.length - fallbacks.length,
    unknownIdentity: conversations.filter(row => typeof row?.anonymous !== 'boolean').length,
  }
}
