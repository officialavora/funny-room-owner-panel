// One-use Owner-only BABY synthetic diagnostic; no public route or automatic request.
// Root must pin separately verified exact Worker origin(s) in this held source before enabling.
export const DIAGNOSTIC_TARGETS=Object.freeze({staging:'https://funny-room-baby-stage-v1.officialavora7.workers.dev',production:null});
const SUPABASE=Object.freeze({staging:'https://supaxsiylqysvzutwjrw.supabase.co',production:'https://zspcgyhchaqpiyujyxqp.supabase.co'});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HEX=/^[a-f0-9]{64}$/;
const C='baby-provider-text-v1';
const path='/private/baby-room-text-qualification-v1';
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const secretHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
const fail=()=>Error('Private test unavailable. No second request will be sent.');
const sessionValid=(s,origin,actor)=>{
 if(s?.user?.id!==actor||typeof s.access_token!=='string')return false;
 try{const x=s.access_token.split('.')[1];const j=JSON.parse(atob(x.replace(/-/g,'+').replace(/_/g,'/')));
 return j.iss===origin+'/auth/v1'&&j.sub===actor&&j.role==='authenticated'&&j.is_anonymous===false&&UUID.test(j.session_id)&&Number.isFinite(j.exp)&&j.exp>Date.now()/1000;
 }catch{return false;}
};
const ownRoom=(rows,actor)=>{const r=Array.isArray(rows)?rows.filter(x=>String(x?.public_id)==='99999'&&x.owner_id===actor&&UUID.test(x.id)):[];return r.length===1?r[0].id:null;};
const activeReceipt=(r,room)=>r?.schemaVersion===2&&r.roomId===room&&r.state==='active'&&UUID.test(r.conversationId)&&r.roomOwnerExempt===true&&r.expiresAt===null&&r.roomWindowMinutes===null&&r.endedAt===null&&Number.isFinite(Date.parse(r.startedAt));
const validWorkerOrigin=o=>{try{const u=new URL(o);return u.protocol==='https:'&&u.origin===o&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}};
export function createDiagnosticController({client,origin,lane,actor,rows,isCurrent,workerOrigin,fetchServer=globalThis.fetch}){
 let pending=null,burned=false,busy=false;
 const room=ownRoom(rows,actor);
 const current=()=>isCurrent()&&SUPABASE[lane]===origin&&UUID.test(actor)&&room!==null&&validWorkerOrigin(workerOrigin);
 const get=async()=>{if(!current())throw fail();const x=await client.auth.getSession();const s=x.data?.session;if(x.error||!sessionValid(s,origin,actor)||!current())throw fail();return s;};
 async function status(s,id=null){const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
 try{let q=client.rpc('baby_room_conversation_v2',{p_action:'status',p_room:room,p_conversation:id,p_previous:null}).setHeader('Authorization','Bearer '+s.access_token);
 q=q.abortSignal(abort.signal);const x=await q;const after=await get();
 if(x.error||after.access_token!==s.access_token||!activeReceipt(x.data,room)||(id&&x.data.conversationId!==id))throw fail();return x.data;}finally{clearTimeout(timer);abort.abort();}}
 return {
  available:current,
  async prepare(){
   if(!current()||busy||pending||burned)throw fail();busy=true;
   try{const s=await get(),r=await status(s);if(!current())throw fail();
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),requestId=crypto.randomUUID();
    const scope={schema:'funnyroom.baby.owner-diagnostic-permit-setup.v1',lane,roomId:room,conversationId:r.conversationId,requestId,nonceSha256:await secretHash(nonce),maximumUnits:75,consentVersion:C};
    if(!current())throw fail();pending={nonce,scope,token:s.access_token};return scope;
   }finally{busy=false;}
  },
  async run(consent){
   if(!current()||busy||burned||!pending||consent!==true)throw fail();busy=true;
   const p=pending;
   try{const s=await get();if(s.access_token!==p.token)throw fail();await status(s,p.scope.conversationId);if(!current())throw fail();
    burned=true;pending=null; // Before network; no retry even on denial/timeout.
    const signal=AbortSignal.timeout(60000);
    const r=await fetchServer(workerOrigin+path,{method:'POST',headers:{'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal,body:JSON.stringify({nonce:p.nonce,requestId:p.scope.requestId,roomId:room,conversationId:p.scope.conversationId,providerTextSharingAccepted:true,providerTextSharingNoticeVersion:C})});
    const after=await get();if(after.access_token!==s.access_token||!r.ok||r.redirected)throw fail();
    const receipt=await r.json();if(!current()||!exact(receipt,['schema','lane','model','language','syntheticOnly','oneUse','maximumDebitedUnits','providerResponseSha256','evidenceSha256','elapsedMs','actualProviderResponse','publicRouteAdmitted','operationalEntitlementAdmitted','voiceAdmitted'])||receipt.schema!=='funnyroom.baby.room-text-diagnostic-receipt.v1'||receipt.lane!==lane||receipt.model!=='@cf/zai-org/glm-4.7-flash'||receipt.language!=='hi'||receipt.syntheticOnly!==true||receipt.oneUse!==true||receipt.maximumDebitedUnits!==75||!HEX.test(receipt.providerResponseSha256)||!HEX.test(receipt.evidenceSha256)||!Number.isSafeInteger(receipt.elapsedMs)||receipt.elapsedMs<0||receipt.elapsedMs>=45000||receipt.actualProviderResponse!==true||receipt.publicRouteAdmitted!==false||receipt.operationalEntitlementAdmitted!==false||receipt.voiceAdmitted!==false)throw fail();
    return receipt;
   }finally{busy=false;}
  },
  attempted:()=>burned,
 };
}
export function mountBabyDiagnostic({root,client,origin,lane,actor,rows,isCurrent}){
 const workerOrigin=DIAGNOSTIC_TARGETS[lane];if(!workerOrigin)return;
 const controller=createDiagnosticController({client,origin,lane,actor,rows,isCurrent,workerOrigin});
 if(!controller.available())return;
 const d=root.ownerDocument,box=d.createElement('section');box.className='section card';box.setAttribute('aria-label','Private BABY one-use qualification');
 const el=(tag,text)=>{const x=d.createElement(tag);x.textContent=text;return x;};
 const prepare=el('button','Verify my active BABY room and prepare one test'),run=el('button','Send one fixed synthetic Hindi question'),label=el('label','I explicitly consent to one fixed synthetic text-only Cloudflare AI qualification, no private chat/audio and a maximum 75 free units. '),agree=d.createElement('input'),info=el('p','Open your own official room 99999 in the app, keep it foreground, and switch BABY ON. No room is joined or started by this Panel.'),scope=el('pre',''),result=el('pre',''),status=el('p','');
 agree.type='checkbox';label.append(agree);status.setAttribute('role','status');prepare.type=run.type='button';run.disabled=agree.disabled=true;
 let prepared=false,busy=false;
 const active=()=>box.isConnected&&isCurrent()&&controller.available();
 const sync=()=>{prepare.disabled=busy||prepared||controller.attempted();agree.disabled=busy||!prepared||controller.attempted();run.disabled=agree.disabled||!agree.checked;};
 prepare.onclick=async()=>{if(!active()||prepare.disabled)return;busy=true;sync();try{const p=await controller.prepare();if(!active())return;prepared=true;scope.textContent=JSON.stringify(p,null,2);status.textContent='Root may review and enroll this exact short-lived permit. No raw nonce or login token is shown.';}catch{if(active())status.textContent='Active own BABY room could not be verified. No request was sent.';}finally{busy=false;if(active())sync();}};
 agree.onchange=sync;
 run.onclick=async()=>{if(!active()||run.disabled)return;busy=true;sync();try{const r=await controller.run(agree.checked===true);if(!active())return;result.textContent=JSON.stringify(r,null,2);status.textContent='Synthetic provider response verified. This is not operational room or voice admission.';}catch{if(active())status.textContent=controller.attempted()?'Outcome unconfirmed. Do not retry this test.':'Current own room or session could not be verified; no provider request sent.';}finally{busy=false;if(active())sync();}};
 box.append(el('h3','Private BABY text qualification'),info,prepare,scope,label,run,result,status);root.append(box);sync();
}
