import {mountProductionZegoRoomSelector} from './production-zego-room-draft.mjs?v=20261223';
const PROD='https://zspcgyhchaqpiyujyxqp.supabase.co';
const READ='owner_read_production_agora_issuance_control_v1';
const WRITES={stop:'owner_request_production_agora_issuance_stop_v1',resume:'owner_resume_production_agora_issuance_v1'};
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const rev=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(x)&&BigInt(x)<=9223372036854775807n;
const liveSession=(s,actor)=>{
 if(!uuid.test(actor||'')||s?.user?.id!==actor||typeof s?.access_token!=='string')return null;
 try{
  const parts=s.access_token.split('.');
  if(parts.length!==3)return null;
  const claims=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.iss!==PROD+'/auth/v1'||claims.sub!==actor||claims.role!=='authenticated'||claims.is_anonymous!==false||!uuid.test(claims.session_id||''))return null;
  return {id:claims.session_id,token:s.access_token};
 }catch{return null;}
};
export const validateProductionVoiceRead=value=>{
 if(value?.schemaVersion!==1||value.environment!=='production'||value.provider!=='agora'||!rev(value.revision)||
  typeof value.issuanceBlocked!=='boolean'||typeof value.canRequestStop!=='boolean'||typeof value.canResume!=='boolean'||
  value.runtimeOff!==null||value.canAdmitPrivateMic!==false||
  (value.issuanceBlocked?(value.canRequestStop||!Number.isFinite(Date.parse(value.drainNotBefore))):(value.canResume||value.drainNotBefore!==null)))return null;
 return {...value};
};
export function createProductionVoiceRpc({client,actor,origin,isCurrent,timeout=12000}){
 let scope=null,authorization=null;
 const attach=async()=>{
  if(origin!==PROD||client?.supabaseUrl!==PROD||!isCurrent())throw Error('Voice control unavailable');
  const {data,error}=await client.auth.getSession();
  const s=error?null:liveSession(data?.session,actor);
  if(!isCurrent()||!s||(scope&&scope!==s.id))throw Error('Founder session changed');
  scope=s.id;return s;
 };
 const invoke=async(name,args)=>{
  const controller=new AbortController();
  let timer;
  try{
   const result=await Promise.race([(async()=>{
    const first=await attach();
    if(controller.signal.aborted)throw Error('Voice outcome unverified');
    const request=client.rpc(name,args).setHeader('Authorization','Bearer '+first.token);
    const {data,error}=await request.abortSignal(controller.signal);
    if(controller.signal.aborted)throw Error('Voice outcome unverified');
    const after=await attach();
    if(first.id!==after.id||controller.signal.aborted)throw Error('Founder session changed');
    if(error)throw Error('Voice outcome unverified');
    return data;
   })(),new Promise((_,reject)=>{
    timer=setTimeout(()=>{controller.abort();reject(Error('Voice outcome unverified'));},timeout);
   })]);
   return result;
  }finally{clearTimeout(timer);controller.abort();}
 };
 return {async read(){
  authorization=null;
  const response=await invoke(READ,{});
  authorization=validateProductionVoiceRead(response);
  return response;
 }, async send(command,{revision,id,reason}={}){
  if(!Object.hasOwn(WRITES,command)||!rev(revision)||!uuid.test(id||'')||typeof reason!=='string'||reason!==reason.trim()||reason.length<3||reason.length>300)throw Error('Exact voice command required');
  const cap=authorization;
  if(!cap||cap.revision!==revision||(command==='stop'?!cap.canRequestStop:!cap.canResume))throw Error('Voice command is not admitted');
  authorization=null;
  return invoke(WRITES[command],{p_expected_revision:revision,p_request_id:id,p_reason:reason});
 }};
}
export function showProductionVoiceCapability({root,isCurrent,environment,rpc,mappingRpc,confirm=globalThis.confirm?.bind(globalThis),makeId=()=>globalThis.crypto.randomUUID()}){
 if(environment!=='production'||!root||!isCurrent()||!rpc)return false;
 const {ownerDocument:doc}=root,el=(tag,label)=>{const n=doc.createElement(tag);n.textContent=label;return n;};
 const page=el('section','');page.className='card';
 page.append(el('h3','Room voice provider'),el('p','Production credential issuance • Founder'));
 page.append(el('p','This controls only whether the existing Agora broker can issue new credentials. It does not turn room voice off, end active calls, or enable the BABY private microphone.'));
 const stateLabel=el('p','Checking the current server state…');
 stateLabel.setAttribute('role','status');
 const reason=el('textarea','');reason.maxLength=300;reason.setAttribute('aria-label','Reason for credential issuance change');
 const stop=el('button','Stop new Agora credentials'),resume=el('button','Resume legacy Agora credentials'),refresh=el('button','Refresh server state');
 for(const b of [stop,resume,refresh]){b.type='button';b.className='mini';}
 const list=el('ul','');
 for(const provider of ['Cloudflare RealtimeKit','Tencent RTC','ZEGOCLOUD'])list.append(el('li',provider+': not connected to the checked Production credential broker.'));
 page.append(stateLabel,reason,stop,resume,refresh,list);
 if(!isCurrent())return false;
 root.replaceChildren(page);
 if(mappingRpc){
  const mapping=el('div','');page.append(mapping);
  mountProductionZegoRoomSelector({root:mapping,rpc:mappingRpc,environment,confirm,current:()=>isCurrent()&&page.parentNode===root});
 }
 const valid=()=>isCurrent()&&page.parentNode===root;
 let state=null,busy=false,attempt=null;
 function paint(message){
  if(!valid())return;
  const r=reason.value.trim(),ready=!!state&&!busy&&r.length>=3&&r.length<=300;
  stop.disabled=!(ready&&state.canRequestStop);
  resume.disabled=!(ready&&state.canResume);
  reason.disabled=busy||!state||!(state.canRequestStop||state.canResume);
  refresh.disabled=busy;
  if(message)stateLabel.textContent=message;
  else if(state)stateLabel.textContent=state.issuanceBlocked
    ?'New Agora credential issuance is blocked. Active room voice and device teardown have not been verified.'
    :'Legacy Agora credential issuance is allowed. '+(state.canRequestStop?'A stop request is admitted.':'Stop and resume are not admitted.');
 }
 async function read(message){
  if(!valid()||busy)return;
  busy=true;state=null;paint('Checking the current server state…');
  try{
   const next=validateProductionVoiceRead(await rpc.read());
   if(!valid())return;
   state=next;
   if(next&&attempt&&next.revision!==attempt.revision)attempt=null;
  }catch{state=null;}
  finally{busy=false;if(valid())paint(state?message:'Server state could not be verified. Stop and resume are disabled.');}
 }
 async function command(name){
  if(!valid()||busy||!state||(name==='stop'?!state.canRequestStop:!state.canResume))return;
  const note=reason.value.trim();
  if(note.length<3||note.length>300)return;
  const snap=state,warning=name==='stop'?'Stop issuing NEW Agora credentials? This does not turn off active room voice.':'Resume issuance through the existing legacy Agora broker? This does not switch providers.';
  if(typeof confirm!=='function'||!confirm(warning)||!valid()||snap!==state)return;
  if(attempt&&attempt.revision===snap.revision&&(attempt.command!==name||attempt.reason!==note)){
   paint('There is an unverified request for this revision. Re-enter its original reason and retry the same action, or refresh after the server changes.');return;
  }
  try{
   if(!attempt)attempt={id:makeId(),command:name,revision:snap.revision,reason:note};
  }catch{paint('A secure request ID could not be created. No command was sent.');return;}
  busy=true;paint('Sending the confirmed issuance command…');
  let outcome;
  try{const {revision,id,reason:why}=attempt;outcome=await rpc.send(name,{revision,id,reason:why});}catch{}
  busy=false;
  if(!valid())return;
  if(!outcome||outcome.runtimeOff!==null||outcome.canAdmitPrivateMic!==false||!rev(outcome.revision)||typeof outcome.issuanceBlocked!=='boolean'){
   state=null;paint('Command outcome is unverified. Refresh before retrying; no automatic retry was sent.');return;
  }
  state=null;
  await read();
 }
 reason.oninput=()=>paint();
 stop.onclick=()=>command('stop');
 resume.onclick=()=>command('resume');
 refresh.onclick=()=>read();
 paint();
 return read().then(()=>true);
}

