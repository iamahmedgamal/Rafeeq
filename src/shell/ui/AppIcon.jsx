// Each app's real icon, taken from its own repository: the same picture people see on their phone.
import rafeeq from '../icons/rafeeq.svg'
import tellmetoo from '../icons/tellmetoo.svg'
import cvlineo from '../icons/cvlineo.svg'
import readvoxa from '../icons/readvoxa.svg'
import kaffini from '../icons/kaffini.png'

const ICONS = { rafeeq, tellmetoo, cvlineo, readvoxa, kaffini }

export const iconUrl = id => ICONS[id]

export default function AppIcon({ id, size = 40 }) {
  return <img className="rfq-icon" src={ICONS[id]} alt="" width={size} height={size} />
}
