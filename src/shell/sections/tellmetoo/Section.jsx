import StatePage from '../../ui/StatePage'
import { appById } from '../../apps'
import state from '../../state/tellmetoo'

export default function TellMeTooSection({ onBack }) {
  return <StatePage app={appById('tellmetoo')} state={state} onBack={onBack} />
}
