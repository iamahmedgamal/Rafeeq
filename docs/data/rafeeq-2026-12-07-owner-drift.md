# Rafeeq corpus provenance and evidence-only owner drift, 2026-12-07

This note accompanies the corpus mapping commit. Volumes 11, 12 and 13 all identify the same source slice: `boycott-corpus-sliceB-2026-12-06-07b603d1.json`, corpus SHA-256 `795056d11d5d0bd284c944d1a72b51b855906df10d3ab4d5a19c52fa6cea7c32`, slice SHA-256 `91077a3d1b7e07cf434ec1641a1be89237147089367ac5d6cb86e340f0f6a2da`. All three patch-file hashes matched their expected values. Their verdict and tier values matched the current tree. Owner fields are evidence-only metadata in these batches, so the tree owner was preserved; each patch owner wording is recorded below.

For BX219-003, the tree value is also present in commit `4b31c486cb33cc90c9da1baa19bd392ef47e94a0` in both the corpus and generated brand reference. The volume-12 patch cites the STAEDTLER imprint and names a different current corporate form. The source slice and lane work.json are not available in this checkout, so the precise file/commit provenance of that patch-side string cannot be established here. The observed slice identity supports the snapshot-gap explanation; it does not prove the absent lane file history.

Owner text differences (existing corpus value retained):

- `BX421-002` (volume 11): tree `Alexandria Detergents and Chemicals Company (ADCO), ABCO Group (Egypt)`; patch `ADCO - Alexandria Detergents and Chemicals Company (Egypt)`.
- `BX427-001` (volume 11): tree `ADCO, Alexandria Detergents and Chemicals Company (Egypt, New Borg El Arab), part of ABCO Group`; patch `ADCO - Alexandria Detergents and Chemicals Company (Egypt)`.
- `BX428-001` (volume 11): tree `UEFCON, Upper Egypt for Concentrates and Juices (Egypt, Cairo)`; patch `UEFCON, Upper Egypt for Concentrates (Egypt)`.
- `BX320-002` (volume 11): tree `Mediterraneo (Egyptian commodities and food group, offices in Cairo, factories in Fayoum, Gamasa and Damietta)`; patch `Mediterraneo (Egyptian commodities company)`.
- `BX321-002` (volume 11): tree `Smartverse (Egyptian distribution group, New Cairo), through its Smart Goods FMCG arm`; patch `Smartverse (Egypt)`.
- `BX376-004` (volume 11): tree `Food Trip (Egypt) - Spuds is a Food Trip brand`; patch `Food Trip (Egypt)`.
- `BX205-009` (volume 11): tree `DAW SE (Germany)`; patch `CAPAROL Farben Lacke Bautenschutz GmbH, part of DAW SE (Germany)`.
- `BX203-010` (volume 11): tree `GARDENA / Husqvarna Group (Germany/Sweden)`; patch `GARDENA Deutschland GmbH, Husqvarna Group (Germany)`.
- `BX204-003` (volume 11): tree `Caffe Kimbo S.p.A. (Italy, Naples)`; patch `KIMBO S.p.A. (Italy, Naples)`.
- `BX204-002` (volume 11): tree `Segafredo Zanetti / Massimo Zanetti Beverage Group (Italy)`; patch `Segafredo Zanetti S.p.A., Massimo Zanetti Beverage Group (Italy)`.
- `BX219-003` (volume 12): tree `STAEDTLER Mars GmbH (Germany)`; patch `STAEDTLER SE (Germany, Nuremberg)`.
- `BX274-002` (volume 12): tree `Melitta Group (Germany, Minden) - family-owned`; patch `Melitta Group (Germany, Minden)`.
- `BX439-001` (volume 12): tree `Royal Merba (Netherlands) - Oosterhout bakery, on the company's own site`; patch `Royal Merba (Netherlands, Oosterhout)`.
- `BX443-001` (volume 12): tree `Bolton Alimentare S.p.A. (Italy, Bolton Group)`; patch `Bolton Alimentare S.p.A. (Italy, Cermenate)`.
- `BX424-006` (volume 12): tree `Aceites Rafael Salgado (Spain, founded in Madrid in 1875 by the Salgado family)`; patch `Aceites Rafael Salgado (Spain, Madrid)`.
- `BX220-005` (volume 12): tree `Smeg S.p.A. (Italy)`; patch `Smeg S.p.A. (Italy, Guastalla)`.
- `BX223-006` (volume 12): tree `Birkenstock Holding (Germany)`; patch `BIRKENSTOCK Europe GmbH, Birkenstock Holding plc (Germany)`.
- `BX219-004` (volume 12): tree `Moleskine S.p.A. (Italy)`; patch `Moleskine srl (Italy, Milan)`.
- `BX222-004` (volume 12): tree `CYBEX GmbH (Germany, Goodbaby International)`; patch `CYBEX GmbH (Germany, Bayreuth)`.
- `BX424-010` (volume 13): tree `Misr Pyramids Group (Egypt), brand established 2019`; patch `Misr Pyramids Group (Egypt)`.
- `BX427-004` (volume 13): tree `Misr Pyramids Group (MPG), Egypt`; patch `Misr Pyramids Group (Egypt)`.
- `BX423-009` (volume 13): tree `Corona (Sami Saad / Sonid Group, Egypt)`; patch `Corona Food Industries (Egypt)`.
- `BX431-002` (volume 13): tree `MD Industries (MD Egypt), Giza, Egypt`; patch `MD Industries (Egypt, Giza)`.
