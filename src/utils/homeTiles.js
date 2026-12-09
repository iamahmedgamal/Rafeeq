// Where the card of the day sits in the home tiles.
//
// Ahmed asked for two things in one breath: the card's colour is not to his taste, and it is not the most
// important thing on the screen, so put it down by «سفر وفلوس». It used to be its own wide amber card under the
// tile row. Now it is an ordinary tile in that row, immediately before سفر وفلوس, wearing the same shell as the
// tiles around it. The placement is a rule, not a hand-placed line, so it holds when the row changes: if
// سفر وفلوس is not there (a reordered home, a disabled tab) the card goes last rather than vanishing.
export function homeTilesWithDayCard(tiles, day, { showFamily = false } = {}) {
  const list = Array.isArray(tiles) ? tiles.filter(c => c && c.id) : []
  const base = list.filter(c => c.id !== 'cards' && !(showFamily && c.id === 'family'))
  if (!day || !day.id) return base
  const at = base.findIndex(c => c.id === 'abroad')
  if (at === -1) return [...base, day]
  return [...base.slice(0, at), day, ...base.slice(at)]
}

// نص المربّع: عنوان بطاقة النهارده، مش الاسم العام للقسم. أحمد 9 ديسمبر: «البطاقة الجديدة كل يوم لازم تبان في
// الرئيسية نفسها، مش بس في المعرض» — مع إنه رفض 8 ديسمبر إنها ترجع كارت كبير، فالمربّع فضل مكانه وحجمه.
export function dayCardTileTitle(dayCard, fallback) {
  // العنوان القصير (tile) هو اللي بيتكتب في المربّع، عشان ما يتقصّرش بنقط. العنوان الكامل للبطاقة وللمعرض.
  const tile = String((dayCard && dayCard.tile) || '').trim()
  const title = String((dayCard && dayCard.title) || '').trim()
  return tile || title || fallback
}
