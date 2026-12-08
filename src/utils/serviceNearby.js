// «المكاتب والخدمات القريبة» is one fold over two blocks, and each block draws nothing when the service
// has no places and no office list. Both were mounted anyway, so most services opened the fold on an
// empty box. The fold is rendered only when one of the two has something to show, and this condition is
// the same one each block uses to decide it has nothing: Places needs a place row, OfficesDirectory
// needs a visible office category.
import {PLACES_BY_SERVICE} from '../data/places.js'
import {mergePlaceOverrides} from './placeContent.js'
import {OFFICE_CATS_BY_SERVICE,HIDDEN_OFFICE_CATS} from './officeCats.js'

export function hasNearbyBlock(serviceId,items){
  const places=mergePlaceOverrides(PLACES_BY_SERVICE[serviceId]||[],items,serviceId)
  if(places.length)return true
  const cat=OFFICE_CATS_BY_SERVICE[serviceId]
  return !!cat&&!HIDDEN_OFFICE_CATS.includes(cat)
}
