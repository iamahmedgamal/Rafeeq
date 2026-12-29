// Catalogue tokens that are not brand names.
//
// The product extracts carry whatever sat in the brand field at the source: numbers, barcodes,
// single letters, and plain words such as «Egypt», «Healthy» or «لبن». Those rows are real products
// and keep their brand field exactly as the extract gave it — every Open Food Facts row must carry a
// brand string, and that is a property of the data, not a fault to clean. What was wrong is the
// matching side: a count of brands still waiting for a verdict treated every one of these tokens as a
// brand. This list is that fix, and it lives beside the presentation code rather than in the corpus,
// because a non-brand is not a verdict about anything.
//
// Two kinds, both excluded from the count of brands waiting for a verdict:
//   not-a-brand  a number, a barcode, a single letter or a plain word. Nothing to look up.
//   fragment     a short token that may be the front of a real brand name (TM for Tamara, SH for
//                كمارا). Kept in ordinary matching on purpose: if a brand row ever answers it, it
//                resolves like any other token. It is only kept out of the gap count.
//
// Compiled 17 December 2026 from the 31 tokens the BX701 pass found unresolved and could not name as
// brands. A token that later turns out to be a brand comes off this list and gets a verdict.
export const BRAND_NON_TOKENS = [
  { token: '1', kind: 'not-a-brand', why: 'a bare number in the brand field' },
  { token: 'Egypt', kind: 'not-a-brand', why: 'country name in the brand field' },
  { token: 'Egyptian', kind: 'not-a-brand', why: 'adjective in the brand field' },
  { token: 'Healthy', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'food', kind: 'not-a-brand', why: 'plain noun' },
  { token: 'فوود', kind: 'not-a-brand', why: 'plain noun (food)' },
  { token: 'Golden', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'Green', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'Organic', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'Original', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'Protein', kind: 'not-a-brand', why: 'product type' },
  { token: 'smart', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'White', kind: 'not-a-brand', why: 'plain adjective' },
  { token: 'صح', kind: 'not-a-brand', why: 'plain word (health)' },
  { token: 'ت', kind: 'not-a-brand', why: 'single Arabic letter' },
  { token: 'h', kind: 'not-a-brand', why: 'single letter' },
  { token: 'y', kind: 'not-a-brand', why: 'single letter' },
  { token: 'T', kind: 'not-a-brand', why: 'single letter' },
  { token: 'k', kind: 'not-a-brand', why: 'single letter' },
  { token: 'v', kind: 'not-a-brand', why: 'single letter' },
  { token: '10', kind: 'not-a-brand', why: 'number' },
  { token: '2', kind: 'not-a-brand', why: 'number' },
  { token: '6 223007 31 10 536', kind: 'not-a-brand', why: 'barcode digits in the brand field' },
  { token: '6225000128309', kind: 'not-a-brand', why: 'barcode in the brand field' },
  { token: '6612', kind: 'not-a-brand', why: 'number' },
  { token: 'a r e', kind: 'fragment', why: 'spaced letters; may be the front of a brand name' },
  { token: 'bk', kind: 'fragment', why: 'two letters; may be a truncated brand' },
  { token: 'CL', kind: 'fragment', why: 'two letters; may be a truncated brand' },
  { token: 'hs', kind: 'fragment', why: 'two letters; the same product set carries كمـارا' },
  { token: 'Jo', kind: 'fragment', why: 'two letters; may be a truncated brand' },
  { token: 'SH', kind: 'fragment', why: 'two letters; the same product set carries كمارا' },
  { token: 'TM', kind: 'fragment', why: 'two letters; the product under it is named Tamara' },
  // Added 17 December 2026 (BX703) from the near-match pass: product types and descriptors that sat in
  // the brand field and looked like brands only because a row's name shared a word with them.
  { token: 'Cookies', kind: 'not-a-brand', why: 'product type' },
  { token: 'Cheddar', kind: 'not-a-brand', why: 'product type' },
  { token: 'Pure Butter', kind: 'not-a-brand', why: 'product description' },
  { token: 'Mixed Vegetables', kind: 'not-a-brand', why: 'product type' },
  { token: 'Gummies', kind: 'not-a-brand', why: 'product type' },
  { token: 'Vitamin Sparkling Drink', kind: 'not-a-brand', why: 'product type' },
  { token: 'Healthy snack', kind: 'not-a-brand', why: 'product description' },
  { token: 'American quality', kind: 'not-a-brand', why: 'marketing description, not a brand' },
  // Added 17 December 2026 (BX707) from the same pass: the token is the product, spelled out.
  { token: 'Mango juice', kind: 'not-a-brand', why: 'product type' },
  { token: 'Mango dring', kind: 'not-a-brand', why: 'product type, misspelled in the extract' },
  { token: 'Egyptian Rice', kind: 'not-a-brand', why: 'product type' },
  { token: 'بسكويت', kind: 'not-a-brand', why: 'product type (biscuits)' },
]

// Where this file's rows come from, in the three states scripts/audit-provenance.mjs reads (main, 29 Dec 2026):
// external needs a link or a document, internal is something we defined, community came from people. This one:
export const DATA_PROVENANCE = Object.freeze({ provenance: 'internal', reason: 'كلمات ظهرت في خانة البراند في مستخرجات المصدر وليست براندات. استخرجناها نحن.' })
