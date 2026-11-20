export function isReceiptImage(value) {
  return typeof value === 'string' && value.length <= 220000 &&
    /^data:image\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value)
}
