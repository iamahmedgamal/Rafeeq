import io, subprocess, shutil

p = 'src/components/LifeTimeline.jsx'
original = io.open(p, encoding='utf-8').read()

spots = [
    ("vault title", "return title || englishUiText('مستند في الخزنة', lang)", "return title || 'مستند في الخزنة'"),
    ("expired label", "if (days < 0) return englishUiText('منتهي الصلاحية — يُنصح بالتجديد', lang)",
     "if (days < 0) return 'منتهي الصلاحية — يُنصح بالتجديد'"),
    ("days left plural", "return lang === 'en'\n    ? `${days} ${days === 1 ? 'day' : 'days'} left`\n    : `متبقي",
     "return false\n    ? `${days} ${days === 1 ? 'day' : 'days'} left`\n    : `متبقي"),
    ("station locating", "if (locating) return englishUiText('جاري تحديد أقرب محطة...', lang)",
     "if (locating) return 'جاري تحديد أقرب محطة...'"),
    ("station idle", "return englishUiText('تحديد أقرب محطة مترو لموقعي', lang)",
     "return 'تحديد أقرب محطة مترو لموقعي'"),
]

for name, old, new in spots:
    assert original.count(old) == 1, (name, original.count(old))
    io.open(p, 'w', encoding='utf-8').write(original.replace(old, new, 1))
    run = subprocess.run(['node', '--test', 'tests/arabicInEnglishUi20261223.test.mjs'],
                         capture_output=True, text=True)
    tail = [l for l in run.stdout.splitlines() if l.startswith('# fail') or 'Arabic on the English screen' in l]
    print(f'{name:20s} exit={run.returncode} {" | ".join(tail[:3])}')

io.open(p, 'w', encoding='utf-8').write(original)
run = subprocess.run(['node', '--test', 'tests/arabicInEnglishUi20261223.test.mjs'],
                     capture_output=True, text=True)
print('restored            exit=%d %s' % (run.returncode, [l for l in run.stdout.splitlines() if l.startswith('# ')][:3]))
