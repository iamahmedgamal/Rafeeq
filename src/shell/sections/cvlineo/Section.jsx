import StatePage from '../../ui/StatePage'
import { appById } from '../../apps'
import state from '../../state/cvlineo'

export default function CvlineoSection({ onBack }) {
  return <StatePage app={appById('cvlineo')} state={state} onBack={onBack} />
}
