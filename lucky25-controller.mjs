import {LUCKY25_IMPORT_INFO as info} from './lucky25-import-info.mjs';
const target='https://supaxsiylqysvzutwjrw.supabase.co';
export function createLucky25Import({client,storage=localStorage,isCurrent=()=>true,onState=()=>{},uuid=()=>crypto.randomUUID(),timeoutMs=45000}){
 if(client.supabaseUrl!==target)throw Error('STAGING_PANEL_REQUIRED');
 let actor=null,running=false,disposed=false,authRevision=0;
 const {data:listener}=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'||(actor&&session?.user?.id!==actor)){authRevision++;if(actor||event==='SIGNED_OUT')disposed=true;}});
 async function run(){
  if(running)throw Error('IMPORT_ALREADY_RUNNING');if(disposed||!isCurrent())throw Error('IMPORT_CONTEXT_CHANGED');running=true;const revision=authRevision;
  const current=()=>!disposed&&isCurrent()&&revision===authRevision;
  try{
   const {data,error}=await client.auth.getUser();if(error||!data.user||data.user.is_anonymous)throw Error('SIGNED_IN_FOUNDER_REQUIRED');
   if(!current())throw Error('IMPORT_CONTEXT_CHANGED');actor=data.user.id;
   const key='lucky25:'+target+':'+actor+':'+info.manifestSha256;
   let batch=storage.getItem(key);if(batch&&!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(batch))throw Error('INVALID_SAVED_IMPORT');
   if(!batch){batch=uuid();storage.setItem(key,batch);if(storage.getItem(key)!==batch)throw Error('DURABLE_REQUEST_STORAGE_REQUIRED');}
   async function call(op){
    if(!current())throw Error('IMPORT_CONTEXT_CHANGED');let timer;
    const result=await Promise.race([client.functions.invoke('stage-lucky25-import',{body:{op,batchId:batch}}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('IMPORT_UNCERTAIN_RETRY_SAME_BATCH')),timeoutMs);})]).finally(()=>clearTimeout(timer));
    if(!current())throw Error('IMPORT_CONTEXT_CHANGED');if(result.error||result.data?.error)throw Error(result.data?.error||'IMPORT_RETRY_SAME_BATCH');
    const s=result.data;if(s?.actor_id!==actor||s.batch_id!==batch||s.manifest_sha256!==info.manifestSha256||s.environment!=='staging'||s.total_assets!==50||s.total_gifts!==25||!Number.isInteger(s.stored_assets)||s.stored_assets<0||s.stored_assets>50||(s.complete&&s.stored_assets!==50))throw Error('IMPORT_CONTEXT_CHANGED');
    onState(s);return s;
   }
   let state=await call('prepare');if(state.complete)return state;
   for(let steps=0;state.stored_assets<50&&steps<50;steps++){
    const before=state.stored_assets;state=await call('step');if(state.stored_assets<=before)throw Error('IMPORT_NO_PROGRESS_RETRY_SAME_BATCH');
   }
   if(state.stored_assets!==50)throw Error('IMPORT_ASSETS_INCOMPLETE');return await call('commit');
  }finally{running=false;}
 }
 return {run,dispose(){disposed=true;listener?.subscription?.unsubscribe();},get running(){return running;}};
}
