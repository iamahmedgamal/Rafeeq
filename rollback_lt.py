import io, re, sys

p = 'src/components/LifeTimeline.jsx'
s = io.open(p, encoding='utf-8').read()

# Simulate the pre-fix build: the screen's own sentences written straight in Arabic, with no language branch.
s2 = s.replace("return title || englishUiText('مستند في الخزنة', lang)", "return title || 'مستند في الخزنة'")
s2 = s2.replace("if (days < 0) return englishUiText('منتهي الصلاحية — يُنصح بالتجديد', lang)",
                "if (days < 0) return 'منتهي الصلاحية — يُنصح بالتجديد'")
s2 = s2.replace("return lang === 'en'\n    ? `${days} ${days === 1 ? 'day' : 'days'} left`\n    : `متبقي",
                "return false\n    ? `${days} ${days === 1 ? 'day' : 'days'} left`\n    : `متبقي")
s2 = s2.replace("if (locating) return englishUiText('جاري تحديد أقرب محطة...', lang)",
                "if (locating) return 'جاري تحديد أقرب محطة...'")
s2 = s2.replace("if (station) return lang === 'en' ? `Nearest station:",
                "if (station) return false ? `Nearest station:")
s2 = s2.replace("return englishUiText('تحديد أقرب محطة مترو لموقعي', lang)",
                "return 'تحديد أقرب محطة مترو لموقعي'")

assert s2 != s, 'rollback changed nothing'
io.open(p, 'w', encoding='utf-8').write(s2)
print('rolled back')
