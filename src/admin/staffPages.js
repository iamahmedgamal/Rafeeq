export const STAFF_PAGE=50
export function staffPage(documents){const selected=documents.slice(0,STAFF_PAGE);return{rows:selected.map(row=>({...row.data(),email:row.id})),cursor:selected.at(-1)||null,more:documents.length>STAFF_PAGE}}
export const mergeStaffRows=(previous,next)=>[...new Map([...previous,...next].map(row=>[row.email,row])).values()]
