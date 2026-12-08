# gizaLines.json: corrections carried inside the data

Row count 475. Rows carrying stops 69. Stop entries 763. Rows carrying a correction record of their own 35. Every correction was read from the rendered page, never from the text layer.

## Applied 2026-12-06, after the first gizaLines.json build

| row id | change | page |
|---|---|---|
| sharekat/ahlia/7 | زينين -> زنين (reverted) | 2 |
| sharekat/ahlia/12 | زينين -> زنين (reverted) | 3 |
| sharekat/ahlia/17 | زينين -> زنين (reverted) | 4 |
| sharekat/ahlia/25 | زينين -> زنين (reverted) | 4 |
| sharekat/ahlia/26 | زينين -> زنين (reverted) | 5 |
| sharekat/ahlia/28 | زينين -> زنين (reverted) | 5 |
| sharekat/ahlia/29 | زينين -> زنين (reverted) | 5 |
| sharekat/ahlia/12 | ابني -> انبى | 3 |
| sharekat/ahlia/17 | ابني -> انبى | 4 |
| sharekat/ahlia/25 | اول عباس العقاد -> اول عباس | 4 |
| sharekat/ahlia/25 | اول مكرم عبيد -> اول مكرم | 4 |
| sharekat/ahlia/30 | سيق -> سيتى | 5 |
| sharekat/ahlia/9 | route: البيان->البيبان, added الاباجيه, الاوتوستراد->الاتوستراد | 3 |
| sharekat/ahlia/14 | route: البيان->البيبان, added الاباجيه, الاوتوستراد->الاتوستراد | 3 |
| sharekat/ibrahimia/1 | route البهوي -> البوهي | 8 |
| sharekat/ibrahimia/2 | route درب لاند -> دريم لاند | 8 |
| sharekat/tv/1 | route ميسيس -> رمسيس | 7 |
| sharekat/tv/2 | route ميسيس -> رمسيس | 7 |
| sharekat/tv/3 | stops العاز -> الغاز | 7 |
| sharekat/ahlia/19 | زينين -> زنين | 4 |
| sharekat/ahlia/7 | stops الحكمه -> المحكمه | 2 |
| sharekat/ilarco/2 | stops الكت كات -> الكيت كات | 8 |

## Applied 2026-12-06, second pass (pages 3, 4, 6, 8, 9)

| row id | change | page |
|---|---|---|
| sharekat/ahlia/45 | stops: سفير م. تريامف split into two stops, سفير and م. تريامف, as the page prints them | 6 |
| sharekat/ahlia/46 | stops: خلفاوي -> الخلفاوي | 6 |
| sharekat/fatimia/1 | route: ربع الجيزى -> ربيع الجيزى (the stops array already had ربيع) | 8 |
| sharekat/fatimia/3 | route and stops: ام حنان -> ام خنان | 8 |

## Dropped duplicates (page 3)

Page 3 prints one table of rows 8 to 12, then a second table with its own header that prints rows 8 to 11 again as rows 13 to 16, character for character the same text and the same vehicle count in each case. They are not two different services. The second copies are dropped from the data rather than published as four extra lines; the first copies (rows 8 to 11) stay.

| dropped id | printed row | duplicate of | page | evidence |
|---|---|---|---|---|
| sharekat/ahlia/13 | 13 | sharekat/ahlia/8 | 3 | z-p3-tbl2.png |
| sharekat/ahlia/14 | 14 | sharekat/ahlia/9 | 3 | z-p3-tbl2.png |
| sharekat/ahlia/15 | 15 | sharekat/ahlia/10 | 3 | z-p3-tbl2.png |
| sharekat/ahlia/16 | 16 | sharekat/ahlia/11 | 3 | z-p3-tbl2.png |

The dropped rows are kept verbatim under meta.droppedDuplicates in gizaLines.json, so the removal can be reversed without a re-read.

## Checked this pass and left unchanged