// Isolated RPC scope: existing Agora lifecycle APIs are unchanged.
export function createProductionZegoMappingRpc({client,actor,origin,isCurrent}){
 let sid=null;
 return async(name,args={})=>{
  const keys=Object.keys(args).sort().join(',');
  let ok=false;
  if(name==='staff_list_rooms')ok=keys==='p_limit,p_live_only,p_search'&&args.p_limit===50&&args.p_live_only===false&&args.p_search==='';
  else if(['owner_read_production_zego_mapping_v1','owner_list_production_zego_mapping_proofs_v1'].includes(name))
   ok=keys==='p_room'&&typeof args.p_room==='string'&&uuid.test(args.p_room);
  else if(name==='owner_write_production_zego_mapping_v1')
   ok=keys==='p_action,p_expected_revision,p_proof,p_reason,p_request,p_room'&&[args.p_room,args.p_request].every(x=>typeof x==='string'&&uuid.test(x))&&rev(args.p_expected_revision)&&typeof args.p_reason==='string'&&args.p_reason===args.p_reason.trim()&&args.p_reason.length>=3&&args.p_reason.length<=300&&(args.p_action==='set'?typeof args.p_proof==='string'&&uuid.test(args.p_proof):args.p_action==='archive'&&args.p_proof===null);
  if(!ok||origin!==PROD||client?.supabaseUrl!==PROD||!isCurrent())throw Error('Production draft unavailable');
  const controller=new AbortController();
  let timer;
  try{
   return await Promise.race([(async()=>{
    const before=await client.auth.getSession(), first=before.error?null:liveSession(before.data?.session,actor);
    if(!isCurrent()||controller.signal.aborted||!first||(sid&&sid!==first.id))throw Error('Session changed');
    sid=first.id;
    const result=await client.rpc(name,args).setHeader('Authorization','Bearer '+first.token).abortSignal(controller.signal);
    const after=await client.auth.getSession(), second=after.error?null:liveSession(after.data?.session,actor);
    if(!isCurrent()||controller.signal.aborted||!second||first.id!==second.id||first.token!==second.token||result.error)throw Error('Draft result unverified');
    if(name==='staff_list_rooms'){
     if(!Array.isArray(result.data))throw Error('Rooms unavailable');
     return result.data.slice(0,50).filter(r=>typeof r?.id==='string'&&uuid.test(r.id)&&typeof r.name==='string').map(r=>({id:r.id,name:r.name.slice(0,80)}));
    }
    return result.data;
   })(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Draft result unverified'));},12000);})]);
  }finally{clearTimeout(timer);controller.abort();}
 };
}
