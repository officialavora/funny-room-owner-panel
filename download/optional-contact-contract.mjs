// Optional contact projection: only exact enabled server rows, no local URL fallback.
export const contactEnvironment=url=>url==='https://zspcgyhchaqpiyujyxqp.supabase.co'?'production':url==='https://supaxsiylqysvzutwjrw.supabase.co'?'staging':null;
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const invalid=()=>{throw Error('Official contact unavailable');};
export function contactDestination(kind,value){
 if(typeof value!=='string'||value!==value.trim()||value.length>500||/[\s\x00-\x1f\x7f]/.test(value))return invalid();
 if(kind==='email'){if(!/^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value)||value.length>254)return invalid();return 'mailto:'+value;}
 if(kind==='telegram'&&!/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}$/.test(value))return invalid();
 if(kind==='whatsapp'&&!/^https:\/\/wa\.me\/[1-9][0-9]{7,14}$/.test(value))return invalid();
 if(kind==='website'&&(!/^https:\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,63}(?:\/[A-Za-z0-9._~/-]*)?$/.test(value)||/(?:^|\/)\.{1,2}(?:\/|$)/.test(value)))return invalid();
 if(!['telegram','whatsapp','website'].includes(kind))return invalid();
 return value;
}
export function contactChannels(rows,{owner=false}={}){
 if(!Array.isArray(rows)||rows.length>30)return invalid();const ids=new Set(),vals=new Set();
 return rows.map(x=>{
  if(!exact(x,owner?['id','kind','label','value','website','app']:['id','kind','label','value'])||typeof x.id!=='string'||!/^link_[A-Za-z0-9_-]{1,64}$/.test(x.id)||ids.has(x.id)||vals.has(x.value)||typeof x.label!=='string'||x.label!==x.label.trim()||!x.label||x.label.length>80||/[\x00-\x1f\x7f]/.test(x.label)||(owner&&(typeof x.website!=='boolean'||typeof x.app!=='boolean')))return invalid();
  contactDestination(x.kind,x.value);ids.add(x.id);vals.add(x.value);return owner?{id:x.id,kind:x.kind,label:x.label,value:x.value,website:x.website,app:x.app}:{id:x.id,kind:x.kind,label:x.label,value:x.value};
 });
}
export function validateContactProjection(x,{environment,surface,now=Date.now()}){
 if(!environment||!exact(x,['schema','environment','surface','revision','checked_at','channels'])||x.schema!=='funnyroom.optional-contact.v1'||x.environment!==environment||x.surface!==surface||typeof x.revision!=='string'||!/^\d{1,16}$/.test(x.revision)||!Number.isSafeInteger(Number(x.revision))||Number(x.revision)<1)return invalid();
 const t=Date.parse(x.checked_at);if(!Number.isFinite(t)||t>now+5000||now-t>15000)return invalid();
 return {revision:x.revision,channels:contactChannels(x.channels),expiresAt:t+15000};
}
export function validateOwnerContact(x,{environment,actor}){
 if(!environment||typeof actor!=='string'||!exact(x,['schema','actor_id','environment','revision','channels'])||x.schema!=='funnyroom.optional-contact.owner.v1'||x.actor_id!==actor||x.environment!==environment||typeof x.revision!=='string'||!/^\d{1,16}$/.test(x.revision)||!Number.isSafeInteger(Number(x.revision))||Number(x.revision)<1)return invalid();
 return {revision:x.revision,channels:contactChannels(x.channels,{owner:true})};
}
export const sameContact=(a,b)=>a&&b&&a.id===b.id&&a.kind===b.kind&&a.value===b.value&&a.label===b.label;

// Branded directory is the production public website, including from a Staging
// preview. No Stage session/token is attached or exchanged for this public read.
export async function readOptionalWebsiteContactProjection(fetcher=fetch){
 const controller=new AbortController();let timer;try{
 const result=await Promise.race([fetcher('https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_optional_contact_directory_v1',{method:'POST',headers:{apikey:'sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ','Content-Type':'application/json'},body:'{"p_surface":"website"}',cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Contact unavailable'));},5000);})]);if(!result.ok||result.redirected)return invalid();return validateContactProjection(await result.json(),{environment:'production',surface:'website'});
 }finally{clearTimeout(timer);controller.abort();}
}
