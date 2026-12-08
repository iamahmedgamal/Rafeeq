import {toDate} from './analytics.js'
// Recorded application/profile first-seen date, not Firebase Auth creation time.
export function memberRecordedDate(user={},profile={}){
 for(const value of [user.firstSeen,profile.createdAt]){
  try{const date=toDate(value);if(date)return date.toISOString().slice(0,10)}catch{ /* malformed timestamp falls through */ }
 }
 return '—'
}
