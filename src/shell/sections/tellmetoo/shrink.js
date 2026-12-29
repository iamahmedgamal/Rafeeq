// The server takes a profile picture up to 80 KB, so it is cut to a square and shrunk here first.
const SIDE = 480
const MOST = 80 * 1024
export async function shrink(file) {
  const image = await createImageBitmap(file).catch(() => null)
  if (!image) throw Object.assign(new Error('bad_picture'), { code: 'bad_picture' })
  const side = Math.min(image.width, image.height)
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE })
  const paint = canvas.getContext('2d')
  paint.fillStyle = '#fff'
  paint.fillRect(0, 0, SIDE, SIDE)
  paint.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE)
  for (const quality of [0.85, 0.7, 0.5, 0.3]) {
    const blob = await new Promise(resolve => { canvas.toBlob(resolve, 'image/jpeg', quality) })
    if (blob && blob.size <= MOST) return blob
  }
  throw Object.assign(new Error('too_large'), { code: 'too_large' })
}
