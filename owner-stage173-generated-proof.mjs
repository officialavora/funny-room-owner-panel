// Exact Stage173 private diagnostic source and opaque actor pins. No current backend or actor is independently verified. Private test requires separate closed-scope proof; no release admission.
// Existing MP3 helper is injected from the exact verified Owner source; no alternative transport.
import {GENERATED_SILENCE_CONTRACT,GENERATED_SILENCE_BYTES,GENERATED_SILENCE_SHA256,makeVerifiedGeneratedSilence} from './owner-stage163-generated-silence.mjs?v=04465dce19f5';
export const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
export const SOURCE='b24025370a0561b74e53a3bd1d651ffc20629586';
export const TREE='e7e32d54bcbaf86544aec4a4195df353ae532a13';
export const SOURCE_PROJECTION_SHA256='e89c9ab5151eba96bc2767874fbf7f29a31988dffcba6f45637affc9cd086df2'; // Actual #2924 support-seal source-only projection, not candidate admission.
export const RAW='e89c9ab5151eba96bc2767874fbf7f29a31988dffcba6f45637affc9cd086df2';
export const CLOCK_DDL_MD5='9a16e6b08919b5761747f15d7b9dcc83';
export const FIXTURE_SHA=GENERATED_SILENCE_SHA256;
export const FIXTURE_BYTES=GENERATED_SILENCE_BYTES;
export const ACTOR_DOMAIN='funnyroom/stage-private-mp3-clock-actor-binding-v1';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const HASH=/^(?!0{64}$)[a-f0-9]{64}$/;
const OLD_SEALS=Object.freeze(['3736b80b4032f59b168272c1f4f0c1b5adb85e9a14279c664bb12c5a4cee24f3','db45b0d8471cb9d42002806ada2ff4781069ac30db2534054738ddb8eac8ce45','969b59feb396922764938bd96f121d94b2148bf71e70b57c842fbb070c28669c','96c8d713c27f9b0394ea15d46fa6fbc269815987b895c5f2b1438ee9f595ccea','9977d225fa735e2563d8b4079beef69e9d9f2773be5576a2d48414ec376b0b43','b977d1ec2d58bacdfb1929e45e4a2b02a68132ad8bbcd122ab11fd9d731dc38b','cbb606d3661fa90ab702c8e26618016b35f4ef6e51b66bb48b8a2f4d09ba27af','7146b36e70828ecabd30a6b81c9e4d1713051f0405cb4d038254969013d68bd9','100a23a31c1e1a4baa0ee33ce9b403bb4e015276f01c6bd312f0e8f543718557','911caeb7e3b7f447b3032d6902878b58da4506a23f795f701793bc209914f351','e5b3fc59080e4441f4f5b9fae3607482c475c562fbbd46ff1419fe3681083ab3','97fabdecc9fb65e5a4f85b051934c33399260f8412165565cc65ba19df2745c3','343457c3d07726c19c04c48a64b72fb32b8ce74f2e01dd197c0e39f427d8af8d','122895190a0a73eecf36763e9a27c0b78d8f8b5c11520e263b559a77f40c2aed','6daf88359d5775c5666c6f20fdaf1e9063175e15200a1885fa9541d257c49a2d','f27a7890e418d9c3c8921d5bb06e4a10f10130f543a47abc94d790742ab7fd24']);
export const HELD_PIN=Object.freeze({source:SOURCE,tree:TREE,rawProjectionSha256:RAW,versionCode:173,innerSealSha256:'e196eb780d1a16f7a6d14f426c373abdf2dc4330315809040b0cd74d3330538a',expectedActorBindingSha256:'e7c2c7fa0cb5c1433168fba882596418eeb0bd38770fcc438aa9ba8e9e3c1647',fixtureSha256:FIXTURE_SHA,fixtureBytes:FIXTURE_BYTES,reviewedAdmission:false});
function check(ok){if(!ok)throw Error('Current private Stage candidate proof unavailable.');}
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
export function validPin(p){
 return !!p&&typeof p==='object'&&Object.keys(p).length===Object.keys(HELD_PIN).length&&Object.keys(HELD_PIN).every(k=>Object.hasOwn(p,k)&&p[k]===HELD_PIN[k])&&p.versionCode===173&&HASH.test(p.rawProjectionSha256??'')&&HASH.test(p.innerSealSha256??'')&&!OLD_SEALS.includes(p.innerSealSha256)&&HASH.test(p.expectedActorBindingSha256??'')&&p.reviewedAdmission===true;
}
export async function actorBinding(actor,inner){
 check(UUID.test(actor)&&inner===HELD_PIN.innerSealSha256&&HASH.test(inner)&&!OLD_SEALS.includes(inner));
 return digest(new TextEncoder().encode(ACTOR_DOMAIN+'\n'+actor+'\n'+inner));
}
function identity(session,validateSession,wall){
 validateSession(session); const parts=session?.access_token?.split('.');check(parts?.length===3);
 const c=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
 check(c.iss===STAGE+'/auth/v1'&&c.sub===session?.user?.id&&UUID.test(c.sub)&&UUID.test(c.session_id)&&c.role==='authenticated'&&c.is_anonymous===false&&Number.isSafeInteger(c.exp)&&Number.isFinite(wall())&&c.exp>Math.floor(wall()/1000));
 return {actor:c.sub,session:c.session_id,accessToken:session.access_token};
}
// One attempt per loaded panel document/candidate, even after closing/reopening the view.
// Reload is not a durable server fence; root must close/revoke the window independently.
let candidateMp3Attempted=false;
export function createCandidateWorkflow({pin=HELD_PIN,client,origin,actor,isCurrent,validateSession,verifyMp3,publicKey,wall=()=>Date.now(),monotonic=()=>performance.now()}){
 // No RPC, fixture read, network or grant before exact reviewed source, seal and actor proof pins.
 check(validPin(pin)&&origin===STAGE&&client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&UUID.test(actor)&&typeof validateSession==='function'&&isCurrent()===true);
 const fixed=Object.freeze({...pin});
 let active=false, attemptedMp3=false, workflowIdentity=null;
 const boundIdentity=async()=>{check(isCurrent()===true);const s=await client.auth.getSession();check(!s.error);const i=identity(s.data?.session,validateSession,wall);check(i.actor===actor&&await actorBinding(i.actor,fixed.innerSealSha256)===fixed.expectedActorBindingSha256);if(workflowIdentity)check(workflowIdentity.actor===i.actor&&workflowIdentity.session===i.session);else workflowIdentity={actor:i.actor,session:i.session};return i;};
 const same=(a,b)=>a.actor===b.actor&&a.session===b.session;
 const sourceFields=()=>({source:SOURCE,tree:TREE,rawProjectionSha256:RAW,versionCode:fixed.versionCode,innerSealSha256:fixed.innerSealSha256,actorBindingContract:'stage-private-mp3-clock-actor-binding-v1',actorBindingSha256:fixed.expectedActorBindingSha256,environment:'staging',projectRef:'supaxsiylqysvzutwjrw',releaseAdmitted:false});
 const readClock=async()=>{
  check(!active);active=true;try{const before=await boundIdentity(),started=monotonic();
   const r=await client.rpc('load_weekly_opening_payload_v1').setHeader('Authorization','Bearer '+before.accessToken);
   const elapsed=monotonic()-started,after=await boundIdentity(),observed=wall();check(!r.error&&same(before,after)&&isCurrent()===true);
   const x=r.data;check(x?.clock_contract==='weekly-opening-clock-v1'&&x.clock_actor===actor);
   const begin=Date.parse(x.server_now),end=Date.parse(x.server_valid_until);
   check(Number.isFinite(begin)&&end-begin===30000&&Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=10000&&Number.isFinite(observed)&&begin<=observed&&observed<end&&wall()<end);
   return {schema:'stage-opening-clock-observation-held-v2',...sourceFields(),clockContract:x.clock_contract,functionMd5Expected:CLOCK_DDL_MD5,actorEchoVerified:true,actualStageClockReadbackVerified:true,readOnly:true,providerMutation:false,serverNow:new Date(begin).toISOString(),serverValidUntil:new Date(end).toISOString(),verifiedAt:new Date(observed).toISOString(),roundTripMs:Math.ceil(elapsed)};
  }finally{active=false;}
 };
 const runMp3=async(input={})=>{
  check(!active&&!attemptedMp3&&!candidateMp3Attempted&&typeof verifyMp3==='function'&&input&&Object.keys(input).every(k=>k==='onProgress'));const onProgress=input.onProgress??(()=>{});check(typeof onProgress==='function');active=true;attemptedMp3=true;candidateMp3Attempted=true;
  try{const before=await boundIdentity(),file=await makeVerifiedGeneratedSilence(),bytes=new Uint8Array(await file.arrayBuffer());check(bytes.length===FIXTURE_BYTES&&await digest(bytes)===FIXTURE_SHA&&isCurrent()===true);
   // Same actor AND same authenticated session, including the existing helper's finally cleanup.
   const validateSame=s=>{const i=identity(s,validateSession,wall);check(same(before,i));};
   const observation=await verifyMp3({client,publicKey,isCurrent,validateSession:validateSame,file,onProgress});
   const after=await boundIdentity();check(same(before,after)&&observation?.kind==='authenticated-stage-server-observation'&&observation.assetSha256===FIXTURE_SHA&&observation.verifiedRangeSha256===FIXTURE_SHA&&observation.bytes===FIXTURE_BYTES&&observation.rangeBytes===FIXTURE_BYTES&&observation.phoneTested===false&&Number.isSafeInteger(observation.revision)&&observation.revision>0&&Number.isFinite(Date.parse(observation.verifiedAt)));
   return {schema:'stage-private-mp3-candidate-panel-observation-v1',...sourceFields(),fixtureContract:GENERATED_SILENCE_CONTRACT,kind:observation.kind,verifiedAt:observation.verifiedAt,assetSha256:observation.assetSha256,bytes:observation.bytes,rangeBytes:observation.rangeBytes,verifiedRangeSha256:observation.verifiedRangeSha256,revision:observation.revision,sourceBound:true,serverWindowClosureVerified:false,independentHostedProofRequired:true,phoneTested:false,releaseAdmitted:false};
  }finally{active=false;}
 };
 return {readClock,runMp3};
}
// The actual source/inner/version and independently derived opaque actor binding are pinned.
// Existing verified Founder session validator and MP3 helper are injected by the Stage-only mount.
export function configuredWorkflow(options){if(!validPin(HELD_PIN))return null;return createCandidateWorkflow({...options,pin:HELD_PIN});}

