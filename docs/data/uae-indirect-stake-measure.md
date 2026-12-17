# R-20 — the indirect reading, measured on the rows that can carry it

Measured 17 December 2026 against `docs/data/boycott-corpus-2026-12-06.json`, retired rows excluded
(`action: retire`). Live rows at the time of writing: **2,032** (NO 1,089 · YES 942 · not_ruled 1).

Reproduce the row set with:

```
node -e "const c=JSON.parse(require('fs').readFileSync('docs/data/boycott-corpus-2026-12-06.json','utf8'));const live=c.rows.filter(r=>String(r.action||'').toLowerCase()!=='retire');const P=/\\d+(\\.\\d+)?\\s*(%|per ?cent|بالمية|٪)/;live.filter(r=>P.test(String(r.owner||''))).forEach(r=>console.log(r.id,r.bo,String(r.owner)))"
```

## The question

Of the rows that actually record a shareholder structure — not an owner name, a structure — how many
carry an Emirati or Gulf holder at any percentage, direct or indirect?

**Answer: 21 rows record a shareholder structure. 2 of them carry an Emirati holder, and both were
already YES. 2 carry a Gulf holder that is not Emirati, and neither is a boycott reason. No NO row in
the corpus records an Emirati holder at any depth.**

## The 21 rows, holder by holder

| id | brand | verdict | the holders the row records | Gulf? |
|---|---|---|---|---|
| BX108-003 | DAC / داك | YES | Henkel (Germany), Israeli subsidiary Henkel Soad Ltd, Natanya, 100% | neither |
| BX113-003 | STABILO | NO | Schwan-STABILO, 100% family-owned, Germany | neither |
| BX145-003 | Siemens | YES | Siemens AG (Germany); appliances made by BSH, 100% Bosch-owned since 5 Jan 2015 | neither |
| BX163-001 | Tropicana | YES | PepsiCo (US); the North American juice business is a PAI-majority joint venture since 2022 | neither |
| BX191-001 | Spinneys Egypt | NO | RMBV North Africa Fund III (Netherlands-managed private equity), bought 100% from TRG, completed 2026 | neither named |
| BX235-002 | Alpa-BDF / Hansaplast | YES | Beiersdorf AG (Germany) through Alpa-BDF Ltd, an Israeli-registered company it controls at 60% | neither |
| BX310-001 | Elano water | NO | Valley Water for Water and Beverage Bottling, 100% Egyptian joint stock company | neither |
| BX322-003 | El Rashidi El Mizan | NO | **Olayan Group (Saudi Arabia)**, bought 100% from Qalaa Holdings in November 2015 | **Gulf — Saudi, and it is the whole owner, not a minority** |
| BX324-001 | Miko | YES | The Magnum Ice Cream Company N.V., 19.85% held by Unilever | neither |
| BX324-002 | Magnum | YES | The Magnum Ice Cream Company N.V., 19.85% held by Unilever | neither |
| BX479-003 | Wall's | YES | The Magnum Ice Cream Company N.V., 19.85% held by Unilever | neither |
| BX481-001 | Cornetto | YES | The Magnum Ice Cream Company N.V., 19.85% held by Unilever | neither |
| BX481-002 | Calippo | YES | The Magnum Ice Cream Company N.V., 19.85% held by Unilever | neither |
| BX35-005 | Mimix (Edita) | NO | Edita Food Industries (EGX), Berzi family via Quantum Investment BV 48.75%, Kingsway Fund, free float | neither |
| BX43-002 | Panda (Arab Dairy) | NO | Arab Dairy Products Co. (EGX): Gadwa/Jadwa 36.7%, Baraka 12.2%, El Hessn 8.8% | neither |
| BX49-001 | Vimto (Egypt) | YES | Nichols plc (UK) owns the brand; Aujan Coca-Cola Beverages (Saudi) is the licensed bottler at 49% Coca-Cola | Gulf, but a **licence, not a share** in the brand owner (R-07) |
| BX61-004 | Greenland | NO | 100% Lactalis-Halawa since 2019; Groupe Lactalis, France | neither |
| MIG462-002 | Abu Auf coffee | YES | **Agthia Group (ADQ, Abu Dhabi)** about 80% of Auf Group; Auf family founders remain shareholders | **Emirati — already YES** |
| MIG462-003 | Abu Auf instant coffee | YES | **Agthia Group (ADQ, Abu Dhabi)** about 80% of Auf Group; Auf family founders remain shareholders | **Emirati — already YES** |
| MIG462-053 | Masreya (Juhayna) | NO | Juhayna Food Industries: Pharon Investment 50.1%, RIMCO 10.9%, **Baladna 16.3%**, free float 22.7% | **Gulf — Qatar, and Qatar is not a boycott reason** |
| MIG462-116 | Spartan | NO | Spartan for Modern Industries, 100% Jordanian-owned | neither |

## What this means for the rule

The corpus is not a shareholder register. It records an owner company for 2,010 of 2,032 live rows
(99.0%) and the owner's own shareholders for 21 (1.0%). So:

- R-20 can be applied today to **21 rows**, and it changes **none of them**.
- The indirect reading needs one level of data the corpus does not hold: who owns the owner. Nothing
  in the data says how many rows would flip, because the fact that decides them was never recorded.
- The nearest data-derived figure is the set that *could* carry an unrecorded holder: **37 live rows
  have an owner that is a listed company** (35 of them NO), where a register exists in public but is
  not in the corpus. That is the shape of the research, not an answer to it.
- Applying the reading at full width means ownership research on **1,080 NO rows** (1,089 minus the 9
  that record a structure). Until that research is done, any number for «how many brands this flips»
  would be invented, not measured.

## The case the rule was written for

Dina Farms (`BX285-004`) is owned by Qalaa Holdings, an EGX-listed Egyptian company whose top holders
include Dubai Holding at 3.8% — the figure sits on the retired row `BX35-004`, not on the live row.
Two levels up, and a minority of a listed company's register. Ahmed ruled on this row himself on
2 December 2026 («معتقدش إن مزارع دينا ولا رشيد الميزان مقاطعة», relayed by main), so the flip is his to
make. **The row stays NO.**
