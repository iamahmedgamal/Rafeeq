// Filters the /services/ directory in place. The list is server-rendered and stays that way: this only
// hides rows that do not match what is typed, so the page works the same with scripts off.
(function () {
  var input = document.getElementById('svc-filter')
  var list = document.getElementById('svc-list')
  var none = document.getElementById('svc-none')
  if (!input || !list) return
  var rows = Array.prototype.slice.call(list.children)
  var norm = function (text) {
    return String(text || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/\s+/g, ' ')
      .trim()
  }
  var text = rows.map(function (row) { return norm(row.textContent) })
  var apply = function () {
    var query = norm(input.value)
    var shown = 0
    rows.forEach(function (row, index) {
      var hit = !query || text[index].indexOf(query) > -1
      row.hidden = !hit
      if (hit) shown++
    })
    if (none) none.hidden = shown > 0
  }
  input.addEventListener('input', apply)
  input.addEventListener('search', apply)
  apply()
})()
