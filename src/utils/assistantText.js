// Model answers are shown as plain text in a chat bubble, so any markup the model still emits is removed here
// rather than printed on screen. Used by the client and by api/ai.js before an answer is stored or returned.
export function tidyAnswer(value = '') {
  return String(value)
    .replace(/\r/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    // Openers and closers the app never says: drop the greeting, drop the «تحت أمرك» sign-off.
    .replace(/^(?:أهلاً|أهلا|مرحبًا|مرحبا|وعليكم السلام)[^.؟!\n]*[.؟!]\s*/, '')
    .replace(/^(?:تحت أمرك|أنا تحت أمرك|في أي وقت تحت أمرك)[^\n]*\n?/gm, '')
    .replace(/يا\s*فندم[،,]?\s*/g, '')
    .replace(/حضرتك\s*/g, 'انت ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\s+([.،؛:!؟])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
