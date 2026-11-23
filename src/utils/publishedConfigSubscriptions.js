// Public settings documents only. Active consumers share transport, never private/user data.
export function createPublishedConfigSubscriptions({watch,probe,setTimer=setTimeout,clearTimer=clearTimeout,probeDelay=2500}) {
  const entries=new Map()
  return function subscribe(kind,listener) {
    let entry=entries.get(kind)
    if(!entry){
      entry={listeners:new Set(),active:true,server:false,last:null,timer:null,stop:null,revision:0}
      entries.set(kind,entry)
      const emit=event=>{
        if(!entry.active)return
        entry.last=event
        for(const consumer of [...entry.listeners])consumer(event)
      }
      const success=snapshot=>{
        if(!entry.active||snapshot.metadata?.fromCache)return
        entry.server=true
        clearTimer(entry.timer)
        emit({snapshot})
      }
      const fail=error=>{entry.revision++;clearTimer(entry.timer);emit({error:error||new Error('Published config unavailable')})}
      entry.listeners.add(listener)
      // Set up before watch in case an injected/cached transport settles synchronously.
      entry.timer=setTimer(()=>{
        if(!entry.active||entry.server)return
        const revision=entry.revision
        Promise.resolve().then(()=>probe(kind)).then(snapshot=>{if(!entry.server&&revision===entry.revision)success(snapshot)},error=>{if(!entry.server&&revision===entry.revision)fail(error)})
      },probeDelay)
      entry.stop=watch(kind,success,fail)
    }else{
      entry.listeners.add(listener)
      if(entry.last)listener(entry.last)
    }
    let subscribed=true
    return()=>{
      if(!subscribed)return
      subscribed=false
      entry.listeners.delete(listener)
      if(entry.listeners.size)return
      entry.active=false
      clearTimer(entry.timer)
      entry.stop?.()
      if(entries.get(kind)===entry)entries.delete(kind)
    }
  }
}
