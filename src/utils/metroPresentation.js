export const METRO_LINE_STYLE = {
  line1: { dot: 'bg-blue-600', label: 'الخط الأول', color: '#2563EB', badge: 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200' },
  line2: { dot: 'bg-red-600', label: 'الخط الثاني', color: '#DC2626', badge: 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200' },
  line3: { dot: 'bg-brand', label: 'الخط الثالث', color: '#168B78', badge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' },
  line4: { dot: 'bg-amber-600', label: 'الخط الرابع', color: '#B45309', badge: 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200' },
}

// Edges own their destination's line in the existing solver. Keep the transfer
// station at the end of the first leg and the start of the next one.
export function metroRouteLegs(route) {
  const steps = Array.isArray(route?.steps) ? route.steps : []
  const legs = []
  for (let i = 0; i < steps.length - 1; i++) {
    const line = steps[i + 1].line
    const previous = legs.at(-1)
    if (previous?.line === line) previous.stations.push(steps[i + 1].station)
    else legs.push({ line, stations: [steps[i].station, steps[i + 1].station] })
  }
  return legs
}
