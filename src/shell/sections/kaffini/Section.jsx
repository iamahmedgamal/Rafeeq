import StatePage from '../../ui/StatePage'
import { appById } from '../../apps'
import state from '../../state/kaffini'

export default function KaffiniSection({ onBack }) {
  return <StatePage app={appById('kaffini')} state={state} onBack={onBack} />
}