Page 6 rows 36 to 44 match the data exactly, including المحكمه on row 41 and the vehicle counts. Page 4 rows 20 to 24 match, including مساكن أملاطه on rows 21 to 23. Page 3 row 12 reads باب تجاره, not بحاره, so the stored form stands. Page 6 row 43 reads حسين مهران, which is what the data holds. Page 8 rows 2 and 4 match. Page 8 row 1 and page 9 row 5 of فاطمية match once the two fixes above are applied, and page 9 rows 1 to 4 of شركة الدلتا match as stored. Page 5 row 28 line 2 reads صلاح سالم at 9x; the stored form stands.

## Applied in patches 1 to 3

| row id | field | stored before | stored now | page |
|---|---|---|---|---|
| sharekat/ahlia/3 | route:ختيم | ختيم | reverted to the printed form | [2] |
| sharekat/ahlia/3 | to | ختيم | كتيبم | [2] |
| sharekat/ahlia/7 | route:زنين | زنين | reverted to the printed form | [2] |
| sharekat/ahlia/12 | route:زنين | زنين | reverted to the printed form | [3] |
| sharekat/ahlia/17 | route:زنين | زنين | reverted to the printed form | [4] |
| sharekat/ahlia/18 | route:الشوربجى | الشوربجى | الشوريجى | [4] |
| sharekat/ahlia/19 | routeFromStops | العتبه | التبه | [4] |
| sharekat/ahlia/19 | to | العتبه | التبه | [4] |
| sharekat/ahlia/25 | route:زنين | زنين | reverted to the printed form | [4] |
| sharekat/ahlia/26 | route:الشوربجى | الشوربجى | reverted to the printed form | [5] |
| sharekat/ahlia/26 | route:شارع التربعه | شارع التربعه | reverted to the printed form | [5] |
| sharekat/ahlia/26 | route:جامع ابو الحنا | جامع ابو الحنا | reverted to the printed form | [5] |
| sharekat/ahlia/26 | route:زنين | زنين | reverted to the printed form | [5] |
| sharekat/ahlia/28 | route:زنين | زنين | reverted to the printed form | [5] |
| sharekat/ahlia/29 | route:الشوربجى | الشوربجى | reverted to the printed form | [5] |
| sharekat/ahlia/29 | route:شارع التربعه | شارع التربعه | reverted to the printed form | [5] |
| sharekat/ahlia/29 | route:جامع ابو الحنا | جامع ابو الحنا | reverted to the printed form | [5] |
| sharekat/ahlia/29 | route:زنين | زنين | reverted to the printed form | [5] |
| service_vehicles/srv_routes/4 | route | ميدان الجيزه-امبايه | ميدان الجيزه-امبابه | 1 |

## Reverted

Patch 3 changed زنين to زينين on seven rows, and the same wrong form sat in one more (ahlia/19). A re-read of pages 2, 3, 4 and 5 at 300 dpi shows all eight print زنين. All eight are back to زنين.

Endpoint fields (from, to) equal the first and last entry of each row stops array.

## Left as printed

The documents print their own variant spellings and they are kept: مسيس (not رمسيس) on pages 2 to 5, لسيده زينب, لبقصر العينى, جامع لبنات, لاروض الفرج, ابن حكم, and العتبه and التبه as separate stops. A near-duplicate scan flagged these; none is damage, and normalising them would break the page truth. The فاطمية rows keep the ي ending in their stops (الزراعي, القصر العيني, ربيع الجيزي) because that is how they were read; it is a cosmetic difference from the ى used elsewhere and is not an error.

## Applied 2026-12-06, third pass: mawaqef-ashwa2eya.pdf, all 12 pages

All 118 rows of this document (random_dakhel 1-67, random_aqalim 1-51) were compared token by token against 300 dpi renders. 18 rows carried a wrong name; 25 fields were corrected.

