# Electricity: distribution-centre addresses (checked 19 Dec 2026)

The 375 electricity rows in the directory are the distribution companies' «هندسة» /
«قطاع» / customer-service centres. The holding company publishes a page for each one,
so the addresses come from the sector itself.

## Source

`https://eehc.gov.eg` → «مراكز الخدمة» (`/CMSEehc/مراكز-الخدمة/...`). The section is
split by company (`ContntID` 1876–1898), and each company page lists its own centres as
links to a page per centre (`subContntID`). Each centre page carries four fields:
`إسم المركز`, `إسم القطاع`, `العنوان`, `الخط الأرضى`.

Crawled on 19 Dec 2026: **9 companies, 391 centre pages, all 391 with an address.**

| Company (`ContntID`) | Centre pages |
|---|---:|
| 01 جنوب القاهرة (1876) | 52 |
| 02 شمال القاهرة (1877) | 38 |
| 03 الإسكندرية (1892) | 27 |
| 04 جنوب الدلتا (1893) | 4 |
| 05 شمال الدلتا (1894) | 55 |
| 06 البحيرة (1895) | 49 |
| 07 القناة (1896) | 74 |
| 08 مصر الوسطى (1897) | 50 |
| 09 مصر العليا (1898) | 42 |

Each row keeps its own centre page as `src`, so the address can be re-checked one row at
a time.

## Beheira's sector offices

`https://bedc.gov.eg/اتصل-بنا/` lists the five قطاع offices of شركة البحيرة لتوزيع
الكهرباء with addresses (قطاع وسط البحيرة · شمال البحيرة · جنوب البحيرة والسادات ·
شمال النوبارية · مطروح والساحل الشمالي). Five rows use it directly; a sixth
(قطاع الساحل الشمالي) maps to the same source entry, which the company publishes under
the joint name «قطاع مطروح والساحل الشمالي».

## How a row was matched

Strict, and only inside the company that serves the row's governorate:

- the centre name, normalised (hamza/ya/ta-marbuta, diacritics, «هندسة/قطاع/مركز» prefixes,
  the company suffix) and equal to the row name — **357 rows**;
- same with spaces removed (`ابوقير` = `أبو قير`, `ساباباشا` = `سابا باشا`) — **3**;
- same with a conjunction «و» folded (`الصفا والمروة` = `الصفا و المروة`) — **1**;
- the centre name is a prefix of the row name and what follows reads as an address
  (`شارع`/`بجوار`/`أمام`/`عمارة`/`قرية`/`ك` …) — **5**;
- the row name is the centre name plus one locality word (`الفضالى خورشيد القبلية`) — **2**.

A bare district name never matched on its own: the company that serves the row's
governorate had to contain it, and a name that fits two companies was left out.

## The two rows still without an address

- **برج العرب الجديد** (الإسكندرية): the company publishes «برج العرب» and «برج العرب
  القديم», not this one.
- **مساكن مدينة الحمام عمارة 18 أمام مركز الشباب الرياضي** (الإسكندرية): the row's name
  is an address, and the company publishes that same address for two centres
  (الحمام and البيطاش), so neither can be picked.

## Points

None. The centre pages carry an address and a landline, no coordinates, and nothing here
is geocoded. All 375 electricity rows stay in the gap file.
