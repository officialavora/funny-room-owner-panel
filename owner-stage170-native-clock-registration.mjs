// HELD review-only Stage Founder bridge. No mount or backend permit-read route is deployed.
// A future trusted, independently verified permit projection must supply all fields below.
// Never infer or synthesize a permit from the pasted/signed authorization itself.
export const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
export const DOMAIN='FunnyRoom.StageNativeClock.JobAuthorization.v1\0';
export const SOURCE='7f8f8bfe49482eec5ef255d658cccfecc16906a6',TREE='67f10140ce860d4bc5bd98db55e6da7f92bd4d1f';
export const PERMIT_SCHEMA='funnyroom.stage-native-clock-permit-view.held-v1'; // Future read-only contract, not an existing RPC.
const AUTH='funnyroom.stage-native-job-authorization.v1',ENV='funnyroom.stage-native-job-authorization-envelope.v1',REG='funnyroom.stage-native-clock-broker-registration.v1';
const S=['source','tree','lane','versionCode','runtime','innerSealSha256','memberManifestSha256','rawProjectionSha256','mp3ProofSha256','actorBindingSha256','immutableNativePlanSha256','finalOuterSealSha256','nonce','workflowId','jobId'];
const NEVER=['releaseAdmitted','nativeBuilt','signed','published'],TE=new TextEncoder();
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)&&x!=='0'.repeat(64),uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const need=x=>{if(!x)throw Error('CLOCK_REGISTRATION_DENIED')};
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===k.slice().sort().join('|');
export const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=(v,n)=>{need(typeof v==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(v));const b=Uint8Array.from(atob(v),x=>x.charCodeAt(0));need(b.length===n&&btoa(String.fromCharCode(...b))===v);return b};
const utc=v=>{need(typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(v));const t=Date.parse(v);need(Number.isFinite(t)&&new Date(t).toISOString().slice(0,19)===v.slice(0,19));return t};
const scopeValid=s=>exact(s,S)&&s.source===SOURCE&&s.tree===TREE&&s.lane==='staging'&&s.versionCode===170&&s.runtime==='private-stage-android-native-v24-combined-dec27-170-7f8f8bfe'&&hex(INNER_SEAL_SHA256)&&s.innerSealSha256===INNER_SEAL_SHA256&&s.rawProjectionSha256===RAW_PROJECTION_SHA256&&s.memberManifestSha256===MEMBER_MANIFEST_SHA256&&s.actorBindingSha256===EXPECTED_ACTOR_BINDING_SHA256&&S.filter(k=>k.endsWith('Sha256')||k==='nonce').every(k=>hex(s[k]))&&uuid(s.workflowId)&&uuid(s.jobId);
const clone=v=>JSON.parse(canonical(v));
const sameScope=(a,b)=>S.every(k=>a[k]===b[k]);
async function prepareRegistration({approvedPermit,authorizationEnvelope,receiptKeySpkiB64,now=Date.now()}){
 // The permit is a separately verified projection from a future trusted adapter.
 // This module is not itself a permit authority, and no such route is shipped.
 need(exact(approvedPermit,['schema','scope','authorizationEnvelopeSha256','receiptKeySpkiSha256','permitUntilExclusive','enabled','independentlyVerified'])&&approvedPermit.schema===PERMIT_SCHEMA&&approvedPermit.enabled===true&&approvedPermit.independentlyVerified===true&&scopeValid(approvedPermit.scope)&&hex(approvedPermit.authorizationEnvelopeSha256)&&hex(approvedPermit.receiptKeySpkiSha256)&&Number.isFinite(now));
 const p=clone(approvedPermit),e=clone(authorizationEnvelope);
 need(exact(e,['schema','authorization','signatureB64'])&&e.schema===ENV);
 const a=e.authorization;need(exact(a,['schema',...S,'rootAuthorizedAt','authorizationExpiresExclusive','noAdditionalAuthorization',...NEVER])&&a.schema===AUTH&&a.noAdditionalAuthorization===true&&NEVER.every(k=>a[k]===false)&&sameScope(a,p.scope));
 const issued=utc(a.rootAuthorizedAt),expires=utc(a.authorizationExpiresExclusive),permitExpiry=utc(p.permitUntilExclusive);
 need(issued<=now&&now+30000<permitExpiry&&permitExpiry<=expires&&expires-issued<=120000);
 const spki=b64(receiptKeySpkiB64,44),sig=b64(e.signatureB64,64);
 need(Array.from(spki.slice(0,12)).map(x=>x.toString(16).padStart(2,'0')).join('')==='302a300506032b6570032100'&&spki.slice(12).some(x=>x!==0));
 const keySha=await digest(spki),authSha=await digest(TE.encode(canonical(e)));need(keySha===p.receiptKeySpkiSha256&&authSha===p.authorizationEnvelopeSha256);
 const key=await crypto.subtle.importKey('spki',spki,{name:'Ed25519'},false,['verify']);
 need(await crypto.subtle.verify('Ed25519',key,sig,TE.encode(DOMAIN+canonical(a))));
 return Object.freeze({p_scope:Object.freeze({...p.scope}),p_authorization_envelope_sha256:authSha,p_receipt_key_spki_sha256:keySha,issued,expires,permitExpiry});
}
function identity(session,validateSession,actor,wall){
 validateSession(session);const token=session?.access_token,parts=token?.split('.');need(parts?.length===3&&token.length<=8192);
 const c=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
 need(c.iss===STAGE+'/auth/v1'&&c.sub===session?.user?.id&&c.sub===actor&&uuid(c.sub)&&uuid(c.session_id)&&c.role==='authenticated'&&c.is_anonymous===false&&Number.isSafeInteger(c.exp)&&c.exp>Math.floor(wall()/1000)+30);
 return {actor:c.sub,session:c.session_id,accessToken:token};
}
// Trust anchors must be independently reviewed and deployed in the private
// panel BEFORE any future native job. Never accept these pins from pasted data.
export const ROOT_RECEIPT_KEY_SHA256='d28b009fc066c91c8b2f446456db634a67fbbc39766e773b0e410928a166bbc0'; // Actual new receipt-only public key digest required.
export const INNER_SEAL_SHA256='122895190a0a73eecf36763e9a27c0b78d8f8b5c11520e263b559a77f40c2aed'; // Actual #2823 source-only preflight, not release admission.
export const SOURCE_PROJECTION_SHA256='602398091bf8c4d10233de90dec055de22b385d7b5e45b9fcb330a5e6af4af01'; // Actual #2803 projection, not candidate admission.
export const RAW_PROJECTION_SHA256='602398091bf8c4d10233de90dec055de22b385d7b5e45b9fcb330a5e6af4af01',MEMBER_MANIFEST_SHA256='ed12e8deaae856daeae264e58d104ad403df28c1a4094504e0e9f5c1e6cb836f',EXPECTED_ACTOR_BINDING_SHA256='133e7eee746fd9b87a03d3ed433c71ecc9f6a9720612d131945c63c6b4590c2b';
export const VERIFIED_BACKEND_DEPLOYMENT_SHA256='66239c044df57c5eec820d7c1fc22a3b465e4f152dcf0409fdf40ef7ab3f3f2e'; // Actual independent Stage170 deployment readback; not a permit.
export const BACKEND_KIT='0ebfa23ee7577296f2ecec17f8f8cb86326ef923'; // Actual deployed closed Stage170 kit; not a permit.
export const BACKEND_SQL='fd27e604cae7a760b61687ed9fb04ddbdfbc4180';
export const BACKEND_VERIFIER='2c775757511747c853419afbc33010474d50839a';
export const PERMIT_OBSERVATION_DOMAIN='FunnyRoom.StageNativeClock.RootPermitObservation.v1\0';
const OBS='funnyroom.stage-native-clock-root-permit-observation.held-v1',OBS_ENV='funnyroom.stage-native-clock-root-permit-envelope.held-v1';
const PROJECT='supaxsiylqysvzutwjrw';
const OBS_KEYS=['schema','stageProject','backendKit','backendSqlBlob','backendVerifierBlob','backendDeploymentReadbackSha256','scope','authorizationEnvelopeSha256','receiptKeySpkiSha256','permitUntilExclusive','verifiedAt','enabled','independentConnectorReadback','noCredentialsExported'];
export function trustAnchorsReady(){return hex(ROOT_RECEIPT_KEY_SHA256)&&hex(VERIFIED_BACKEND_DEPLOYMENT_SHA256)&&hex(INNER_SEAL_SHA256)&&hex(RAW_PROJECTION_SHA256)&&hex(MEMBER_MANIFEST_SHA256)&&hex(EXPECTED_ACTOR_BINDING_SHA256)&&[BACKEND_KIT,BACKEND_SQL,BACKEND_VERIFIER].every(v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v)&&v!=='0'.repeat(40))&&!['f58fee9509e5756938806e820b397066a232169fdf212d10d2edf4ff918e1be0','69a5e349d091778dc75cb044a89ef264675d34ea4f18512fb1c50dc9b8384dcd','113865693f95ce440b82b0a3ff1efdaf246834c82e1de36ed152e2a42dfa52bf','2fd04f9ac7be20561ed635df5eeaf87a87ed41df0ef90e3a0720b9e240650308'].includes(ROOT_RECEIPT_KEY_SHA256)&&!['6cba95e720ba6db6d0458e307812c669bb9c50b7f5871732a5cd4613efdd62c3','9298a9039ec82af73064e314c70f772818ce5dfd5db6b21b82bda6562074ee9f','577ecc8c672d20dc228c5e2fb9ce211345569f37619356d46fb8ce5d75820fb6','116c8b5cf000eacc148a4f22199599ef32306b51155ab630c34fd0ff9d04629b'].includes(VERIFIED_BACKEND_DEPLOYMENT_SHA256)&&!['7146b36e70828ecabd30a6b81c9e4d1713051f0405cb4d038254969013d68bd9','100a23a31c1e1a4baa0ee33ce9b403bb4e015276f01c6bd312f0e8f543718557','911caeb7e3b7f447b3032d6902878b58da4506a23f795f701793bc209914f351','e5b3fc59080e4441f4f5b9fae3607482c475c562fbbd46ff1419fe3681083ab3','97fabdecc9fb65e5a4f85b051934c33399260f8412165565cc65ba19df2745c3','343457c3d07726c19c04c48a64b72fb32b8ce74f2e01dd197c0e39f427d8af8d'].includes(INNER_SEAL_SHA256);}
export function parseCanonicalRootPaste(text){
 need(typeof text==='string'&&text.length<=12288);
 const value=text.trim();need(TE.encode(value).length<=12288);
 const parsed=JSON.parse(value);need(canonical(parsed)===value); // rejects duplicate keys and noncanonical body.
 need(exact(parsed,['permitObservationEnvelope','authorizationEnvelope','receiptKeySpkiB64']));return parsed;
}
export async function verifyRootPermitPaste(text,wall=Date.now){
 need(trustAnchorsReady());
 const p=parseCanonicalRootPaste(text),envelope=p.permitObservationEnvelope;
 need(exact(envelope,['schema','observation','signatureB64'])&&envelope.schema===OBS_ENV);
 const o=envelope.observation;
 need(exact(o,OBS_KEYS)&&o.schema===OBS&&o.stageProject===PROJECT&&o.backendKit===BACKEND_KIT&&o.backendSqlBlob===BACKEND_SQL&&o.backendVerifierBlob===BACKEND_VERIFIER&&o.backendDeploymentReadbackSha256===VERIFIED_BACKEND_DEPLOYMENT_SHA256&&o.enabled===true&&o.independentConnectorReadback===true&&o.noCredentialsExported===true&&scopeValid(o.scope)&&hex(o.authorizationEnvelopeSha256)&&o.receiptKeySpkiSha256===ROOT_RECEIPT_KEY_SHA256);
 const now=wall(),verified=utc(o.verifiedAt),permitExpiry=utc(o.permitUntilExclusive);
 need(Number.isFinite(now)&&verified<=now&&now-verified<=30000&&now+30000<permitExpiry);
 const keyBytes=b64(p.receiptKeySpkiB64,44),sig=b64(envelope.signatureB64,64);
 need(Array.from(keyBytes.slice(0,12)).map(x=>x.toString(16).padStart(2,'0')).join('')==='302a300506032b6570032100'&&keyBytes.slice(12).some(x=>x!==0));
 need(await digest(keyBytes)===ROOT_RECEIPT_KEY_SHA256);
 const key=await crypto.subtle.importKey('spki',keyBytes,{name:'Ed25519'},false,['verify']);
 need(await crypto.subtle.verify('Ed25519',key,sig,TE.encode(PERMIT_OBSERVATION_DOMAIN+canonical(o))));
 const approvedPermit={schema:PERMIT_SCHEMA,scope:o.scope,authorizationEnvelopeSha256:o.authorizationEnvelopeSha256,receiptKeySpkiSha256:o.receiptKeySpkiSha256,permitUntilExclusive:o.permitUntilExclusive,enabled:true,independentlyVerified:true};
 const verifiedInput={approvedPermit,authorizationEnvelope:p.authorizationEnvelope,receiptKeySpkiB64:p.receiptKeySpkiB64};
 await prepareRegistration({...verifiedInput,now:wall()});
 const after=wall();need(Number.isFinite(after)&&verified<=after&&after-verified<=30000&&after+30000<permitExpiry);return Object.freeze(verifiedInput);
}

