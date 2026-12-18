import { cardStateLine } from '../utils/cardState'
import { adminText } from './adminI18n.js'

const MUTED = 'py-2 text-sm leading-6 text-slate-500 dark:text-slate-400'
const ALARM = 'py-2 text-sm font-bold leading-6 text-amber-800 dark:text-amber-200'

// `action` is the control itself, when the card owns it: the retry button a failed read needs, drawn beside the
// sentence instead of somewhere else on the screen.
// The default sentence is Arabic source text, so it is translated here; the caller's next step already arrived
// translated and is drawn as it is.
export default function CardState({ state = 'ready', empty = false, next = '', text = '', action = null, className = '', lang = 'ar', children }) {
  const line = cardStateLine({ state, empty, next, text })
  if (!line) return children
  if (line.missingNext) console.error(`CardState: the ${line.kind} state has no next step. Name the control that moves it forward.`)
  return <p role={line.role} className={className || (line.role === 'alert' ? ALARM : MUTED)}>{adminText(lang, line.body)}{line.suffix}{action && <span className="ms-2 inline-block">{action}</span>}</p>
}
