const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value
export const samePublicationSnapshot=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b))
