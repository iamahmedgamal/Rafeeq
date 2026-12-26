// Legacy callers may toggle; explicit desired state makes retries safe.
export async function setCommunityBookmark({base,headers,uid,postId,bookmarked,nowIso,fetcher=globalThis.fetch}){
  const fail=(status,error)=>({status,body:{error}})
  const done=bookmarked=>({status:200,body:{ok:true,bookmarked}})
  if(bookmarked!==undefined&&typeof bookmarked!=='boolean')return fail(400,'حالة الحفظ غير صالحة.')
  const ref=base+'/communityBookmarks/'+encodeURIComponent(uid+'_'+postId)
  try{
    const existing=await fetcher(ref,{headers})
    if(!existing.ok&&existing.status!==404)return fail(503,'تعذر تأكيد حالة الحفظ.')
    const present=existing.ok
    const desired=bookmarked===undefined?!present:bookmarked
    if(present){
      const raw=await existing.json()
      if(raw.fields?.uid?.stringValue!==uid||raw.fields?.postId?.stringValue!==postId||!raw.updateTime)return fail(409,'سجل الحفظ غير صالح للمراجعة.')
      if(desired)return done(true)
      const result=await fetcher(ref+'?currentDocument.updateTime='+encodeURIComponent(raw.updateTime),{method:'DELETE',headers})
      return result.ok?done(false):fail([404,409,412].includes(result.status)?409:503,'إلغاء الحفظ ما اتأكدش. حاول تاني.')
    }
    if(!desired)return done(false)
    const post=await fetcher(base+'/communityPosts/'+encodeURIComponent(postId),{headers})
    if(!post.ok)return fail(post.status===404?404:503,'المنشور مش متاح للحفظ.')
    const raw=await post.json(),status=raw.fields?.status?.stringValue
    if(status!=='active'&&!(status==='hold'&&raw.fields?.uid?.stringValue===uid))return fail(404,'المنشور مش متاح للحفظ.')
    const contents={fields:{uid:{stringValue:uid},postId:{stringValue:postId},createdAt:{stringValue:nowIso}}}
    const result=await fetcher(ref+'?currentDocument.exists=false',{method:'PATCH',headers,body:JSON.stringify(contents)})
    return result.ok?done(true):fail([409,412].includes(result.status)?409:503,'الحفظ ما اتأكدش. حاول تاني.')
  }catch{
    return fail(503,'تعذر تأكيد حالة الحفظ.')
  }
}
