import StatePage from '../../ui/StatePage'
import { appById } from '../../apps'
import state from '../../state/readvox'

export default function ReadVoxSection({ onBack }) {
  return <StatePage app={appById('readvox')} state={state} onBack={onBack} />
}
