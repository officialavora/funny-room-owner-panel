// HELD review only. No automatic calls, release, setting, write or actor credential display.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const SOURCE='4c0ce5ee05157f4abd65bcb60a67e28bd28c2039';
const TREE='a15163933af45397bb75bf48c62cb5e499123d62';
const INNER='96c8d713c27f9b0394ea15d46fa6fbc269815987b895c5f2b1438ee9f595ccea';
const FUNCTION_MD5='9a16e6b08919b5761747f15d7b9dcc83';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
function check(ok){if(!ok)throw Error('Private Stage clock verification unavailable.');}
const ACTOR_BINDING_DOMAIN='funnyroom/stage-private-mp3-clock-actor-binding-v1';
export async function stageClockActorBinding(actor){check(UUID.test(actor));const bytes=new TextEncoder().encode(ACTOR_BINDING_DOMAIN+'\n'+actor+'\n'+INNER);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
function identity(session,validateSession,now){
 validateSession(session);
 const payload=session?.access_token?.split('.')[1];check(typeof payload==='string');
 const claims=JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/')));
 check(claims.iss===STAGE+'/auth/v1'&&claims.sub===session?.user?.id&&UUID.test(claims.sub)&&UUID.test(claims.session_id)&&claims.is_anonymous===false&&claims.role==='authenticated'&&Number.isSafeInteger(claims.exp)&&Number.isFinite(now)&&claims.exp>Math.floor(now/1000));
 return {actor:claims.sub,session:claims.session_id,accessToken:session.access_token};
}
export async function verifyClock({payload,actor,elapsedMs,observedMs}){
 check(payload&&payload.clock_contract==='weekly-opening-clock-v1'&&payload.clock_actor===actor&&UUID.test(actor));
 const start=Date.parse(payload.server_now),end=Date.parse(payload.server_valid_until);
 check(Number.isFinite(start)&&Number.isFinite(end)&&end-start===30000&&Number.isFinite(elapsedMs)&&elapsedMs>=0&&elapsedMs<=10000&&Number.isFinite(observedMs)&&start<=observedMs&&observedMs<end);
 const actorBindingSha256=await stageClockActorBinding(actor);
 return {schema:'stage-opening-clock-observation-held-v2',actorBindingContract:'stage-private-mp3-clock-actor-binding-v1',actorBindingSha256,source:SOURCE,tree:TREE,versionCode:162,innerSealSha256:INNER,environment:'staging',projectRef:'supaxsiylqysvzutwjrw',clockContract:'weekly-opening-clock-v1',functionMd5Expected:FUNCTION_MD5,actorEchoVerified:true,actualStageClockReadbackVerified:true,readOnly:true,providerMutation:false,serverNow:new Date(start).toISOString(),serverValidUntil:new Date(end).toISOString(),verifiedAt:new Date(observedMs).toISOString(),roundTripMs:Math.ceil(elapsedMs),releaseAdmitted:false};
}
export async function readStageOpeningClock({client,origin,actor,isCurrent,validateSession,monotonic=()=>performance.now(),wall=()=>Date.now()}){
 check(origin===STAGE&&client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&UUID.test(actor)&&isCurrent()===true);
 const readSession=async()=>{check(isCurrent()===true);const r=await client.auth.getSession();check(!r.error);return identity(r.data?.session,validateSession,wall());};
 const before=await readSession();check(before.actor===actor);const tick=monotonic();
 const r=await client.rpc('load_weekly_opening_payload_v1').setHeader('Authorization','Bearer '+before.accessToken);
 const elapsed=monotonic()-tick,after=await readSession(),observedMs=wall();
 check(isCurrent()===true&&!r.error&&before.actor===after.actor&&before.session===after.session);
 const result=await verifyClock({payload:r.data,actor:before.actor,elapsedMs:elapsed,observedMs});check(isCurrent()===true&&wall()<Date.parse(result.serverValidUntil));return result;
}
export function mountStageOpeningClock({root,...options}){
 if(options.origin!==STAGE||!root?.isConnected||options.isCurrent()!==true||root.querySelector('[data-stage-opening-clock-held]'))return;
 const d=root.ownerDocument,section=d.createElement('section'),heading=d.createElement('h3'),note=d.createElement('p'),button=d.createElement('button'),proof=d.createElement('pre');
 section.dataset.stageOpeningClockHeld='';heading.textContent='Verify current private Stage opening clock';note.textContent='Read-only check. Valid for 30 seconds; no release or signing admission.';button.type='button';button.textContent='Read current Stage clock';proof.setAttribute('role','status');section.append(heading,note,button,proof);root.append(section);
 let seq=0;
 button.onclick=async()=>{if(button.disabled||options.isCurrent()!==true)return;const thisSeq=++seq;button.disabled=true;proof.textContent='';try{const r=await readStageOpeningClock(options);if(options.isCurrent()!==true||thisSeq!==seq)return;proof.textContent=JSON.stringify(r,null,2);const wait=Math.max(0,Date.parse(r.serverValidUntil)-Date.now());setTimeout(()=>{if(thisSeq===seq)proof.textContent='Clock observation expired. Read again if required.';},wait);}catch{if(options.isCurrent()===true&&thisSeq===seq)proof.textContent='Clock read unavailable.';}finally{button.disabled=false;}};
}
