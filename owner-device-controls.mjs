// Owner Device Lookup. Dependency-free, read-only frontend; no recovery/auth/write RPC fallback.
const MAX_ID=9223372036854775807n;
const ROLES=new Map([['host','Host'],['agency_owner','Agency'],['bd','BD'],['bd_leader','BD Leader'],['bdm','BDM']]);
const ENV=new Set(['staging','production']);
export const DEVICE_HOLD='HOLD: verified official enrollment is unavailable. No reset was sent.';
const MAX_ITEMS=30;
export function permanentId(value){
  const s=typeof value==='string'?value.trim():typeof value==='number' && Number.isSafeInteger(value)?String(value):'';
  if(!/^[1-9][0-9]{0,18}$/.test(s)||BigInt(s)>MAX_ID)throw Error('Enter an exact permanent ID.');
  return s;
}
function contextIdentity(raw){
  if(!raw||raw.founderVerified!==true||!ENV.has(raw.environment)||
     typeof raw.actorKey!=='string'||!raw.actorKey||typeof raw.sessionRevision!=='string'||!raw.sessionRevision)return null;
  return JSON.stringify([raw.environment,raw.actorKey,raw.sessionRevision]);
}
function officialCapabilities(raw){
 return raw?.schema==='owner-device-official-enrollment-v1'&&raw?.officialBindingRead===true;
}
function linked(raw){
 if(!Array.isArray(raw)||raw.length>MAX_ITEMS)throw Error('Invalid result.');
 const seen=new Set(), rows=[];
 for(const x of raw){
   if(!x||!ROLES.has(x.role_key))throw Error('Invalid result.');
   const id=permanentId(x.public_id), key=x.role_key+'|'+id;
   if(!seen.has(key))rows.push(Object.freeze({publicId:id,role:ROLES.get(x.role_key)}));
   seen.add(key);
 }
 return Object.freeze(rows);
}
export function adaptOfficialDeviceLookupV1(receipt,{environment,publicId,actorKey}){
 const r=receipt;
 if(!r||r.version!==1||!ENV.has(environment)||!actorKey||r.actor_id!==actorKey||
    permanentId(r.public_id)!==publicId||!Number.isSafeInteger(r.selected_id_login_observations)||
    r.selected_id_login_observations<0||!['verified','unverified','ambiguous'].includes(r.verification))
  throw Error('Device response did not match verified context.');
 const ok=r.verification==='verified';
 let verifiedPublicIds=[],officialRegisteredPublicId=null;
 if(ok){
  if(!Array.isArray(r.linked_public_ids)||r.linked_public_ids.length>MAX_ITEMS||
    r.linked_count!==r.linked_public_ids.length)throw Error('Device association receipt incomplete.');
  verifiedPublicIds=r.linked_public_ids.map(permanentId);
  if(new Set(verifiedPublicIds).size!==verifiedPublicIds.length)throw Error('Device association receipt is ambiguous.');
  if(r.official_registered_public_id!==null)officialRegisteredPublicId=permanentId(r.official_registered_public_id);
 }
 return Object.freeze({schema:'owner-device-lookup-v1',environment,public_id:publicId,observed_installation_count:r.selected_id_login_observations,
  observed_links:[],capabilities:{schema:'owner-device-official-enrollment-v1',officialBindingRead:true,officialResetPreview:false},
  official_binding:{state:ok?'verified':'unavailable',verification:ok?'server_verified':r.verification,
   public_id:publicId,verified_public_ids:verifiedPublicIds,official_registered_public_id:officialRegisteredPublicId}});
}
// Opt-in only after the scoped endpoint has been reviewed/installed for this environment. No broad recovery fallback.
export function createOwnerDeviceReadTransport({rpc,getContext,verifiedEndpoint=false}={}){
 if(verifiedEndpoint!==true||typeof rpc!=='function'||typeof getContext!=='function')return undefined;
 return async ({environment,publicId})=>{
  const c=getContext();const identity=contextIdentity(c);
  if(!identity||c.environment!==environment||permanentId(publicId)!==publicId)throw Error('Verified Founder access is required.');
  const r=await rpc('owner_lookup_official_device_ids_v1',{p_public_id:publicId});
  if(contextIdentity(getContext())!==identity||r?.error)throw Error('Device lookup failed.');
  return adaptOfficialDeviceLookupV1(r?.data??r,{environment,publicId,actorKey:c.actorKey});
 };
}
export function projectDeviceRead(result,{environment,publicId}){
 if(!result||result.schema!=='owner-device-lookup-v1'||result.environment!==environment||
    permanentId(result.public_id)!==publicId)throw Error('Read scope changed.');
 const observed=linked(result.observed_links??[]);
 const capabilities=officialCapabilities(result.capabilities);
 const official=result.official_binding;
 const verified=capabilities && official?.state==='verified' && official?.verification==='server_verified'
   && permanentId(official.public_id)===publicId;
 const officialState=verified?'verified':capabilities&&official?.state==='none'?'none':'unavailable';
 return Object.freeze({
   publicId, observed, officialState,
   observedCount:Number.isSafeInteger(result.observed_installation_count)&&result.observed_installation_count>=0?result.observed_installation_count:null,
   linksOnly:verified&&Array.isArray(official.verified_public_ids)&&official.verified_public_ids.length<=MAX_ITEMS
    ?Object.freeze(official.verified_public_ids.map(permanentId)):Object.freeze([]),
   officialRegisteredPublicId:verified&&official.official_registered_public_id!=null?permanentId(official.official_registered_public_id):null,
   verifiedLinks:verified?linked(official.linked_ids??[]):Object.freeze([]),
   resetPreviewAvailable:verified&&result.capabilities.officialResetPreview===true&&
    official.official_registered_public_id!=null&&permanentId(official.official_registered_public_id)===publicId,
 });
}
export function createOwnerDeviceLookup({read,getContext}={}){
 let serial=0, selectedId=null, selectionContext=null, state=Object.freeze({phase:'idle',data:null,message:''});
 const listeners=new Set();
 const get=()=>{try{return typeof getContext==='function'?getContext():null;}catch{return null;}};
 const publish=(phase,data=null,message='')=>{state=Object.freeze({phase,data,message});for(const l of listeners)l(state);return state;};
 const invalidate=()=>{serial++;selectedId=null;selectionContext=null;return publish('idle');};
 function getState(){
  if(selectionContext!==null&&contextIdentity(get())!==selectionContext)invalidate();
  return state;
 }
 async function dispatch(kind,value){
  const context=get(), scope=contextIdentity(context);
  if(!scope){invalidate();return publish('hold',null,'Verified Founder access is required.');}
  if(selectionContext!==null&&scope!==selectionContext)invalidate();
  let id;
  try{id=kind==='refresh'?selectedId:permanentId(value);}catch{invalidate();return publish('invalid',null,'Enter an exact permanent ID.');}
  if(!id)return publish('invalid',null,'Look up a permanent ID before refreshing.');
  if(typeof read!=='function'){invalidate();return publish('hold',null,'HOLD: the scoped device lookup endpoint is not available.');}
  selectedId=id;selectionContext=scope;
  const request=++serial;
  publish('loading',null,kind==='refresh'?'Refreshing the same ID…':'Looking up exact ID…');
  const current=()=>request===serial&&contextIdentity(get())===scope;
  try{
   // Deliberately read-only. The injected transport gets no device token, password, or raw session.
   const result=await read(Object.freeze({environment:context.environment,publicId:id,kind}));
   if(!current()){if(request===serial)invalidate();return state;}
   return publish('ready',projectDeviceRead(result,{environment:context.environment,publicId:id}));
  }catch{
   if(!current()){if(request===serial)invalidate();return state;}
   return publish('error',null,'Device details could not be verified. No changes were made.');
  }
 }
 return Object.freeze({
  lookup:value=>dispatch('lookup',value),refresh:()=>dispatch('refresh'),
  invalidate,getState,
  onState(fn){listeners.add(fn);fn(getState());return ()=>listeners.delete(fn);},
  resetPreview(){
   const now=getState(), data=now.data;
   if(now.phase!=='ready'||!data?.resetPreviewAvailable)return Object.freeze({status:'hold',message:DEVICE_HOLD});
   return Object.freeze({status:'preview',publicId:data.publicId,
    message:'Preview only: a separately approved official enrollment reset would affect the verified role binding, not normal login. No reset was sent.'});
  }
 });
}
export function mountOwnerDeviceLookup(root,{read,getContext,document:dom=globalThis.document}={}){
 if(!root||!dom?.createElement)throw Error('Device lookup mount unavailable.');
 const model=createOwnerDeviceLookup({read,getContext});
 const el=(tag,label)=>{const node=dom.createElement(tag);if(label!==undefined)node.textContent=label;return node;};
 const panel=el('section'), title=el('h3','Device Lookup / Linked IDs'), label=el('label','Exact permanent ID');
 panel.className='section card';
 const form=el('form'), field=el('input'), lookup=el('button','Look up'), refresh=el('button','Refresh'), reset=el('button','Reset preview');
 const summary=el('div'), note=el('p'), help=el('p','Normal login is separate. Observations do not verify a physical device or official enrollment.');
 const unavailable=el('p','Official device lookup is not available for this environment. Linked IDs and Reset are disabled; no device data was read.');
 const hasRead=typeof read==='function';unavailable.className='muted';
 field.type='text';field.inputMode='numeric';field.autocomplete='off';field.maxLength=19;
 lookup.type='submit';refresh.type='button';reset.type='button';note.setAttribute('aria-live','polite');
 field.disabled=!hasRead;lookup.disabled=!hasRead;form.className='actions';for(const button of [lookup,refresh,reset])button.className='mini';
 label.append(field);form.append(label,lookup,refresh,reset);panel.append(title,help);if(!hasRead)panel.append(unavailable);panel.append(form,summary,note);root.append(panel);
 const render=state=>{
  note.textContent=state.message||'';summary.replaceChildren();
  refresh.disabled=!['ready','error'].includes(state.phase);reset.disabled=!state.data?.resetPreviewAvailable;
  if(!state.data)return;
  const {data}=state;if(data.observedCount!==null)summary.append(el('p','Login observations for selected ID: '+data.observedCount+' (not a device binding).'));const list=(heading,rows,empty)=>{
   summary.append(el('h3',heading));if(!rows.length){summary.append(el('p',empty));return;}
   const dest=el('ul');for(const row of rows)dest.append(el('li',row.role+' · ID '+row.publicId));summary.append(dest);
  };
  list('Observed links only',data.observed,'No observed links returned.');
  if(data.officialState==='verified'){
   list('Verified linked IDs',data.linksOnly.length?data.linksOnly.map(publicId=>({publicId,role:'Evidence matched'})):data.verifiedLinks,'No verified linked IDs returned.');
   summary.append(el('p',data.officialRegisteredPublicId?'Official registered ID: '+data.officialRegisteredPublicId:'No official registered ID was confirmed for the association.'));
  }
  else summary.append(el('p',data.officialState==='none'?'No verified official enrollment.':DEVICE_HOLD));
  if(!data.resetPreviewAvailable&&data.officialState==='verified')summary.append(el('p',DEVICE_HOLD));
 };
 const off=model.onState(render);
 field.addEventListener('input',()=>model.invalidate());
 form.addEventListener('submit',event=>{event.preventDefault();if(hasRead)void model.lookup(field.value);});
 refresh.addEventListener('click',()=>{void model.refresh();});
 reset.addEventListener('click',()=>{note.textContent=model.resetPreview().message;});
 return Object.freeze({model,unmount(){off();model.invalidate();panel.remove();}});
}
