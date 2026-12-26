// Self capability only: no role, target or privilege supplied by the client is accepted.
export async function moderationCapabilities(req,requireStaffFn){
  try{
    const staff=await requireStaffFn(req,'community',{communityMod:true,strictRead:true})
    if(staff.ok)return {status:200,body:{ok:true,canModerateCommunity:true}}
    if(staff.status===403)return {status:200,body:{ok:true,canModerateCommunity:false}}
    return {status:staff.status===401?401:503,body:{error:'تعذر تأكيد صلاحية الإشراف.'}}
  }catch{return {status:503,body:{error:'تعذر تأكيد صلاحية الإشراف.'}}}
}
