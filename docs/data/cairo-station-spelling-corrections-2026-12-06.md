# Cairo station spelling: corrections applied on 2026-12-06

Canonical spelling is the printed spelling of `ma7tat.pdf` («المحطات النهائية بنطاق محافظة القاهرة», هيئة النقل العام بالقاهرة, printed update 20 October 2025, 67 terminals). Every variant below was found by comparing route segments against that list; nothing was normalised on a guess.

**Totals:** 29 distinct variant strings mapped onto 18 canonical terminals · 103 segment replacements · 92 rows changed (of 218 line rows: 149 nakl3am + 69 bus.pdf).

**Where the change lives:** in `cairoBusTariffLines.js` and `cairoCtaRoutes.js` the field `route` now carries the canonical spelling, `routePrinted` keeps the document text exactly as printed, and `stationSpellingFixes` on each row lists every segment changed with its terminal id. The pre-join files are in `backup-prejoin/`.

Matching rule: same word after unifying أ/إ/آ → ا, ى → ي, ة → ه, dropping the definite article where it does not change the word, ignoring tatweel, harakat and bidi marks, and treating brackets and their spacing as equal. A segment is only rewritten when it matches one canonical terminal exactly under that rule. Segments that differ by a type word (مساكن / مدينة / ميدان) or that drop the (1)/(2) suffix were **not** rewritten; they are listed at the end as open questions.

## Variants changed

