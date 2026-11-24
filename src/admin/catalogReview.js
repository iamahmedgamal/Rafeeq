const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value
export const catalogReviewSnapshot=batch=>({kind:batch.kind,stage:batch.stage,at:batch.at,entries:batch.entries})
export const matchesCatalogReview=(batch,expected)=>!!expected&&JSON.stringify(canonical(catalogReviewSnapshot(batch)))===JSON.stringify(canonical(expected))
