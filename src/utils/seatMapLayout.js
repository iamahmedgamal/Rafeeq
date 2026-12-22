// The bus as the operator draws it. Go Bus answers one row per seat with PosX/PosY, the seat's pixel position in its own
// layout (server/_liveBus.js keeps them as x/y), so the screen can draw the real bus instead of inventing a grid.
//
// Two things are filtered rather than drawn: a row with no seat number (SeatNo 0) is the front of the bus, not a seat,
// and a seat without a position cannot be placed - it is counted, never guessed into a cell (Ahmed, 22 Dec 2026:
// no invented map, no invented seat).
export const SEAT_SIZE = 34
export const SEAT_GAP = 6

export function seatMapLayout(seats = []) {
  const placed = []
  if (!Array.isArray(seats)) seats = []
  let unplaced = 0
  for (const seat of seats) {
    const no = Number(seat?.no)
    // Number(null) is 0, which would place a seat with no position at the front-left corner: read the raw value first.
    const x = seat?.x == null ? NaN : Number(seat.x)
    const y = seat?.y == null ? NaN : Number(seat.y)
    if (!Number.isSafeInteger(no) || no < 1) continue
    if (!Number.isFinite(x) || !Number.isFinite(y) || y < 0) { unplaced += 1; continue }
    placed.push({ no, x, y, taken: seat?.taken === true, unknown: seat?.taken !== true && seat?.taken !== false, priceEgp: Number.isFinite(seat?.priceEgp) ? seat.priceEgp : null })
  }
  if (!placed.length) return { width: 0, height: 0, cells: [], unplaced, free: 0, taken: 0 }
  const minX = Math.min(...placed.map(seat => seat.x))
  const minY = Math.min(...placed.map(seat => seat.y))
  const maxX = Math.max(...placed.map(seat => seat.x))
  const maxY = Math.max(...placed.map(seat => seat.y))
  const cells = placed.map(seat => ({ ...seat, left: seat.x - minX, top: seat.y - minY }))
  return {
    width: maxX - minX + SEAT_SIZE,
    height: maxY - minY + SEAT_SIZE,
    cells,
    unplaced,
    free: placed.filter(seat => seat.taken === false).length,
    taken: placed.filter(seat => seat.taken === true).length
  }
}
