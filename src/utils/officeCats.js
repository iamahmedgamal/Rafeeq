// Which service pages show which kind of coordinate-less office list.
export const OFFICE_CATS_BY_SERVICE={
  'id-card':'civil','birth-cert':'civil','death-cert':'civil','family-record':'civil','id-lost':'civil','marriage-doc':'civil','address-change':'civil','criminal-record':'civil',
  'driving':'traffic','driving-renew':'traffic','car-license-renewal':'traffic','vehicle-inspection-renew':'traffic','vehicle-license-lost':'traffic','vehicle-first-license':'traffic','vehicle-ownership-transfer':'traffic','traffic-fines':'traffic',
  'tax-card':'tax','tax-card-extract':'tax','real-estate-tax':'tax',
  'civil-case-filing-lawyer':'courts','case-inquiries-lawyer':'courts'
}

// Categories kept in the data file but not shown: each needs a second dated 2024+ source (courts) and per row with hidden:true (the 48 base civil rows). Remove from this list when it has one.
export const HIDDEN_OFFICE_CATS=['courts']