// Stage173 read-only actor/clock echo. It cannot make or qualify a private
// MP3 request, reserve a version, or register a broker lease. The same
// existing Founder+Stage mount and authenticated server actor echo are required.
export async function readCandidateActorEcho({client,origin,actor,isCurrent,validateSession,wall=()=>Date.now(),monotonic=()=>performance.now()}){
 check(origin===STAGE&&client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&UUID.test(actor)&&typeof validateSession==='function'&&isCurrent()===true);
 const get=async()=>{check(isCurrent()===true);const s=await client.auth.getSession();check(!s.error);const i=identity(s.data?.session,validateSession,wall);check(i.actor===actor&&isCurrent()===true);return i;};
 const before=await get(),binding=await actorBinding(before.actor,HELD_PIN.innerSealSha256);check(binding===HELD_PIN.expectedActorBindingSha256&&isCurrent()===true);const started=monotonic();
 const r=await client.rpc('load_weekly_opening_payload_v1').setHeader('Authorization','Bearer '+before.accessToken);
 const elapsed=monotonic()-started,after=await get(),observed=wall();check(!r.error&&before.actor===after.actor&&before.session===after.session&&isCurrent()===true);
 const x=r.data,begin=Date.parse(x?.server_now),end=Date.parse(x?.server_valid_until);
 check(x?.clock_contract==='weekly-opening-clock-v1'&&x.clock_actor===actor&&Number.isFinite(begin)&&end-begin===30000&&Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=10000&&Number.isFinite(observed)&&begin<=observed&&observed<end);
 check(await actorBinding(after.actor,HELD_PIN.innerSealSha256)===binding&&isCurrent()===true&&wall()<end);
 return {schema:'stage173-private-source-actor-clock-echo.v1',source:SOURCE,tree:TREE,rawProjectionSha256:RAW,versionCode:173,innerSealSha256:HELD_PIN.innerSealSha256,actorBindingContract:'stage-private-mp3-clock-actor-binding-v1',actorBindingSha256:binding,clockContract:x.clock_contract,clockDdlMd5Expected:CLOCK_DDL_MD5,actorEchoVerified:true,sameSessionVerified:true,environment:'staging',projectRef:'supaxsiylqysvzutwjrw',serverNow:new Date(begin).toISOString(),serverValidUntil:new Date(end).toISOString(),verifiedAt:new Date(observed).toISOString(),roundTripMs:Math.ceil(elapsed),readOnly:true,providerMutation:false,mp3TestRun:false,registrationCreated:false,releaseAdmitted:false};
}
function mountStage173ActorEcho({root,...options}){
 const d=root.ownerDocument,section=d.createElement('section'),head=d.createElement('h3'),note=d.createElement('p'),button=d.createElement('button'),result=d.createElement('pre');
 section.dataset.stage173PrivateProof='';head.textContent='Stage173 private read-only actor / clock check';note.textContent='MP3 test and clock registration are unavailable until the independently verified current private scope is ready.';button.type='button';button.textContent='Read current Stage173 actor and clock';result.setAttribute('aria-label','Stage173 opaque actor and clock observation');section.append(head,note,button,result);root.append(section);
 let active=false,seq=0;button.onclick=async()=>{if(active||options.isCurrent()!==true)return;active=true;button.disabled=true;result.textContent='';const turn=++seq;try{const r=await readCandidateActorEcho(options);if(options.isCurrent()===true&&turn===seq){result.textContent=JSON.stringify(r,null,2);setTimeout(()=>{if(turn===seq)result.textContent='Clock observation expired. Read again if required.';},Math.max(0,Date.parse(r.serverValidUntil)-Date.now()));}}catch{if(options.isCurrent()===true&&turn===seq)result.textContent='Read-only actor/clock check unavailable.';}finally{active=false;button.disabled=options.isCurrent()!==true;}};
 return section;
}

