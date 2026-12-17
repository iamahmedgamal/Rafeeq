// The 122 near matches, classified. Written as data so the next batch can act on it without re-deciding:
// alias = the same brand under another spelling, not_ruled = unsure and held with a reason, non_brand =
// a product type or descriptor that was never a brand, pending = a different brand that needs its own verdict.
export const ALIAS = [
  'Corona', 'Corona Milk chocolate', 'The Good Habits BOOST', 'هارفست فوودز', 'Challenger', "Dara's",
  'Elmtbkh', 'Italiano Plus', 'Jaguar Prime', 'Novogen Pharma', 'Taanayel', 'Wunder Chocolate',
  'Raw Kettle Cooked potatoes', 'Al Tahhan Golden Dates', 'Healthy Spread Kids', 'Eva skin Clinic',
  'LAS VEGAB', 'Delomore', 'Delimere', 'Fargello', 'Fragello', 'Mcvitirs', 'حداءق كاليفورنيا',
  'نوفارتس', 'Indome', 'Dolohin', 'Juhaina', 'اليحارة', 'كادبري', 'matera', 'Chepsy', 'Nesle',
  "weal's", 'افندي', "DINA'S FARM", 'Good Francs', 'Good Franco', 'Krispers by Flamingo', 'HlmalaYa',
  'Shanawany',
]
export const UNSURE = [
  'El Doha Selections', 'Halawani', 'هارفست فوودز (ش.م.م)', 'Tasty Bites', 'Chipsee', 'Vita Celeiro',
  'Madina', 'Milano', 'Delicia Masreya', 'New Time Brunch', 'Roarz Jaguar', 'Yumminess', 'Cler',
  'هيلثي', 'كيتكو', 'مارينا', 'الصقر للصناعات الغذائيو', 'Foodigo',
]
export const NON_BRAND = [
  'Cookies', 'Cheddar', 'Pure Butter', 'Mixed Vegetables', 'Gummies', 'Vitamin Sparkling Drink',
  'Healthy snack', 'American quality',
]
