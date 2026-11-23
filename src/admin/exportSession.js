// Every asynchronous export stage belongs to one mounted authenticated session.
export function createExportSession(){
 let uid=null,generation=0,active=true
 return {
  account(next){if(next!==uid){uid=next;generation++}return uid},
  capture(){return {uid,generation}},
  valid(token,currentUid){return active&&!!token?.uid&&token.uid===uid&&token.uid===currentUid&&token.generation===generation},
  dispose(){active=false;generation++}
 }
}
