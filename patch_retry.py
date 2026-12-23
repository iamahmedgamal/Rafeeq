import io

p = 'src/components/TransportPrices.jsx'
s = io.open(p, encoding='utf-8').read()

# 1. A retry counter, so a failed chunk can be asked for again without closing the section.
old_state = "  const [rowsErr,setRowsErr]=useState(false)"
new_state = """  const [rowsErr,setRowsErr]=useState(false)
  // A chunk that is not on the site yet (the index lands before its files) used to leave the person with a sentence and
  // no way forward except closing the section. The counter makes the same read run again on demand.
  const [retryTick,setRetryTick]=useState(0)"""
assert s.count(old_state) == 1
s = s.replace(old_state, new_state, 1)

# 2. The effect re-runs on the counter.
old_deps = "  },[mode,entry,dates,indexSource])"
new_deps = "  },[mode,entry,dates,indexSource,retryTick])"
assert s.count(old_deps) == 1
s = s.replace(old_deps, new_deps, 1)

# 3. The failed-chunk line offers the retry, and says it is retrying instead of looking stuck.
old_err = """      {entry&&rowsErr&&<p role="alert" className="text-rose-700 dark:text-rose-300">{ts('أسعار الخط ده ما اتحمّلتش. جرّب تاني.')}</p>}"""
new_err = """      {entry&&rowsErr&&<p role="alert" className="flex flex-wrap items-center gap-2 text-rose-700 dark:text-rose-300"><span>{ts('أسعار الخط ده ما اتحمّلتش. جرّب تاني.')}</span><button type="button" data-testid="transport-retry" onClick={()=>{setRowsErr(false);setRawRows(null);setRetryTick(n=>n+1)}} className="min-h-9 rounded-xl bg-brand/10 px-3 font-bold text-brand-ink dark:text-mint">{ts('إعادة المحاولة')}</button></p>}"""
assert s.count(old_err) == 1
s = s.replace(old_err, new_err, 1)

io.open(p, 'w', encoding='utf-8').write(s)
print('patched')
