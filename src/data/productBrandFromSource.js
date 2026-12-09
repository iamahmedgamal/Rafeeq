// A barcode whose catalogue row carries no brand at all, and the company's own page that names the line.
// One row per barcode, each with the page it was read from and the day it was read. A product that is not
// in here keeps saying it has no record with us - this file is the only place a missing brand is filled,
// and nothing is ever inferred from the number.
export const PRODUCT_BRAND_FROM_SOURCE = [
  {
    gtin: '6223000756218',
    brand: 'Domty',
    source: 'https://domty.org/product_category/cheese/',
    readDate: '2026-12-09',
    evidence: 'brand site, product line match',
    note: 'Feta Cheese is listed on Domty own site; the catalogue row carries no brand at all',
  },
  {
    gtin: '6223000756546',
    brand: 'Domty',
    source: 'https://domty.org/product_category/juice/',
    readDate: '2026-12-09',
    evidence: 'brand site, product line match',
    note: 'Orange premium drink, juice line on Domty own site',
  },
  {
    gtin: '6223000756577',
    brand: 'Domty',
    source: 'https://domty.org/product_category/juice/',
    readDate: '2026-12-09',
    evidence: 'brand site, product line match',
    note: 'Guava premium drink, juice line on Domty own site',
  },
  {
    gtin: '6223000756737',
    brand: 'Domty',
    source: 'https://domty.org/product_category/juice/',
    readDate: '2026-12-09',
    evidence: 'brand site, product line match',
    note: 'Peach premium drink, juice line on Domty own site',
  },
  {
    gtin: '6223000758366',
    brand: 'Domty',
    source: 'https://domty.org/product_category/juice/',
    readDate: '2026-12-09',
    evidence: 'brand site, product line match',
    note: 'Mango guava drink, juice line on Domty own site',
  },
]
