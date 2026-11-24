export const USER_DIRECTORY_PAGE=100
export function userDirectoryPage(documents){const selected=documents.slice(0,USER_DIRECTORY_PAGE);return{rows:selected.map(row=>({...row.data(),uid:row.id})),cursor:selected.at(-1)||null,more:documents.length>USER_DIRECTORY_PAGE}}
export function mergeDirectoryRows(previous,incoming){return [...new Map([...previous,...incoming].map(row=>[row.uid,row])).values()]}