| row id | change | page |
|---|---|---|
| random_dakhel/23 | route: الكيكات -> الكيتكات | 3 |
| random_dakhel/28 | stop and address: السیما -> السينما | 3 |
| random_dakhel/33 | stop: التحرير جوار -> التحرير بجوار | 4 |
| random_dakhel/33 | address: جبار -> بجوار | 4 |
| random_dakhel/35 | stop and address: الكيكات -> الكيتكات | 4 |
| random_dakhel/39 | count cell: recorded as ( ٦ اتوبيسات ) with a note; the parenthetical word is printed with overlapping glyphs and is not readable | 5 |
| random_dakhel/44 | route: الكيكات -> الكيتكات | 5 |
| random_dakhel/46 | route: المروطيه هر -> المروطيه هرم | 5 |
| random_dakhel/48 | stop and address: الومد -> الرمد | 6 |
| random_dakhel/49 | address: الومد -> الرمد | 6 |
| random_dakhel/51 | stop and route: الكيكات -> الكيتكات | 6 |
| random_aqalim/15 | address: الطسبعه -> الضبعه | 9 |
| random_aqalim/18 | route: التتبن -> التبين | 9 |
| random_aqalim/20 | stop and address: حرزا -> جرزا | 9 |
| random_aqalim/21 | route: يدف -> بيدف | 9 |
| random_aqalim/24 | stop and route: التتبن -> التبين | 9 |
| random_aqalim/25 | route: التتبن -> التبين | 10 |
| random_aqalim/29 | route: التتبن -> التبين | 10 |
| random_aqalim/39 | removed a printedCountText and countNote copied in error from random_dakhel/39; the page prints 40 in this cell | 11 |

Five rows print التبين and had التتبن (dakhel 25, aqalim 18, 24, 25, 29); five print الكيتكات and had الكيكات (dakhel 23, 35, 44, 51). Both are the same damage as the earlier sharekat pass and came from the text layer, not from the page.

Checked clean on all 118 rows: the sector cells (قطاع غرب, شمال, وسط, جنوب, الهرم, كرداسه, اوسيم, العياط, البدرشين, الواحات, الحوامديه, ابو النمرس, الصف, اطفيح, منشأة القناطر), the runs where the merged sector cell is not reprinted across a page break, every vehicle count, every address and stop cell, the section heading المواقف العشوائيه بالاقاليم with its own column headers, and the source line on page 12.

## Applied 2026-12-06, fourth pass: mawaqef-motawara.pdf, pages 1-6

Rows 1-13 of mut_dev and mut_taqneen (page 1 to page 6) compared against 300 dpi renders. One row was wrong.

| row id | change | page |
|---|---|---|
| mut_taqneen/12 | route: شن البوهى -> ش البوهى, قيل -> قبل, دخله -> دخلة, القوميه -> القومية | 5 |

The rest of pages 1-6 is clean, including mut_dev/1 and 2 (the first section, المواقف التي تم تطويرها), the section heading on page 2, the column set on page 6 (الموقف، الخطوط العامله بالموقف، عدد السيارات), and the three mut_eskan rows whose count cell prints "١٦٠ سياره", "٢٣٠ سياره" and "١٠٠ سياره".

## Applied 2026-12-06, fourth pass continued: mawaqef-motawara.pdf, pages 7-13

> **SUPERSEDED 2026-12-06, do not use the area numbers in this section.** The five-digit areas below (٢١٢٠٠ / ٢٤٢٠٠ / ٢٥٠٠٠) are wrong. The correct values are in the section «عكس تصحيح: خانات المساحة» near the end of this file, and the file itself carries the corrected values. The table is kept for history only.

Pages 7-13 read at 300 dpi, half-page renders, then the numeric cells re-read as single-cell crops. Seven rows changed, one row added.

| row id | change | page |
|---|---|---|
| mut_haya2/5 | area ١٢٠٠ م٢ -> ٢١٢٠٠ م٢ | 9 |
| mut_haya2/6 | area ١٢٠٠ م٢ -> ٢١٢٠٠ م٢ | 9 |
| mut_aqalim/7 | area ١٢٠٠ م٢ -> ٢١٢٠٠ م٢ | 12 |
| mut_aqalim/8 | area ١٢٠٠ م٢ -> ٢١٢٠٠ م٢ | 12 |
| mut_haya2/8 | new row, page 10: موقف الديسيمى بالصف, area ٢٤٢٠٠ م٢, vehicles 10, printed note items 1-5 | 10 |
| mut_aqalim/9 | area and vehicles were recorded empty: ٢٤٢٠٠ م٢ and 10; the lines cell holds the printed note items 6-10, not routes | 12 |
| mut_taqneen/12 | route: شن -> ش, قيل -> قبل, دخله -> دخلة, القوميه -> القومية | 5 |