export function mountStage173PrivateProof({root,...options}){
 if(!root?.isConnected||options.origin!==STAGE||options.isCurrent()!==true||root.querySelector('[data-stage173-private-proof]'))return;
 const flow=configuredWorkflow(options);if(!flow)return mountStage173ActorEcho({root,...options});
 const d=root.ownerDocument,section=d.createElement('section'),node=(tag,txt)=>{const e=d.createElement(tag);if(txt)e.textContent=txt;return e;};
 section.dataset.stage173PrivateProof='';const heading=node('h3','Stage173 private source-bound verification');
 const note=node('p','One new app-generated silence diagnostic only. No file selection, local device access or user media. First read the current Founder clock here; the separately approved private server window must be verified before running. No global MP3 or voice change, release, signing or phone acceptance.');
 const confirm=node('input');confirm.type='checkbox';const label=node('label',' Confirm the separately verified current private window');label.prepend(confirm);
 const mp3=node('button','Run one app-generated private Stage173 silence test'),clock=node('button','Read current Stage173 clock (diagnostic only)');mp3.type=clock.type='button';
 const status=node('p');status.setAttribute('role','status');const mp3Proof=node('pre'),clockProof=node('pre');mp3Proof.setAttribute('aria-label','Stage173 private MP3 panel observation');clockProof.setAttribute('aria-label','Stage173 fresh clock observation');
 section.append(heading,note,label,mp3,status,mp3Proof,clock,clockProof);root.append(section);
 let active=false,attempted=false,seq=0,clockVerified=false;
 const sync=()=>{mp3.disabled=active||attempted||!clockVerified||confirm.checked!==true||options.isCurrent()!==true;clock.disabled=active||options.isCurrent()!==true;};
 confirm.onchange=sync;
 mp3.onclick=async()=>{if(mp3.disabled)return;active=true;attempted=true;sync();mp3Proof.textContent='';try{const r=await flow.runMp3({onProgress:t=>{if(options.isCurrent())status.textContent=t;}});if(options.isCurrent()){mp3Proof.textContent=JSON.stringify(r,null,2);status.textContent='Private bytes matched. Independent hosted window closure remains required.';}}catch{if(options.isCurrent())status.textContent='Private verification unavailable or cleanup unconfirmed. Do not retry before independent review.';}finally{active=false;sync();}};
 clock.onclick=async()=>{if(clock.disabled)return;const turn=++seq;active=true;clockVerified=false;sync();clockProof.textContent='';try{const r=await flow.readClock();if(!options.isCurrent()||turn!==seq)return;clockVerified=true;clockProof.textContent=JSON.stringify(r,null,2);const wait=Math.max(0,Date.parse(r.serverValidUntil)-Date.now());setTimeout(()=>{if(turn===seq)clockProof.textContent='Clock observation expired. Read again if required.';},wait);}catch{if(options.isCurrent()&&turn===seq)clockProof.textContent='Clock read unavailable.';}finally{active=false;sync();}};
 sync();return section;
}
