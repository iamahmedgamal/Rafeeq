// Services display order proposal, 28 نوفمبر 2026 (Africa/Cairo). Data only: category + priority per service id, no row content changes.
// Rule: everyday civil documents and passport first, then vehicles, legal, social, business, utilities last. Order inside a category = priority (most requested first).
// Judgment call (mine, not sourced): placement and priority. Writer: apply as a sort key (categoryOrder, priority) or reorder BUILTIN; keep ids unchanged.
export const SERVICE_CATEGORIES = [
  { key: 'civil', label: 'هوية ووثائق الأحوال المدنية', order: 1, ids: ["id-card", "id-lost", "birth-cert", "family-record", "marriage-doc", "marriage-cert", "divorce-doc-mechanized", "death-cert", "address-change", "post-services", "cairo-giza-civil-malls"] },
  { key: 'travel', label: 'جوازات وسفر وتصديقات', order: 2, ids: ["passport", "passport-renew", "travel-movements-cert", "cairo-giza-passport-offices", "mfa-attestation", "work-permit", "travel-permit"] },
  { key: 'traffic', label: 'رخص ومرور ومركبات', order: 3, ids: ["driving", "driving-renew", "lost-driving-license", "traffic-fines", "car-license-renewal", "vehicle-inspection-renew", "vehicle-first-license", "vehicle-license-lost", "vehicle-ownership-transfer", "vehicle-data-certificate", "cairo-giza-traffic-units"] },
  { key: 'legal', label: 'توثيق وأوراق قضائية وتجنيد', order: 4, ids: ["criminal-record", "notary", "legal-aid-notary", "car-poa", "marital-affairs-poa", "military-cert", "work-stub"] },
  { key: 'social', label: 'دعم وصحة وتأمين صحي', order: 5, ids: ["ration-card", "ration-card-service", "takaful", "integrated-card"] },
  { key: 'insurance-tax', label: 'تأمينات وضرائب وأعمال', order: 6, ids: ["insurance", "social-insurance-print", "social-insurance-limits", "tax-card", "tax-card-extract", "e-invoice-receipt", "commercial-reg", "gafi-company", "real-estate-tax"] },
  { key: 'utilities', label: 'مرافق (كهرباء ومياه)', order: 7, ids: ["smart-electricity-meter", "power-bill-installment", "electricity-tariff", "fuel-prices", "water-tariff", "water-meter-install"] },
]
export const SERVICE_PRIORITY = {
  'id-card': 1,
  'id-lost': 2,
  'birth-cert': 3,
  'family-record': 4,
  'marriage-doc': 5,
  'marriage-cert': 6,
  'divorce-doc-mechanized': 7,
  'death-cert': 8,
  'address-change': 9,
  'post-services': 10,
  'cairo-giza-civil-malls': 11,
  'passport': 12,
  'passport-renew': 13,
  'travel-movements-cert': 14,
  'cairo-giza-passport-offices': 15,
  'mfa-attestation': 16,
  'work-permit': 17,
  'travel-permit': 18,
  'driving': 19,
  'driving-renew': 20,
  'lost-driving-license': 21,
  'traffic-fines': 22,
  'car-license-renewal': 23,
  'vehicle-inspection-renew': 24,
  'vehicle-first-license': 25,
  'vehicle-license-lost': 26,
  'vehicle-ownership-transfer': 27,
  'vehicle-data-certificate': 28,
  'cairo-giza-traffic-units': 29,
  'criminal-record': 30,
  'notary': 31,
  'legal-aid-notary': 32,
  'car-poa': 33,
  'marital-affairs-poa': 34,
  'military-cert': 35,
  'work-stub': 36,
  'ration-card': 37,
  'ration-card-service': 38,
  'takaful': 39,
  'integrated-card': 40,
  'insurance': 45,
  'social-insurance-print': 46,
  'tax-card': 47,
  'tax-card-extract': 48,
  'e-invoice-receipt': 49,
  'commercial-reg': 50,
  'gafi-company': 51,
  'real-estate-tax': 52,
  'smart-electricity-meter': 53,
  'power-bill-installment': 54,
  'electricity-tariff': 55,
  'fuel-prices': 56,
  'water-tariff': 57,
  'water-meter-install': 58,
  'social-insurance-limits': 59,
}

// Sort key: category order first, then priority inside the category. Ids the proposal does not list go last (Array sort is stable, so their catalog order is kept).
const CATEGORY_ORDER = Object.fromEntries(SERVICE_CATEGORIES.flatMap(c => c.ids.map(id => [id, c.order])))
export const serviceSortKey = id => Object.hasOwn(SERVICE_PRIORITY, id) ? (CATEGORY_ORDER[id] ?? 98) * 1000 + SERVICE_PRIORITY[id] : 99000

// Where this file's rows come from, in the three states scripts/audit-provenance.mjs reads (main, 29 Dec 2026):
// external needs a link or a document, internal is something we defined, community came from people. This one:
export const DATA_PROVENANCE = Object.freeze({ provenance: 'internal', reason: 'ترتيب عرض الخدمات، اقتراحنا في ٢٨ نوفمبر ٢٠٢٦.' })
