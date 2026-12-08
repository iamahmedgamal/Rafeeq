export const FULL_DOCUMENT = [[0, 0], [100, 0], [100, 100], [0, 100]]
export const DEFAULT_DOCUMENT_CORNERS = [[4, 4], [96, 4], [96, 96], [4, 96]]

export function documentTransform(points, width, height, maxEdge = 1500) {
  if (!Number.isFinite(width) || width < 1 || !Number.isFinite(height) || height < 1 || points.length !== 4 ||
      points.some(pair => pair.length !== 2 || pair.some(value => !Number.isFinite(value) || value < 0 || value > 100))) return null
  const corners = points.map(([x, y]) => [x * (width - 1) / 100, y * (height - 1) / 100])
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = corners
  const at = index => corners[index % 4]
  for (let index = 0; index < 4; index++) {
    const [[x1,y1],[x2,y2],[x3,y3]] = [at(index),at(index+1),at(index+2)]
    if ((x2-x1)*(y3-y2)-(y2-y1)*(x3-x2) <= 1) return null
  }
  const sx = ax - bx + cx - dx
  const sy = ay - by + cy - dy
  const qx = bx - cx
  const qy = by - cy
  const rx = dx - cx
  const ry = dy - cy
  const determinant = qx * ry - qy * rx
  if (Math.abs(determinant) < 1) return null
  const g=(sx * ry - sy * rx) / determinant
  const h=(qx * sy - qy * sx) / determinant
  const distance = (from,to) => Math.hypot(at(from)[0]-at(to)[0],at(from)[1]-at(to)[1])
  const targetW = Math.max(distance(0,1),distance(2,3))
  const targetH = Math.max(distance(0,3),distance(1,2))
  const scale = Math.min(1, maxEdge / Math.max(targetW, targetH))
  const outWidth = Math.max(2,Math.round(targetW*scale)+1)
  const outHeight = Math.max(2,Math.round(targetH*scale)+1)
  const a = bx - ax + g*bx
  const b = dx - ax + h*dx
  const d = by - ay + g*by
  const e = dy - ay + h*dy
  return {
    width:outWidth,height:outHeight,
    map(u,v) {
      const n = g*u+h*v+1
      return [(a*u+b*v+ax)/n,(d*u+e*v+ay)/n]
    }
  }
}

export async function rotateDocument(source, degrees) {
  const image = new Image()
  image.src = source
  await image.decode()
  const vertical = degrees % 180 !== 0
  const canvas = document.createElement('canvas')
  canvas.width = vertical ? image.height : image.width
  canvas.height = vertical ? image.width : image.height
  const context = canvas.getContext('2d', { willReadFrequently:true })
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate(degrees * Math.PI / 180)
  context.drawImage(image, -image.width / 2, -image.height / 2)
  return canvas
}

export function scanDocument(canvas, points, enhance) {
  const transform = documentTransform(points,canvas.width,canvas.height)
  if (!transform) throw new Error('corners')
  const image = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
  const output = document.createElement('canvas')
  output.width=transform.width
  output.height=transform.height
  const context = output.getContext('2d')
  const result = context.createImageData(output.width,output.height)
  for (let y=0;y<output.height;y++) {
    for (let x=0;x<output.width;x++) {
      const [px,py]=transform.map(x/(output.width-1),y/(output.height-1))
      const ux=Math.max(0,Math.min(canvas.width-1,Math.round(px)))
      const uy=Math.max(0,Math.min(canvas.height-1,Math.round(py)))
      const src=(uy*canvas.width+ux)*4
      const dst=(y*output.width+x)*4
      for (let channel=0;channel<3;channel++) {
        const value=(image.data[src+channel]*image.data[src+3] + 255*(255-image.data[src+3])) / 255
        result.data[dst+channel]=enhance?128+(value-128)*1.23:value
      }
      result.data[dst+3]=255
    }
  }
  context.putImageData(result,0,0)
  return output.toDataURL('image/jpeg',0.84)
}
