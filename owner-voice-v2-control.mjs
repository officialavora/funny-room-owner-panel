// Held Stage-only Founder panel v2. Existing legacy voice controls are not replaced.
// Additive server readiness RPC must be actually qualified; missing read -> no write.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',providers=['agora','cloudflare','tencent','zegocloud'],labels={agora:'Agora',cloudflare:'Cloudflare RealtimeKit',tencent:'Tencent RTC',zegocloud:'ZEGOCLOUD'};
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
const rev=x=>Number.isSafeInteger(x)&&x>=1, date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const READ='owner_read_voice_v2_readiness',START='owner_request_voice_activation_v2',SWITCH='owner_request_voice_handoff_v2',STATUS='owner_read_voice_handoff_v2';
const reasonText={choose_provider:'Choose and save the next provider in the existing control first.',already_enabled:'This provider is already routed ON; no new activation requested.',provider_admission_unverified:'Provider admission or verified build evidence is absent or expired.',scoped_runner_unverified:'Scoped runtime/retirement capability is not verified.',private_issuer_unverified:'Private native issuer integration is not verified.',free_budget_unverified:'No current verified zero-cost reservation is available.',history_unverified:'The old runtime generation could not be verified.',operation_pending:'An existing v2 operation is held; no new request.',legacy_retirement_pending:'An earlier retirement operation remains pending; no new request.',ready:'A bounded verified reservation is available for separate Owner confirmation.'};
const shapeKeys=['schemaVersion','environment','prepareRevision','runtimeRevision','desiredProvider','enabled','activeProvider','mode','reason','privateIssuerVerified','canRequest','budgetOptions','pendingOperationId','pendingPhase','pendingExpiresAt','routingChanged','deviceCallVerified','checkedAt'];
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
export function validateVoiceV2Read(r){
 if(!exact(r,shapeKeys)||r.schemaVersion!==2||r.environment!=='staging'||!rev(r.prepareRevision)||!rev(r.runtimeRevision)||(r.desiredProvider!==null&&!providers.includes(r.desiredProvider))||typeof r.enabled!=='boolean'||(r.enabled?!providers.includes(r.activeProvider):r.activeProvider!==null)||!['none','first','same','handoff'].includes(r.mode)||!Object.hasOwn(reasonText,r.reason)||typeof r.privateIssuerVerified!=='boolean'||typeof r.canRequest!=='boolean'||r.canRequest!==(r.reason==='ready')||r.routingChanged!==false||r.deviceCallVerified!==false||!date(r.checkedAt)||!Array.isArray(r.budgetOptions)||r.budgetOptions.length>20)return null;
 const seen=new Set();
 for(const b of r.budgetOptions){if(!exact(b,['id','reserveSeconds','expiresAt','costMinor'])||!uuid(b.id)||seen.has(b.id)||!Number.isSafeInteger(b.reserveSeconds)||b.reserveSeconds<=0||b.costMinor!==0||!date(b.expiresAt)||Date.parse(b.expiresAt)<=Date.parse(r.checkedAt)+30000)return null;seen.add(b.id);}
 if(r.canRequest?(!r.privateIssuerVerified||r.mode==='none'||!r.desiredProvider||r.budgetOptions.length===0):r.budgetOptions.length!==0)return null;
 if(r.mode==='first'&&(r.enabled||r.runtimeRevision!==1)||r.mode==='same'&&r.enabled||r.mode==='handoff'&&r.enabled&&r.activeProvider===r.desiredProvider)return null;
 if(r.pendingOperationId===null){if(r.pendingPhase!==null||r.pendingExpiresAt!==null)return null;}else if(!uuid(r.pendingOperationId)||!['retiring_old','awaiting_activation','expired_held'].includes(r.pendingPhase)||!date(r.pendingExpiresAt)||r.reason!=='operation_pending'||r.canRequest)return null;
 return Object.freeze({...r,budgetOptions:r.budgetOptions.map(x=>Object.freeze({...x}))});
}
const session=(s,actor)=>{
 if(!uuid(actor)||s?.user?.id!==actor||typeof s.access_token!=='string')return null;
 try{const p=s.access_token.split('.');if(p.length!==3)return null;const claims=JSON.parse(atob(p[1].replace(/-/g,'+').replace(/_/g,'/')));if(claims.iss!==STAGE+'/auth/v1'||claims.sub!==actor||claims.role!=='authenticated'||claims.is_anonymous!==false||!uuid(claims.session_id))return null;return {id:claims.session_id,token:s.access_token};}catch{return null;}
};
function argsAllowed(name,a){
 if(a?.p_environment!=='staging')return false;
 if(name===READ)return exact(a,['p_environment']);
 if(name===STATUS)return exact(a,['p_environment','p_operation_id'])&&uuid(a.p_operation_id);
 return [START,SWITCH].includes(name)&&exact(a,['p_environment','p_provider','p_prepare_revision','p_runtime_revision','p_request_id','p_budget_id'])&&providers.includes(a.p_provider)&&rev(a.p_prepare_revision)&&rev(a.p_runtime_revision)&&uuid(a.p_request_id)&&uuid(a.p_budget_id);
}
export function createStageVoiceV2Rpc({client,actor,origin,isCurrent,timeout=12000}={}){
 let sid=null,authorization=null;
 const current=()=>origin===STAGE&&client?.supabaseUrl===STAGE&&typeof isCurrent==='function'&&isCurrent();
 const attach=async()=>{if(!current())throw Error('Stage v2 unavailable');const {data,error}=await client.auth.getSession();const s=error?null:session(data?.session,actor);if(!current()||!s||sid&&sid!==s.id)throw Error('Founder session changed');sid=s.id;return s;};
 async function invoke(name,a){
  if(!argsAllowed(name,a)||!current())throw Error('Invalid Stage voice scope');
  const controller=new AbortController();let timer;
  try{return await Promise.race([(async()=>{const first=await attach();if(controller.signal.aborted)throw Error('Voice result unverified');const res=await client.rpc(name,a).setHeader('Authorization','Bearer '+first.token).abortSignal(controller.signal);const after=await attach();if(controller.signal.aborted||after.id!==first.id||res.error)throw Error('Voice result unverified');return res.data;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Voice result unverified'));},timeout);})]);}finally{clearTimeout(timer);controller.abort();}
 }
 return {
  async read(){authorization=null;const r=await invoke(READ,{p_environment:'staging'});authorization=validateVoiceV2Read(r);return r;},
  async request(mode,{provider,prepareRevision,runtimeRevision,budgetId,requestId}={}){
   const cap=authorization;authorization=null;
   if(!cap?.canRequest||cap.mode!==mode||cap.desiredProvider!==provider||cap.prepareRevision!==prepareRevision||cap.runtimeRevision!==runtimeRevision||!cap.budgetOptions.some(b=>b.id===budgetId)||!uuid(requestId))throw Error('Fresh authoritative voice readiness required');
   return invoke(mode==='handoff'?SWITCH:START,{p_environment:'staging',p_provider:provider,p_prepare_revision:prepareRevision,p_runtime_revision:runtimeRevision,p_request_id:requestId,p_budget_id:budgetId});
  },
  async status(id){return invoke(STATUS,{p_environment:'staging',p_operation_id:id});}
 };
}
const sameReady=(a,b,id)=>a&&b&&a.canRequest&&b.canRequest&&a.mode===b.mode&&a.prepareRevision===b.prepareRevision&&a.runtimeRevision===b.runtimeRevision&&a.desiredProvider===b.desiredProvider&&a.activeProvider===b.activeProvider&&a.enabled===b.enabled&&Date.parse(b.checkedAt)>=Date.parse(a.checkedAt)&&a.budgetOptions.some(x=>x.id===id&&b.budgetOptions.some(y=>y.id===id&&y.reserveSeconds===x.reserveSeconds&&y.expiresAt===x.expiresAt&&y.costMinor===0));
export function mountStageVoiceV2({root,rpc,isCurrent,confirm=globalThis.confirm?.bind(globalThis),makeId=()=>globalThis.crypto.randomUUID(),onRoutingInvalidated=()=>{},onRoutingRead=()=>true}={}){
 if(!root||!rpc||typeof isCurrent!=='function'||!isCurrent())return false;
 const doc=root.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const page=el('section');page.className='card';
 const status=el('p','Checking verified v2 control…');status.setAttribute('role','status');
 const summary=el('p','Current provider state unverified.');
 const budget=el('select');budget.setAttribute('aria-label','Verified zero-cost participant-seconds reservation');
 const action=el('button','Activate or switch checked provider'),refresh=el('button','Refresh voice evidence');
 action.type=refresh.type='button';action.className=refresh.className='btn';
 page.append(el('h4','Verified voice activation & handoff'),el('p','Separate Stage-only control. Preparing a provider never turns on voice. Routing proof is not proof of a device call.'),summary,status,budget,action,refresh);
 root.replaceChildren(page);
 const current=()=>isCurrent()&&root.contains(page);let state=null,busy=false,requestUnknown=false;
 function paint(message){
  if(!current())return;
  if(message)status.textContent=message;
  action.disabled=busy||requestUnknown||!state?.canRequest||!state.budgetOptions.some(b=>b.id===budget.value);
  budget.disabled=busy||requestUnknown||!state?.canRequest;
  refresh.disabled=busy;
 }
 function setState(r){
  state=r;budget.replaceChildren();const empty=el('option','Choose verified reservation');empty.value='';budget.append(empty);
  if(!r){summary.textContent='Current provider state unverified.';budget.value='';return;}
  summary.textContent='Selected: '+(labels[r.desiredProvider]??'Not selected')+' · Routing: '+(r.enabled?labels[r.activeProvider]:'OFF')+' · Private issuer: '+(r.privateIssuerVerified?'verified by server':'not verified');
  for(const b of r.budgetOptions){const o=el('option',b.reserveSeconds.toLocaleString()+' reserved participant seconds · zero approved cost · expires '+b.expiresAt);o.value=b.id;budget.append(o);}
  budget.value=r.budgetOptions.length===1?r.budgetOptions[0].id:'';
  action.textContent=r.mode==='handoff'?'Switch to checked provider':'Activate checked provider';
 }
 async function statusOnce(id){
  try{const r=await rpc.status(id);if(!current())return;
   if(r?.operationId!==id||r.routingChanged!==false||r.deviceCallVerified!==false||typeof r.readBackVerified!=='boolean'||!['retiring_old','awaiting_activation','expired_held','routing_verified','operation_unverified'].includes(r.status)){paint('Operation evidence could not be verified. Refresh; no retry sent.');return;}
   paint(r.status==='routing_verified'&&r.readBackVerified?'Server routing readback verified. Device call not verified.':r.status==='expired_held'?'Operation expired and remains held. No automatic retry.':r.status==='operation_unverified'?'Current routing could not be verified. Refresh.':'Operation pending; verified retirement or activation proof is still required.');
  }catch{if(current())paint('Operation evidence unavailable. Refresh; no retry sent.');}
 }
 async function read(){
  if(!current()||busy)return;busy=true;setState(null);paint('Checking verified v2 server control…');onRoutingInvalidated();
  let observed=null,readCompleted=false;
  try{observed=validateVoiceV2Read(await rpc.read());if(!current())return;readCompleted=true;const synchronized=await onRoutingRead(observed);if(!current())return;
   if(!observed||synchronized===false){paint('Voice v2 readiness or routing agreement unverified. No activation or switch available.');return;}
   requestUnknown=false;setState(observed);paint(reasonText[observed.reason]);if(observed.pendingOperationId)await statusOnce(observed.pendingOperationId);}
  catch{if(current()){if(!readCompleted)try{await onRoutingRead(null);}catch{}if(current())paint('Voice v2 server or private issuer is unavailable. Existing voice controls remain separate; no new activation or switch available.');}}
  finally{busy=false;if(current())paint();}
 }
 async function request(){
  if(!current()||busy||requestUnknown||action.disabled||!state?.canRequest)return;
  const before=state,id=budget.value,chosen=before.budgetOptions.find(x=>x.id===id);if(!chosen)return;
  const message=(before.mode==='handoff'?'Request checked provider handoff to ':'Request checked provider activation for ')+labels[before.desiredProvider]+' with '+chosen.reserveSeconds+' reserved participant seconds and zero approved cost? This does not promise a live device call.';
  if(typeof confirm!=='function'||!confirm(message)||!current()||before!==state)return;
  busy=true;let writeMayHaveOccurred=false;paint('Rechecking current provider, proof and reservation…');
  try{
   const fresh=validateVoiceV2Read(await rpc.read());if(!current())return;
   if(!sameReady(before,fresh,id)){onRoutingInvalidated();const synchronized=await onRoutingRead(fresh);if(!current())return;setState(synchronized===false?null:fresh);paint('Provider or reservation changed. Review the refreshed state; no request sent.');return;}
   let requestId;try{requestId=makeId();if(!uuid(requestId))throw Error('bad');}catch{paint('Could not create a secure request ID; no request sent.');return;}
   requestUnknown=true;setState(null);paint('Sending one confirmed request…');onRoutingInvalidated();writeMayHaveOccurred=true;
   const r=await rpc.request(fresh.mode,{provider:fresh.desiredProvider,prepareRevision:fresh.prepareRevision,runtimeRevision:fresh.runtimeRevision,budgetId:id,requestId});
   if(!current())return;
   const phase=fresh.mode==='handoff'?'retiring_old':'awaiting_activation',offRev=fresh.enabled?fresh.runtimeRevision+1:fresh.runtimeRevision;
   if(!r||!uuid(r.operationId)||r.phase!==phase||r.routingChanged!==fresh.enabled||r.offRuntimeRevision!==offRev||r.reserveSeconds!==chosen.reserveSeconds){paint('Request outcome unverified. Refresh; no automatic retry.');return;}
   paint('Request recorded. Waiting for independent provider proof; no device call verified.');
   await statusOnce(r.operationId);
  }catch{if(current())paint('Request outcome unverified. Refresh; no automatic retry.');}
  finally{if(current()&&writeMayHaveOccurred)try{await onRoutingRead(null);}catch{}busy=false;if(current())paint();}
 }
 budget.onchange=()=>paint();action.onclick=request;refresh.onclick=read;paint();void read();return true;
}
