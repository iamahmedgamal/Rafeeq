export const USER_POST_PAGE=20
export function userPostPage(documents){const page=documents.slice(0,USER_POST_PAGE);return {items:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:documents.length>USER_POST_PAGE}}
export function mergeUserPosts(previous,next){return [...new Map([...previous,...next].map(row=>[row.id,row])).values()]}
