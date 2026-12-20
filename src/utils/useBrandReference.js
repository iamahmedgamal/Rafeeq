import { useMemo } from 'react'
import { usePublishedConfig } from './publishedConfig'
import { safeBrandOverlayRows } from './brandOverlay.js'
import { getBrandReferenceRows, setBrandOverlay, setBrandTierDocument } from './brandPresentation.js'
import { normalizeBrandTierDocument } from './brandTierDocument.js'

const normalize = raw => safeBrandOverlayRows(raw)
// Bundled brand list + the rows published from the dashboard. The module-level index is updated before children render.
export function useBrandReference() {
  const overlay = usePublishedConfig('brandReference', normalize)
  // The tier wording is its own document: a reword reaches the app without a release, and a row's classification is
  // never touched by it.
  const tiers = usePublishedConfig('brandTiers', normalizeBrandTierDocument)
  return useMemo(() => { setBrandOverlay(overlay); setBrandTierDocument(tiers); return getBrandReferenceRows() }, [overlay, tiers])
}
