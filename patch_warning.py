import io, json

# --- The screen says it out loud when the file it is showing is a day old.
p = 'src/components/TransportPrices.jsx'
s = io.open(p, encoding='utf-8').read()

s = s.replace("import {priceDatesFor,priceSets,readRange,snapshotKey} from '../utils/transportPriceDates'",
              "import {priceDatesFor,priceSets,readAgeHours,readIsStale,readRange,snapshotKey} from '../utils/transportPriceDates'", 1)

anchor = """      {rowsErr&&dates&&dates.travelDate&&"""
assert s.count(anchor) == 1
warning = """      {/* The refresh can stop without an error: a missed dispatch, a dead scheduler. A file that is more than a day old
          must say so on the screen instead of showing yesterday's numbers as today's (Ahmed, 23 Dec 2026). */}
      {readIsStale(index)&&<p role="status" data-testid="transport-stale-read" className="mt-2 rounded-xl bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{ts('آخر قراية للأسعار دي كانت قبل {hours} ساعة، فالأرقام مش النهاردة. راجعها قبل ما تعتمد عليها.',{hours:Math.floor(readAgeHours(index)||0)})}</p>}
"""
s = s.replace(anchor, warning + anchor, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# --- Its English line, in the dictionary ts() reads.
p = 'src/utils/i18nContent.js'
s = io.open(p, encoding='utf-8').read()
anchor2 = "  'إعادة المحاولة': 'Try again',"
assert s.count(anchor2) == 1
io.open(p, 'w', encoding='utf-8').write(s.replace(anchor2, anchor2 + "\n  'آخر قراية للأسعار دي كانت قبل {hours} ساعة، فالأرقام مش النهاردة. راجعها قبل ما تعتمد عليها.': 'These prices were last read {hours} hours ago, so the numbers are not today’s. Check them before you rely on them.',", 1))
print('patched')
