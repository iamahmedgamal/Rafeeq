// Offline-only inventory of bundled records. No network, writes, or production credentials.
// Counts are not evidence that a row is correct, licensed, current, or published.
import { readFileSync } from 'node:fs'
import { EGYPT_PRODUCTS_SEED } from '../src/data/productsSeed.js'
import { SCHOOLS } from '../src/data/schools.js'
import { TRAINS, INTERCITY_BUSES, PUBLIC_BUSES, TRAIN_STATIONS, METRO_STATIONS } from '../src/data/transit.js'
import { EDITABLE_PLACES } from '../src/data/places.js'
import { productBarcode } from '../src/utils/products.js'

const off=JSON.parse(readFileSync(new URL('../src/data/productsOpenFoodFacts.json',import.meta.url),'utf8'))
const count=(rows,predicate)=>rows.filter(predicate).length
const productRows=[...EGYPT_PRODUCTS_SEED,...off]
const gtins=productRows.map(row=>row.gtin).filter(Boolean)
const duplicates=gtins.filter((code,index)=>gtins.indexOf(code)!==index)
const coords=row=>Number.isFinite(row.lat)&&Number.isFinite(row.lng)&&row.lat>=22&&row.lat<=32&&row.lng>=24&&row.lng<=37
const hasStopTimes=row=>Array.isArray(row.stops)&&row.stops.some(stop=>typeof stop==='object'&&stop!==null&&('arr' in stop||'arrival' in stop||'time' in stop))
const report={
  description:'جرد السورس فقط، وليس فحصًا للبيانات المنشورة أو اعتمادًا لصحتها',
  reference:'0234c46 / handoff r146',
  products:{bundledSeed:EGYPT_PRODUCTS_SEED.length,openFactsNeutral:off.length,totalBundled:productRows.length,
    classification:Object.fromEntries(['listed','reviewed','unknown'].map(key=>[key,count(productRows,row=>row.classification===key)])),
    invalidBarcodes:count(productRows,row=>Boolean(row.gtin)&&!productBarcode(row.gtin)),duplicateBarcodeCount:duplicates.length,
    sourceMissing:count(productRows,row=>!/^https:\/\//.test(row.source||'')),
    disclaimer:'Open Facts neutral records are not dashboard-published, and classifications require independent evidence review'},
  schools:{bundled:SCHOOLS.length,withEgyptRangeCoordinates:count(SCHOOLS,coords),missingCoordinates:count(SCHOOLS,row=>!coords(row)),
    schoolSpecificPhone:count(SCHOOLS,row=>Boolean(row.phone||row.telephone||row.contactPhone)),
    disclaimer:'Coordinates are only format/range checked; location, fees and phones need owning-source review'},
  transport:{trains:TRAINS.length,trainsWithPerStopTimes:count(TRAINS,hasStopTimes),trainStations:TRAIN_STATIONS.length,
    intercityBuses:INTERCITY_BUSES.length,publicBusRoutes:PUBLIC_BUSES.length,metroStationRecords:METRO_STATIONS.length,
    disclaimer:'Route and stop counts do not validate schedules, prices, or operational status'},
  places:{bundled:EDITABLE_PLACES.length,withEgyptRangeCoordinates:count(EDITABLE_PLACES,coords)},
  production:{publishedProducts:'NOT_CHECKED',firebaseIndexes:'NOT_CHECKED',signedAndroidUpgrade:'NOT_CHECKED',realDevice:'NOT_CHECKED',vercel:'NOT_CHECKED'}
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2))
else console.log('Rafeeq handoff coverage (source only)\n'+JSON.stringify(report,null,2))
