import {hasCatalogCoordinates} from './catalogBrowse.js'
import {isBuildingCoordinate} from './placeCoordinateInventory.js'
import {isValidHttpsUrl,isValidIsoDate} from './dataValidation.js'
export function placePinVerified(place,now=Date.now()){
 if(place?.coordinateEntry)return isBuildingCoordinate(place.coordinateEntry)
 const date=place?.coordinateVerifiedAt
 return place?.coordinatesVerified===true&&hasCatalogCoordinates(place)&&isValidHttpsUrl(place.coordinateSourceUrl)&&isValidIsoDate(date)&&Date.parse(date)<=now&&now-Date.parse(date)<=180*86400000
}
// Main, 10 Dec (item 14): a verified pin already carries the address of its source, and the sheet used to spend a
// paragraph saying so. The short line names the source by its host and dates the review; the full link stays in the
// evidence row above, and the office's own note moves under «ليه؟».
// A host under a government office is a machine address; the body behind it is the source's name. These are the
// hosts whose owner was checked against the page itself (title or about page), and a row can override any of them
// with its own coordinateSourceName. A host that is not here keeps its host: inventing an Arabic name for a domain
// nobody checked is worse than showing the domain.
const SOURCE_NAMES={
 'traffic.moi.gov.eg':'بوابة المرور — وزارة الداخلية',
 'moi.gov.eg':'وزارة الداخلية',
 'nosi.gov.eg':'الهيئة القومية للتأمين الاجتماعي',
 'eta.gov.eg':'مصلحة الضرائب المصرية',
 'portal.gafi.gov.eg':'بوابة هيئة الاستثمار (GAFI)',
 'openstreetmap.org':'OpenStreetMap'
}
// Main, 10 Dec: the sheet printed «المصدر أو تاريخ المراجعة غير مؤكد» directly above a line that names both, so the
// reader had two sentences saying opposite things. The caveat only belongs on a pin that has no source or no date.
export function placePinHasSource(place){
 return isValidHttpsUrl(place?.coordinateSourceUrl)&&isValidIsoDate(place?.coordinateVerifiedAt)
}
export function placeSourceName(url){
 if(!isValidHttpsUrl(url))return ''
 try{
  const host=new URL(url).hostname.replace(/^www\./,'')
  return SOURCE_NAMES[host]||host
 }catch{return ''}
}
export function placePinSourceLabel(place){
 const own=place?.coordinateSourceName
 if(typeof own==='string'&&own.trim())return own.trim()
 return placeSourceName(place?.coordinateSourceUrl)
}
export function placeMapUrl(place){
 if(placePinVerified(place))return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
 return null
}
// The offices list has a count above it and the rows under it. A governorate chip narrows the rows, so the count
// states the rows the view actually holds and, when a filter hides some, the total it was narrowed from. A count
// that keeps printing the unfiltered total while the list shows a filtered 11 is the header arguing with the list.
export function officesToggleLabel(shown,total){
 const s=Number.isFinite(shown)?shown:0,t=Number.isFinite(total)?total:0
 return s<t?`كل المكاتب (${s} من ${t})`:`كل المكاتب (${t})`
}
export function nearestPlace(list,lat,lng){
 const rad=x=>x*Math.PI/180
 return (Array.isArray(list)?list:[]).filter(hasCatalogCoordinates).map(p=>{const dlat=rad(Number(p.lat)-lat),dlng=rad(Number(p.lng)-lng),a=Math.sin(dlat/2)**2+Math.cos(rad(lat))*Math.cos(rad(Number(p.lat)))*Math.sin(dlng/2)**2;return {p,km:6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}}).sort((a,b)=>a.km-b.km)[0]||null
}
