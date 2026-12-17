export function isReceiptImage(value) {
  return typeof value === 'string' && value.length <= 1400000 &&
    /^data:image\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)
}

export const MAX_RECEIPT_PDF_BYTES = 1000000
// Phone photos are 2-4 MB; anything far beyond that is refused before it is read into memory and decoded,
// so a huge or decompression-bomb image cannot take the tab down before the shrink step ever runs.
export const MAX_RECEIPT_IMAGE_BYTES = 12 * 1024 * 1024

export function isReceiptPdf(value) {
  if (typeof value !== 'string' || value.length > 1400000 ||
      !/^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/]*={0,2}$/.test(value)) return false
  try {
    const data = atob(value.split(',')[1])
    return data.length <= MAX_RECEIPT_PDF_BYTES && /^%PDF-\d\.\d/.test(data) && /%%EOF\s*$/.test(data.slice(-1024))
  } catch { return false }
}

export function cleanPaymentReference(value) {
  const digits = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'
  const text = typeof value === 'string' ? value.normalize('NFKC').trim().toUpperCase().replace(/[٠-٩۰-۹]/g, char => digits.indexOf(char) % 10).replace(/[\s-]/g, '') : ''
  return /^[A-Z0-9]{5,64}$/.test(text) ? text : ''
}