Page 10 holds one row only, numbered 8, in the same column set as the حياه كريمه second table with no new section heading. The two earlier reads never reached page 10, so that printed row was missing and the regional table's row 9 carried its note. Both are kept as separate rows with their own page and their own printed values, the same way rows 3-7 of the regional table are kept beside their twins in the حياه كريمه table. No sameStopAs link was added between mut_haya2/8 and mut_aqalim/9, and none should be added later. The names differ by a letter (الديسيمى / الديسى), the document never says they are one stand, and two rows with two pages are the correct shape. Leaving them unlinked was confirmed as the decision on 2026-12-06; do not merge them on the resemblance of the names.

The area column is the damaged part of this document. Every area cell was read again as its own crop. Six were four-digit reads of five-digit numbers, the same defect already seen in the official-parking document. These areas were re-read and match what was held: ٢٤٠٠ / ١١٥٠ / ١٥٣٠ (haya2 1-3), ٢٥٠٠٠ (haya2 7), ٢٧٠ / ٦٠٠ / ٢٤٠٠ / ١١٥٠ / ١٥٣٠ (aqalim 1-5).

Rows checked and unchanged: mut_haya1 1-8 (page 7-8; that table prints no area or vehicles columns, so the nulls there are the table's shape), mut_haya2 1-4 and 7, mut_aqalim 1-6 and 10, and the vehicles counts 35 / 100 / 100 / 25 / 25 / 280 / 10 / 25 / 40 / 35 / 100 / 100 / 10.

## 2026-12-06 — عكس تصحيح: خانات المساحة في «المواقف الرسمية للسرفيس» و«المواقف المطورة»

هذا القسم يعكس تصحيحًا سابقًا في الملف نفسه. القسم الذي يعكسه هو «Applied 2026-12-06, fourth pass continued: mawaqef-motawara.pdf, pages 7-13» أعلاه، وقد وُسم هناك بأنه مُلغى العمل به. أما جدول «المواقف الرسمية» فأرقامه الخاطئة مسجلة في corrections داخل المستند نفسه وفي سجل التصحيح في الملف.

الخطأ: خانات المساحة في هذين المستندين تطبع الوحدة داخل الخانة («١٢٠٠ م٢»). قراءة سابقة عدّت حرف ٢ من الوحدة وحرف «م» رقمين، فأنتجت أعدادًا خمسية: ٢١٢٠٠ و٢٤٢٠٠ و٢٥٠٠٠ و٢٦٠٠٠ و٢٤٠٠٠. القيم الصحيحة أقل بمقدار رقم واحد في كل خانة.

كيف حُسم: قياس هندسي لخانة المساحة وحدها في كل صفحة (عدد الكتل المنفصلة وعرض كل كتلة وارتفاع الخانة). خانة المساحة في هذه المستندات تظهر ست كتل (٢، م، ثم أربعة أرقام) أو خمس كتل (٢، م، ثم ثلاثة أرقام) بارتفاع 43 بكسل، وخانة عدد السيارات تظهر كتلتين أو ثلاثًا بارتفاع 28 بكسل. القياس طُبِّق على كل صفوف المستندين لا على الصفوف المشكوك فيها فقط.

الصفوف المصححة (12 صفًّا):

| الصف | كان | صار |
| --- | --- | --- |
| official_parking/park_herm/1 (ص3) | ٢٦٠٠٠ م٢ | ٦٠٠٠ م٢ |
| official_parking/park_herm/2 (ص4) | ٢٤٠٠٠ م٢ | ٤٠٠٠ م٢ |
| official_parking/park_regions/5 (ص6) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| official_parking/park_regions/6 (ص6) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| official_parking/park_regions/7 (ص6) | ٢٤٢٠٠ م٢ | ٢٤٠٠ م٢ |
| awkaf_mutawara/mut_haya2/5 (ص9) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| awkaf_mutawara/mut_haya2/6 (ص9) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| awkaf_mutawara/mut_haya2/7 (ص9) | ٢٥٠٠٠ م٢ | ٥٠٠٠ م٢ |
| awkaf_mutawara/mut_haya2/8 (ص10) | ٢٤٢٠٠ م٢ | ٢٤٠٠ م٢ |
| awkaf_mutawara/mut_aqalim/7 (ص12) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| awkaf_mutawara/mut_aqalim/8 (ص12) | ٢١٢٠٠ م٢ | ١٢٠٠ م٢ |
| awkaf_mutawara/mut_aqalim/9 (ص12) | ٢٤٢٠٠ م٢ | ٢٤٠٠ م٢ |

العكس المطبوع في صفحة 6 من «المواقف الرسمية» حقيقي ولم يتغير: عنوان العمود «عدد السيارات» وتحته «١٢٠٠ م٢»، وعنوان «المساحة م٢» وتحته ٢٥. القيم في الصفوف نُقلت بحسب دلالتها (المساحة ١٢٠٠/١٢٠٠/٢٤٠٠، السيارات 25/25/10)، والمطبوع محفوظ في printedArea و printedVehicles. التصحيح الوحيد على القراءة السابقة هو عدد أرقام خانة المساحة لا موقعها.

خانات المساحة الأخرى في المستندين قِيست في الجولة نفسها وطابقت المحمول: المواقف الداخلية 1-11 (٧٠٠ / ١١٠٠ / ١١٦٠ / ١٠٥٠ / ٢٥٢٥ / ١٢٠٠ / ٢٧٠٠ / ٢٥٠٠ / ٢٢٠٠ / ١٥٠٠ / ٤٨٠٠)، قطاع الهرم 3 و4 (٢٣٠٠، ١٤ الف م٢)، المواقف الرسميه للاقاليم 1-4 (٢٧٠ / ٦٠٠ / ٢٤٠٠ / ١١٥٠)، حياه كريمه 1-3 (٢٤٠٠ / ١١٥٠ / ١٥٣٠)، الاقاليم 1-5 (٢٧٠ / ٦٠٠ / ٢٤٠٠ / ١١٥٠ / ١٥٣٠).

## 2026-12-06 — coop_assoc و mawqaf_mahwar: مقارنة كاملة

### coop_assoc (صفحتان، ١٠ صفوف)
جدول نقل الركاب صفان وإجماليه المطبوع ٤٥ = ١٩+٢٦، والانتاجية خمسة صفوف (١٧٠ / ٢٦ / ٨ / ٦٥ / ١٩)، والاجتماعية ثلاثة أسطر (١٣٠ / ٢٥ / ١٤٠). كل الأسماء والأرقام طابقت المحمول إلا سطرًا واحدًا:

| الصف | كان | صار |
| --- | --- | --- |
| coop_passenger/2 | الصف/كيتكات /اوراق | الصف/كيتكات /وراق |

المطبوعة «وراق» بلا ألف (قص خانة الخط عند 2x، z-ca-p1r2lines.png). الجمعية نفسها على سطرين في جدول الاجتماعية («جمعية نقل الركاب بأم خنان» بإجماليين منفصلين ١٣٠ و٢٥، والرقم المطبوع ١ في السطرين) محفوظة كما هي: سطران لكل واحد إجماليه، لا يُجمعان.

### mawqaf_mahwar (صفحتان، ١٢ صفًّا)
جدول المحور ٧ صفوف، إجماليه المطبوع ٢٥٩ = مجموع الصفوف (٧١+٧٧+٥٢+١٣+٣٢+٧+٧)، وكل الأسماء والأرقام مطابقة.

جدول المنيب ٥ صفوف. إجمالي عمود الميكروباص المطبوع ١٥٧٦ مطابق لمجموع الخانات، وإجمالي عمود البيجو المطبوع ٩١٣ مطابق لمجموع الخانات. عمود الإجماليات لا يطابق: مجموع إجماليات الأسطر المطبوعة ٣٥٩+١١١٣+٧٥٥+١٠٨+١٥٥ = ٢٤٩٠، والإجمالي العام المطبوع ٢٤٨٩. السبب سطر واحد: القوصيه تطبع ٩٩ و٥٥ في خانتيه و«١٥٥» في خانة إجماليه، ومجموع خانتيه ١٥٤. المحمول ١٥٤ (تشهد له الخانتان والإجمالي العام)، والمطبوع في الخانة محفوظ في printedTotal، والتعارض في arithmeticNote داخل الصف. سطر سوهاج تعارضه من النوع نفسه ومحفوظ بالطريقة نفسها.

تعارض واحد داخل المستند نفسه، مسجل ولم يُخفَ: سطر سوهاج (menib_saeed/2) يطبع في خانة البيجو «٣٦٧»، لكن إجمالي السطر المطبوع «١١١٣» وإجمالي عمود البيجو «٩١٣» لا يستقيمان إلا بـ«٢٦٧» (٨٤٦+٢٦٧=١١١٣، و٣٥٢+٢٦٧+٢٠٥+٣٤+٥٥=٩١٣). المحمول ٢٦٧ لأن مطبوعين اثنين في المستند يشهدان له، والمطبوع في الخانة محفوظ في printedPeugeot مع تعارض مسجل في arithmeticNote. هذا ليس خطأ قراءة: الخانة قُرئت عند تكبير 3x (z-mm-r2.png) وهي تطبع ٣٦٧ فعلًا.

## 2026-12-06 — khotoot_jadida: كل الصفحات الثلاث عشرة و١٢٠ صفًّا

قُرئت الصفحات الثلاث عشرة كلها من تصيير نصف صفحة، وقُوبل كل صف بثلاث خانات. كل جدول في المستند (أربعة عشر جدولًا) يطبع إجماليًا، وكل إجمالي طابق مجموع صفوفه: منيب ضواحي ١٤٨٧، ارض اللواء ٢٤١، موقف الصباح ٤٣، المنصورية ١ ٧٥١، المنصورية ٢ ١٤٥٦، الواحات ٤٧، ٦ اكتوبر ٢٩١، البدرشين ٢٠٠، اوسيم ٥٨، منشأة القناطر ١٤، منوعة ١٥٠، العياط ٥٧، الصف ١١٣، الفيوم ١٢٤٧. هذا تحقق من جهة المستند على كل صف، لا قراءة ثانية بالعين فقط.

عشرة حقول في عشرة صفوف صُححت:

| الصف | الحقل | كان | صار |
| --- | --- | --- | --- |
| menib_dawahi/18 | من | محطة المنيب | منيب |
| menib_dawahi/19 | من | محطة المنيب | منيب |
| menib_dawahi/20 | من | محطة المنيب | المنيب |
| sabah_mansouriya/1-4 | من | موقف الصباح | موقف مريوطيه |
| sabah_mansouriya/1 | الى | هايز محور/زايد | هاير محور/زايد |
| menib_dawahi/20 | الى | هايز الشيخ زايد | هاير الشيخ زايد |
| wahat/1 | من/الى | الواحات البحريه ← الفيوم | موقف الفيوم ← الواحات البحريه |

سببان مختلفان:

1. **منيب (صفحة 2).** الصفحة تطبع ثلاث صيغ في جدول واحد: «محطة المنيب» في السطرين 16 و17، و«منيب» في 18 و19، و«المنيب» في 20. القراءة السابقة وحّدت الثلاثة على الصيغة الأولى. الصيغ المطبوعة محفوظة كما هي (z-kj-p2from.png عند 600 نقطة/بوصة).

2. **موقف مريوطيه (صفحة 3).** عنوان الجدول يقول «موقف الصباح»، لكن خانة «من» في الأسطر الأربعة تطبع «موقف مريوطيه». القراءة السابقة أخذت الاسم من العنوان بدل الخانة.

3. **هاير (صفحة 3).** الحرف الأخير في «هاير» ر بلا نقطة فوقه، مؤكَّد عند 600 نقطة/بوصة (z-kj-haiz600.png)، والاسم الشائع للمحور «هايز». المحمول هو المطبوع، والفرق مسجل هنا ليراه من يقرأ الاسم لاحقًا: إن أراد التطبيق عرض «هايز» فهذا قرار تحرير لا تصحيح قراءة.

4. **الواحات (صفحة 6).** السطر الأول في جدول الواحات معكوس الخانتين في المحمول: الصفحة تطبع «من: موقف الفيوم، الى: الواحات البحريه»، والمحمول كان «من: الواحات البحريه، الى: الفيوم». الأسطر 2-6 في الجدول مطابقة.

فرق طباعي واحد لم يُنقل إلى القيمة: السطر 3 من جدول المنصورية 2 يطبع «حزرا/» بشرطة مائلة زائدة في خانة «الى»، والقيمة بقيت «حزرا» لأنها الاسم نفسه في السطر 11 «حزرا/اللاهون».

فجوات الترقيم في المستند نفسه لا في النقل: ارض اللواء يطبع 6-10 ثم 13 و14 (لا 11 و12)، والبدرشين يطبع 1 و2 و4 و5 و6 و8 و9 و11 (لا 3 و7 و10). المحمول يتبع المطبوع، ولا صفوف ساقطة.

## قرارات مسجلة — 2026-12-06

**المرادفات في البحث.** الصفحتان 2 و3 تطبعان «هاير» بلا نقطة على الحرف الأخير (مؤكَّد عند 600 نقطة/بوصة في الموضعين). القيمة بقيت كما طبعت في الصفين، وأُضيف «هايز محور/زايد» في searchAliases للصف khotoot_jadida/sabah_mansouriya/1، و«هايز الشيخ زايد» للصف khotoot_jadida/menib_dawahi/20، ليجد المستخدم الذي يكتب الرسم الشائع صفّه. المرادف إضافة مقصودة للبحث لا تصحيح للقيمة، ومسجل هنا وفي aliasNote داخل كل صف.

**سوهاج ٣٦٧ / ٢٦٧.** الحكم: يبقى ٢٦٧. خانة البيجو تطبع ٣٦٧، لكن إجمالي السطر المطبوع ١١١٣ وإجمالي عمود البيجو المطبوع ٩١٣ لا يستقيمان إلا بـ٢٦٧، فمطبوعان يشهدان لرقم واحد. المطبوع في الخانة محفوظ في printedPeugeot، والتعارض مكتوب في arithmeticNote داخل الصف وفي قسم mawqaf_mahwar أعلاه. لا يُنعَّم ولا يُحذف.

**تحقق إجماليات khotoot_jadida.** كل جدول من الجداول الأربعة عشر يطبع إجماليًا، وكل إجمالي يساوي مجموع صفوفه. الأرقام الأربعة عشر بالترتيب: منيب ضواحي ١٤٨٧، ارض اللواء ٢٤١، موقف الصباح ٤٣، المنصورية ١ ٧٥١، المنصورية ٢ ١٤٥٦، الواحات ٤٧، ٦ اكتوبر ٢٩١، البدرشين ٢٠٠، اوسيم ٥٨، منشأة القناطر ١٤، منوعة ١٥٠، العياط ٥٧، الصف ١١٣، الفيوم ١٢٤٧. من يريد إعادة التحقق: اجمع vehicles لكل جدول في documents[khotoot_jadida] وقارنه بهذه الأرقام.

**عمود المساحة.** شكل واحد في كل الصفوف: أرقام عربية-هندية ثم « م٢»، أو null حين لا تطبع الخانة شيئًا (خانات مدمجة). الخانتان اللتان كانتا بلا وحدة (park_herm/3 و park_regions/1-4) أُضيفت لهما الوحدة، وpark_herm/4 كان يطبع «١٤ الف م٢» بالكلمات فصار ١٤٠٠٠ م٢ والمطبوع محفوظ في printedArea.
