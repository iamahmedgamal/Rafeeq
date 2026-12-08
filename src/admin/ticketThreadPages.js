export const TICKET_THREAD_PAGE=50
export function ticketThreadPage(documents){const page=documents.slice(0,TICKET_THREAD_PAGE);return{rows:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:documents.length>TICKET_THREAD_PAGE}}
export function mergeTicketThread(previous,next){return [...new Map([...previous,...next].map(row=>[row.id,row])).values()].sort((a,b)=>(a.ts?.seconds||0)-(b.ts?.seconds||0)||(a.ts?.nanoseconds||0)-(b.ts?.nanoseconds||0)||a.id.localeCompare(b.id))}
