// Held Stage-only addition alongside existing founder diagnostic; no ordinary provider setup.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function createOwnerStageNativePermit({client,lane,origin,isCurrent,isFounder,now=Date.now}){
 let pending=null,busy=false,attempted=false;
 const ready=()=>lane==='staging'&&origin===STAGE&&isFounder()===true&&isCurrent()===true;
 const fail=()=>Error('Private Stage permit unavailable; no inference request sent.');
 async function rpc(name,args){if(!ready()||busy||attempted)throw fail();busy=true;try{const x=await client.rpc(name,args);if(x.error||!ready())throw fail();return x.data}finally{busy=false}}
 return {ready,
  async preview(request=null){pending=null;if(request!==null&&!UUID.test(request))throw fail();const v=await rpc('owner_read_baby_stage_native_diagnostic_v1',{p_request:request});if(v?.schema!=='funnyroom.baby.stage-native-diagnostic-owner-preview.v1'||!UUID.test(v.requestId||'')||(request!==null&&v.requestId!==request)||v.testPublicId!=='103374'||v.roomPublicId!=='99999'||v.consentVersion!=='baby-stage-synthetic-native-v1'||v.state!=='awaiting_founder'||v.syntheticOnly!==true||v.maximumUnits!==75||!Number.isFinite(Date.parse(v.expiresAt))||Date.parse(v.expiresAt)<=now())throw fail();pending=v;return v},
  async approve(explicit){if(explicit!==true||!pending||Date.parse(pending.expiresAt)<=now()||!ready()||busy||attempted)throw fail();attempted=true;busy=true;try{const x=await client.rpc('owner_approve_baby_stage_native_diagnostic_v1',{p_request:pending.requestId,p_confirm:true});const v=x.data;if(x.error||!ready()||v?.requestId!==pending.requestId||v.state!=='approved'||v.syntheticOnly!==true||v.maximumUnits!==75||!Number.isFinite(Date.parse(v.expiresAt))||Date.parse(v.expiresAt)<=now()||Date.parse(v.expiresAt)>now()+120000)throw fail();return v}finally{busy=false;pending=null}}
 }
}

export function mountOwnerStageNativePermit({root,client,lane,origin,actor,isCurrent,isFounder,validateSession,now=Date.now,confirmApproval=()=>globalThis.confirm('Approve this exact synthetic Stage test actor request for up to 120 seconds? This does not send an inference request.')}){
 const current=()=>root?.isConnected===true&&!!actor&&isCurrent()===true&&isFounder()===true&&lane==='staging'&&origin===STAGE;
 if(!current())return null;
 const secured={rpc:async(name,args)=>{
  if(!current())throw Error('Unavailable');
  const {data,error}=await client.auth.getSession();const session=data?.session;
  if(error||!session||session.user?.id!==actor||!current())throw Error('Unavailable');
  validateSession(session);
  const checked=await client.rpc('current_authority_contexts');
  if(checked.error||checked.data?.is_founder!==true||!current())throw Error('Unavailable');
  return client.rpc(name,args);
 }};
 const permit=createOwnerStageNativePermit({client:secured,lane,origin,isCurrent:current,isFounder,now});
 const doc=root.ownerDocument,make=(tag,label)=>{const e=doc.createElement(tag);e.textContent=label;return e};
 const title=make('h3','BABY · private Stage native test permit');
 const status=make('p','No request reviewed. Only test ID 103374 in official room 99999; synthetic text only, up to 75 units. No inference is sent here.');
 const preview=make('button','Preview pending request'),approve=make('button','Approve exact preview (120 seconds max)');
 preview.type=approve.type='button';preview.className=approve.className='btn';approve.disabled=true;
 let busy=false,attempted=false;
 root.append(title,status,preview,approve);
 const render=(message)=>{if(current())status.textContent=message};
 preview.onclick=async()=>{if(!current()||busy||attempted)return;busy=true;preview.disabled=true;approve.disabled=true;try{
  const v=await permit.preview(null);if(current()){render('Verified pending synthetic request for test ID 103374 in room 99999. Consent expires '+new Date(v.expiresAt).toISOString()+'. Maximum 75 units. No inference sent.');approve.disabled=false;}
 }catch{render('No sole eligible pending request is verified. Nothing approved.');}finally{busy=false;if(current()&&!attempted)preview.disabled=false;}};
 approve.onclick=async()=>{if(!current()||busy||attempted||approve.disabled)return;if(confirmApproval()!==true)return;if(!current())return;busy=true;attempted=true;preview.disabled=approve.disabled=true;try{
  const v=await permit.approve(true);render('Exact synthetic permit approved until '+new Date(v.expiresAt).toISOString()+'. No inference sent from this panel.');
 }catch{render('Approval unavailable or outcome unknown. Do not retry; verify the existing permit through its official status.');}finally{busy=false;}};
 return {preview,approve,status};
}
