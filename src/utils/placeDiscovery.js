import {hasCatalogCoordinates} from './catalogBrowse.js'
import {isValidHttpsUrl,isValidIsoDate} from './dataValidation.js'
export function placePinVerified(place,now=Date.now()){
 const date=place?.coordinateVerifiedAt
 return place?.coordinatesVerified===true&&hasCatalogCoordinates(place)&&isValidHttpsUrl(place.coordinateSourceUrl)&&isValidIsoDate(date)&&Date.parse(date)<=now&&now-Date.parse(date)<=180*86400000
}
export function placeMapUrl(place){
 if(placePinVerified(place))return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`
 return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place?.name,place?.address,place?.area,place?.gov].filter(Boolean).join(' '))}`
}
export function nearestPlace(list,lat,lng){
 const rad=x=>x*Math.PI/180
 return (Array.isArray(list)?list:[]).filter(hasCatalogCoordinates).map(p=>{const dlat=rad(Number(p.lat)-lat),dlng=rad(Number(p.lng)-lng),a=Math.sin(dlat/2)**2+Math.cos(rad(lat))*Math.cos(rad(Number(p.lat)))*Math.sin(dlng/2)**2;return {p,km:6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}}).sort((a,b)=>a.km-b.km)[0]||null
}