// One explicit Verify & Register click. The signed observation's 30-second
// freshness applies until the RPC is actually invoked. No cached session,
// retry, alternate route or wall-clock extension.
const attempts=new Set();
const CODES=new Set(['CONTEXT_CHANGED','PASTE_INVALID','OBSERVATION_EXPIRED','PROOF_DENIED','ALREADY_ATTEMPTED','SESSION_UNAVAILABLE','ACTOR_BINDING_DENIED','RPC_OUTCOME_UNCERTAIN','RPC_DENIED','RECEIPT_INVALID','POST_SESSION_UNCONFIRMED']);
const stop=code=>{throw Object.assign(new Error(code),{fixedClockCode:code});};
const emitSafe=(fn,code)=>{try{fn?.(code);}catch{}};
export async function runVerifiedRootPermitOnce({pastedJson,client,origin,actor,isCurrent,validateSession,wall=Date.now,onStage=()=>{}}){
 let rpcAttempted=false,lastWall=-Infinity;
 const guardedWall=()=>{const t=wall();if(!Number.isFinite(t)||t<lastWall)stop('OBSERVATION_EXPIRED');lastWall=t;return t;};
 const remaining=(deadline,code)=>{const n=deadline-guardedWall();if(n<=0)stop(code);return n;};
 const bounded=async(task,deadline,code)=>{
  let timer;try{const n=remaining(deadline,code);return await Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error(code),{fixedClockCode:code})),n);})]);}finally{clearTimeout(timer);}
 };
 const identityNow=async(deadline,code)=>{
  if(isCurrent()!==true)stop('CONTEXT_CHANGED');
  let r;try{r=await bounded(()=>client.auth.getSession(),deadline,code);}catch(e){stop(e?.fixedClockCode||code);}
  if(r?.error||isCurrent()!==true)stop(code);
  try{return identity(r.data?.session,validateSession,actor,guardedWall);}catch{stop(code);}
 };
 try{
  if(!trustAnchorsReady()||origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||typeof validateSession!=='function'||typeof isCurrent!=='function'||isCurrent()!==true)stop('CONTEXT_CHANGED');
  let raw,verifiedAt,permitExpiry,authorizationExpiry;
  try{raw=parseCanonicalRootPaste(pastedJson);verifiedAt=utc(raw.permitObservationEnvelope?.observation?.verifiedAt);permitExpiry=utc(raw.permitObservationEnvelope?.observation?.permitUntilExclusive);authorizationExpiry=utc(raw.authorizationEnvelope?.authorization?.authorizationExpiresExclusive);}catch{stop('PASTE_INVALID');}
  // This first check is deliberately BEFORE any asynchronous session lookup.
  // Untrusted timestamps may only shorten/deny, never authorize an RPC.
  const sendDeadline=Math.min(verifiedAt+30000,permitExpiry-30000,authorizationExpiry-30000);
  if(verifiedAt>guardedWall())stop('OBSERVATION_EXPIRED');remaining(sendDeadline,'OBSERVATION_EXPIRED');
  let data;try{data=await bounded(()=>verifyRootPermitPaste(pastedJson,guardedWall),sendDeadline,'OBSERVATION_EXPIRED');}catch(e){stop(e?.fixedClockCode||'PROOF_DENIED');}
  remaining(sendDeadline,'OBSERVATION_EXPIRED');
  const scope=clone(data.approvedPermit.scope),authorizationDigest=data.approvedPermit.authorizationEnvelopeSha256,keyDigest=data.approvedPermit.receiptKeySpkiSha256;
  if(attempts.has(scope.nonce))stop('ALREADY_ATTEMPTED');
  attempts.add(scope.nonce); // Verified click consumes document-latch even when pre-RPC auth fails.
  emitSafe(onStage,'PROOF_VERIFIED');
  const before=await identityNow(sendDeadline,'SESSION_UNAVAILABLE');
  let binding;try{binding=await bounded(()=>digest(TE.encode('funnyroom/stage-private-mp3-clock-actor-binding-v1\n'+before.actor+'\n'+scope.innerSealSha256)),sendDeadline,'OBSERVATION_EXPIRED');}catch(e){stop(e?.fixedClockCode||'ACTOR_BINDING_DENIED');}
  if(binding!==scope.actorBindingSha256)stop('ACTOR_BINDING_DENIED');
  emitSafe(onStage,'SESSION_VERIFIED');
  // The signed scope and digests above are immutable local snapshots. Recheck
  // actual time and the live Founder context immediately before constructing RPC.
  remaining(sendDeadline,'OBSERVATION_EXPIRED');if(isCurrent()!==true)stop('CONTEXT_CHANGED');
  let response;const responseDeadline=Math.min(permitExpiry,authorizationExpiry)-30000;
  try{
   // No second click; no queued work between final check and this invocation.
   // The backend independently enforces current exact permit, actor/session and nonce uniqueness.
   remaining(sendDeadline,'OBSERVATION_EXPIRED');if(isCurrent()!==true)stop('CONTEXT_CHANGED');
   response=await bounded(()=>{
    // The SDK request is lazy; check again in the exact microtask that calls it.
    remaining(sendDeadline,'OBSERVATION_EXPIRED');if(isCurrent()!==true)stop('CONTEXT_CHANGED');
    rpcAttempted=true;emitSafe(onStage,'RPC_ATTEMPTED');
    return client.rpc('owner_register_stage_native_clock_lease_v1',{p_scope:scope,p_authorization_envelope_sha256:authorizationDigest,p_receipt_key_spki_sha256:keyDigest}).setHeader('Authorization','Bearer '+before.accessToken);
   },responseDeadline,'RPC_OUTCOME_UNCERTAIN');
  }catch(e){stop(rpcAttempted?'RPC_OUTCOME_UNCERTAIN':(e?.fixedClockCode||'CONTEXT_CHANGED'));}
  if(response?.error)stop('RPC_DENIED');
  const r=response?.data;let regAt,regExp;
  try{need(exact(r,['schema',...S,'authorizationEnvelopeSha256','registeredAt','expiresExclusive','founderActorAndSessionVerified','actorBindingVerified','noUserTokenExported','oneUse','releaseAdmitted'])&&r.schema===REG&&sameScope(r,scope)&&r.authorizationEnvelopeSha256===authorizationDigest&&r.founderActorAndSessionVerified===true&&r.actorBindingVerified===true&&r.noUserTokenExported===true&&r.oneUse===true&&r.releaseAdmitted===false);
   regAt=utc(r.registeredAt);regExp=utc(r.expiresExclusive);need(utc(data.authorizationEnvelope.authorization.rootAuthorizedAt)<=regAt&&regAt<=guardedWall()&&guardedWall()+30000<regExp&&regExp<=permitExpiry&&regExp<=authorizationExpiry&&regExp<=regAt+120000);}catch{stop('RECEIPT_INVALID');}
  let after;try{after=await identityNow(Math.min(regExp-30000,responseDeadline),'POST_SESSION_UNCONFIRMED');}catch{stop('POST_SESSION_UNCONFIRMED');}
  if(before.actor!==after.actor||before.session!==after.session||isCurrent()!==true||guardedWall()+30000>=regExp)stop('POST_SESSION_UNCONFIRMED');
  emitSafe(onStage,'RECEIPT_CONFIRMED');return {ok:true,phase:'CONFIRMED',diagnostic:'RECEIPT_CONFIRMED',registration:clone(r)};
 }catch(e){const code=CODES.has(e?.fixedClockCode)?e.fixedClockCode:(rpcAttempted?'RPC_OUTCOME_UNCERTAIN':'PROOF_DENIED');emitSafe(onStage,code);return {ok:false,phase:rpcAttempted?'RPC_ATTEMPTED_UNCERTAIN':'PRE_RPC_STOPPED',diagnostic:code};}
}
// Existing private Stage Founder route only. No credential/file input, clipboard
// API, auto-registration, or public control. One click, one verified nonce.
export async function mountFounderClockPasteInput({root,client,origin,actor,isCurrent,validateSession,wall=Date.now}){
 if(!trustAnchorsReady()||origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||typeof validateSession!=='function'||typeof isCurrent!=='function'||isCurrent()!==true||!root?.isConnected||root.querySelector('[data-stage-native-clock-paste]'))return;
 // The existing private controller's verified Founder context is required.
 // A local auth/session lookup is intentionally deferred until the explicit click.
 const d=root.ownerDocument,section=d.createElement('section');section.dataset.stageNativeClockPaste='';
 const title=d.createElement('h3');title.textContent='Private Stage native clock registration';
 const note=d.createElement('p');note.textContent='Root-verified signed permit data only. Do not enter any password, account token, credential or private key.';
 const input=d.createElement('textarea');input.setAttribute('aria-label','Signed root permit data');input.maxLength=12288;input.rows=3;input.spellcheck=false;input.autocomplete='off';
 const button=d.createElement('button');button.type='button';button.textContent='Verify and register exact signed permit data';
 const status=d.createElement('p');status.setAttribute('role','status');const proof=d.createElement('pre');proof.setAttribute('aria-label','Stage native clock registration receipt');
 section.append(title,note,input,button,status,proof);root.append(section);
 let attempted=false;button.onclick=async()=>{if(attempted||button.disabled||isCurrent()!==true)return;attempted=true;button.disabled=true;input.disabled=true;
  const pastedJson=input.value;input.value='';
  const outcome=await runVerifiedRootPermitOnce({pastedJson,client,origin,actor,isCurrent,validateSession,wall,onStage:code=>{if(isCurrent()===true)status.textContent=code;}});
  if(isCurrent()!==true)return;
  if(outcome.ok){proof.textContent=canonical(outcome.registration);status.textContent='Registered once. CI must still verify and consume before expiry.';}
  else status.textContent=(outcome.phase==='PRE_RPC_STOPPED'?'Stopped before registration request: ':'Registration outcome unavailable or uncertain: ')+outcome.diagnostic+'. Do not retry without independent review.';
 };
 return section;
}
