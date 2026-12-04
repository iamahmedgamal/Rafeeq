import SummaryStrip from './SummaryStrip.jsx'
import { useAdminSummary } from './useAdminSummary.js'
export default function HomeSummary() {
  const { summary, state, reload } = useAdminSummary()
  return <SummaryStrip summary={summary} state={state} onRefresh={reload} />
}
