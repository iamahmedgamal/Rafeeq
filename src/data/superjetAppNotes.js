// Dated notes per intercity card id, from the Super Jet 24 Nov read (observed 22 Nov). Single-destination cards only.
// quote = rows returned (lo/hi EGP, rides = distinct ride ids). empty = empty dated response, never proof the line stopped. catalog = origin not a top-level city record.
// multi = one card, several destinations: each destination keeps its own dated result, the card itself is not split.
export const SUPERJET_APP_NOTES={
 "ic_superjet_mansoura_sharm": {
  "k": "empty"
 },
 "ic_superjet_portsaid": {
  "k": "quote",
  "lo": 267.09,
  "hi": 320.51,
  "rides": 10
 },
 "ic_superjet_alex": {
  "k": "quote",
  "lo": 320.51,
  "hi": 427.35,
  "rides": 9
 },
 "ic_superjet_asyut": {
  "k": "quote",
  "lo": 373.93,
  "hi": 373.93,
  "rides": 8
 },
 "ic_superjet_aswan": {
  "k": "empty"
 },
 "ic_superjet_matrouh": {
  "k": "empty"
 },
 "ic_superjet_hrg": {
  "k": "empty"
 },
 "ic_superjet_sharm": {
  "k": "quote",
  "lo": 534.19,
  "hi": 534.19,
  "rides": 2
 },
 "ic_superjet_cairo_hrg": {
  "k": "quote",
  "lo": 480.77,
  "hi": 480.77,
  "rides": 3
 },
 "ic_superjet_tanta_alex": {
  "k": "catalog"
 },
 "ic_superjet_qena_esna": {"k":"multi","parts":[["قنا","empty"],["أرمنت","catalog"],["إسنا","empty"]]},
 "ic_superjet_adly_aswan": {"k":"multi","parts":[["الأقصر","empty"],["أسوان","empty"]]},
 "ic_superjet_alex_matrouh": {"k":"multi","parts":[["العلمين","empty"],["مرسى مطروح","empty"]]},
 "ic_superjet_hurghada_luxor": {"k":"multi","parts":[["الأقصر","quote",427.35,"17:30"],["قنا","empty"]]}
}