| canonical (ma7tat) | printed variant | rows | documents | affected rows |
| --- | --- | --- | --- | --- |
| العباسية | عباسية | 22 | bus.pdf + nakl3am | nakl3am 43, nakl3am 132, nakl3am 356, nakl3am 400, nakl3am 922, nakl3am 955, nakl3am 1001, nakl3am 1019, nakl3am 1064, nakl3am 1097, nakl3am 1105, nakl3am 1121, bus هيئة النقل العام 59, bus هيئة النقل العام 118, bus هيئة النقل العام 828, bus هيئة النقل العام 1056, bus هيئة النقل العام 1083, bus هيئة النقل العام 1100, bus هيئة النقل العام 1102, bus هيئة النقل العام 1106, bus هيئة النقل العام 1118, bus هيئة النقل العام /500 |
| أحمد حلمى | احمد حلمى | 14 | bus.pdf + nakl3am | nakl3am /8, nakl3am 38, nakl3am 824, nakl3am 888, nakl3am 967, nakl3am 988, nakl3am 1024, nakl3am 1055, nakl3am 1132, bus هيئة النقل العام 59, bus هيئة النقل العام 1020, bus هيئة النقل العام 1054, bus هيئة النقل العام /134, bus هيئة النقل العام //173 |
| أحمد حلمى | أحمد حلمي | 6 | bus.pdf + nakl3am | nakl3am 366, nakl3am 1104, nakl3am 1128, nakl3am 1144, bus هيئة النقل العام 1089, bus هيئة النقل العام 1092 |
| أحمد حلمى | احمد حلمي | 5 | nakl3am | nakl3am 28, nakl3am 290, nakl3am 407, nakl3am 820, nakl3am 923 |
| العتبة (الجنينة) | عتبة (الجنينة) | 10 | bus.pdf + nakl3am | nakl3am 69, nakl3am //69, nakl3am 212, nakl3am 216, nakl3am /216, nakl3am 917, nakl3am 918, nakl3am 967, bus هيئة النقل العام 930, bus هيئة النقل العام /104 |
| العتبة (الجنينة) | عتبة ( الجنينة ) | 1 | bus.pdf | bus هيئة النقل العام 200 |
| العتبة (الجراج) | عتبة (الجراج) | 5 | nakl3am | nakl3am 43, nakl3am 106, nakl3am 1009, nakl3am 1012, nakl3am 1069 |
| العتبة (الجراج) | عتبه (الجراج) | 2 | nakl3am | nakl3am 7, nakl3am 997 |
| العتبة (الجراج) | عتبة ( الجراج ) | 1 | bus.pdf | bus هيئة النقل العام 166 |
| العتبة (الجراج) | العتبة ( الجراج ) | 1 | bus.pdf | bus هيئة النقل العام 1004 |
| عبد المنعم رياض (2) | عبد المنعم رياض ( 2 ) | 5 | bus.pdf | bus هيئة النقل العام 323, bus هيئة النقل العام 828, bus هيئة النقل العام 1056, bus هيئة النقل العام /105, bus هيئة النقل العام /943 |
| عبد المنعم رياض (2) | عبد المنعم رياض( 2 ) | 3 | bus.pdf | bus هيئة النقل العام 1007, bus هيئة النقل العام 1083, bus هيئة النقل العام 1102 |
| عبد المنعم رياض (1) | عبد المنعم رياض ( 1 ) | 4 | bus.pdf | bus هيئة النقل العام 351, bus هيئة النقل العام 1025, bus هيئة النقل العام 1137, bus هيئة النقل العام /109 |
| عبد المنعم رياض (1) | عبد المنعم رياض( 1 ) | 2 | bus.pdf | bus هيئة النقل العام 122, bus هيئة النقل العام 1013 |
| عبد المنعم رياض (1) | عبد المنعم رياض 1 | 1 | bus.pdf | bus هيئة النقل العام 215 |
| الأباجية | الاباجية | 3 | nakl3am | nakl3am 923, nakl3am 1088, nakl3am 1090 |
| الأباجية | الاباجيه | 1 | nakl3am | nakl3am 20 |
| الحي السابع | الحى السابع | 3 | bus.pdf | bus هيئة النقل العام 1006, bus هيئة النقل العام 1050, bus هيئة النقل العام 1053 |
| مدينة معا | مدينة معاً | 2 | nakl3am | nakl3am خدمة, nakl3am خدمة |
| مساكن الماظة | مساكن ألماظة | 2 | nakl3am | nakl3am 927, nakl3am 1011 |
| مساكن شيراتون | مساكن الشيراتون | 2 | bus.pdf + nakl3am | nakl3am 1146, bus هيئة النقل العام /500 |
| ابو وافية | أبو وافية | 1 | bus.pdf | bus هيئة النقل العام 170 |
| التجمع الأول | التجمع الاول | 1 | nakl3am | nakl3am 1019 |
| الحي الثامن | الحى الثامن | 1 | bus.pdf | bus هيئة النقل العام 59 |
| الروبيكي | الروبيكى | 1 | nakl3am | nakl3am خدمة |
| الطوب الرملي | الطوب الرملى | 1 | nakl3am | nakl3am /80 |
| المظلات | مظلات | 1 | nakl3am | nakl3am 16 |
| مدينة السلام (سبيكو) | مدينة السلام (سبيكو ) | 1 | nakl3am | nakl3am 1148 |
| مدينة السلام (سبيكو) | مدينة السلام سبيكو | 1 | bus.pdf | bus هيئة النقل العام 1004 |

## Not changed, needs a decision

These print a station name that is close to a canonical terminal but not identical under the rule above. Each is left exactly as printed.

| printed segment | rows | why it is not mapped |
| --- | --- | --- |
| عبد المنعم رياض | /8, 1024, هيئة النقل العام /31, هيئة النقل العام 1060 | the terminal list has two separate stations, «عبد المنعم رياض (1)» and «(2)»; this segment does not say which |
| ألماظة | 927 | a bare short form; the canonical terminal is «مساكن الماظة», and one route uses both «ألماظة» and «مساكن ألماظة», so they may be a district and a housing estate rather than one station |
| ميدان الحلمية | 1104, هيئة النقل العام 1005 | the terminal is «مساكن الحلمية»; a square and a housing estate are not proven to be the same stop |
| جامعة حلوان | خدمة | the terminal is «حلوان»; the university is a different stop from the district terminus |

## What this file does not do

- No geocoding. Neither governorate document prints coordinates and none were invented.
- No merging of rows: a variant rename never joins two lines or two stations into one row.
- No fare change: fares stay exactly as printed in the التعريفة column.

Machine-readable version of the same list: `cairo-station-spelling-corrections-2026-12-06.json` (29 entries with the row ids).
