// A published address is a claim that this row has an address. Three rows arrived carrying a source and no address at
// all (`addressUnavailable: true`, the ETA directory), and the directory attached `publishedAddress` to them anyway, so
// the row read as if it had a published address with nothing under it (owner, 21 Dec 2026). The row stays - no row is
// removed - but the claim is only made when there is text to show.
export function publishedAddressText(entry) {
  if (!entry || entry.addressUnavailable) return ''
  return String(entry.address == null ? '' : entry.address).trim()
}

export function hasPublishedAddress(entry) {
  return publishedAddressText(entry).length > 0
}

// The row keeps its own address when it has one; the published text fills an empty one. A row with neither stays as it
// is, with no `publishedAddress` key, so nothing downstream can render a source for an address that does not exist.
export function withPublishedAddress(row, entry) {
  if (!row) return row
  if (String(row.address == null ? '' : row.address).trim()) return row
  const text = publishedAddressText(entry)
  if (!text) return row
  return { ...row, address: text, publishedAddress: { src: entry.src, page: entry.page } }
}
