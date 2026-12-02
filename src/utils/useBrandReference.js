import { useMemo } from 'react'
import { usePublishedConfig } from './publishedConfig'
import { safeBrandOverlayRows } from './brandOverlay.js'
import { getBrandReferenceRows, setBrandOverlay } from './brandPresentation.js'

const normalize = raw => safeBrandOverlayRows(raw)
// Bundled brand list + the rows published from the dashboard. The module-level index is updated before children render.
export function useBrandReference() {
  const overlay = usePublishedConfig('brandReference', normalize)
  return useMemo(() => { setBrandOverlay(overlay); return getBrandReferenceRows() }, [overlay])
}
