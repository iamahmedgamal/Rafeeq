export const REFERRAL_PAGE=100
export function referralPage(documents){const rows=documents.slice(0,REFERRAL_PAGE);return{rows:rows.map(row=>({...row.data(),id:row.id})),cursor:rows.at(-1)||null,more:documents.length>REFERRAL_PAGE}}
export const mergeReferrals=(previous,next)=>[...new Map([...previous,...next].map(row=>[row.id,row])).values()]
