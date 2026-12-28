// HELD prospective Stage173 source-only exact pins. Current b240 neutral proof only; all operational fields absent.
// A future trusted, independently verified permit projection must supply all fields below.
// Never infer or synthesize a permit from the pasted/signed authorization itself.
export const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
export const DOMAIN='FunnyRoom.StageNativeClock.JobAuthorization.v1\0';
export const SOURCE='b24025370a0561b74e53a3bd1d651ffc20629586',TREE='e7e32d54bcbaf86544aec4a4195df353ae532a13';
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
const scopeValid=s=>exact(s,S)&&s.source===SOURCE&&s.tree===TREE&&s.lane==='staging'&&s.versionCode===173&&s.runtime==='private-stage-android-native-v24-combined-dec27-173-b2402537'&&s.nonce===EXPECTED_NONCE&&hex(INNER_SEAL_SHA256)&&s.innerSealSha256===INNER_SEAL_SHA256&&s.rawProjectionSha256===RAW_PROJECTION_SHA256&&s.memberManifestSha256===MEMBER_MANIFEST_SHA256&&s.actorBindingSha256===EXPECTED_ACTOR_BINDING_SHA256&&S.filter(k=>k.endsWith('Sha256')||k==='nonce').every(k=>hex(s[k]))&&uuid(s.workflowId)&&uuid(s.jobId);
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
export const ROOT_RECEIPT_KEY_SHA256='5443a1fff2df51515272a855339edf4077568ef2bf422fa928e5f63fc45edb51'; // Actual new receipt-only public key digest, never Android signer.
export const INNER_SEAL_SHA256='e196eb780d1a16f7a6d14f426c373abdf2dc4330315809040b0cd74d3330538a'; // Actual #2924 prospective new support inner/member; not release admission.
export const SOURCE_PROJECTION_SHA256='e89c9ab5151eba96bc2767874fbf7f29a31988dffcba6f45637affc9cd086df2'; // Actual #2924 support-seal source-only projection, not candidate admission.
export const RAW_PROJECTION_SHA256='e89c9ab5151eba96bc2767874fbf7f29a31988dffcba6f45637affc9cd086df2',MEMBER_MANIFEST_SHA256='cccd0bf4aaff14ed2570c4f4d7b55ef2fdc1e3bf53a5f04cd1aef784e035766c',EXPECTED_ACTOR_BINDING_SHA256='e7c2c7fa0cb5c1433168fba882596418eeb0bd38770fcc438aa9ba8e9e3c1647',EXPECTED_NONCE='5f0eff9c02cbee142d03ca049daff8aaf899d8220e598610b6ba71564c1597ac';
export const VERIFIED_BACKEND_DEPLOYMENT_SHA256='9a25701241b5b1c92c715c7181cfda38cd9d0b9e8db6bcfdbda127fd887a5e45'; // Pending new support-seal backend composite; no current candidate permit.
export const BACKEND_KIT='6a6302d6051dd765c12df88156896ab64e044a27'; // Pending independently qualified support-seal Stage-only backend kit.
export const BACKEND_SQL='3330015c39dc1a5c047a1d24caea1373f6296bd3';
export const BACKEND_VERIFIER='ea5e48ef57a59ae8c18810faf27bd0d41cca4bc2';
export const PERMIT_OBSERVATION_DOMAIN='FunnyRoom.StageNativeClock.RootPermitObservation.v1\0';
const OBS='funnyroom.stage-native-clock-root-permit-observation.held-v1',OBS_ENV='funnyroom.stage-native-clock-root-permit-envelope.held-v1';
const PROJECT='supaxsiylqysvzutwjrw';
const OBS_KEYS=['schema','stageProject','backendKit','backendSqlBlob','backendVerifierBlob','backendDeploymentReadbackSha256','scope','authorizationEnvelopeSha256','receiptKeySpkiSha256','permitUntilExclusive','verifiedAt','enabled','independentConnectorReadback','noCredentialsExported'];
export function trustAnchorsReady(){return INNER_SEAL_SHA256!=='3736b80b4032f59b168272c1f4f0c1b5adb85e9a14279c664bb12c5a4cee24f3'&&EXPECTED_NONCE!=='d17065ff11c552d9a8d1fdaa46ecd6f23c38ae57259c931debc72207059791c5'&&ROOT_RECEIPT_KEY_SHA256!=='ae46301ad8d9175fa3b42e16b6d8a8b1edd2991b7a01fc6e5793cf8f76aa38c4'&&VERIFIED_BACKEND_DEPLOYMENT_SHA256!=='0f5131cb2f5ac851dcd5ac5cba6f2e7a8a0740f36df68f0bfa0c9ebca65049ec'&&INNER_SEAL_SHA256!=='db45b0d8471cb9d42002806ada2ff4781069ac30db2534054738ddb8eac8ce45'&&EXPECTED_NONCE!=='5cf365cef93501e844be46c7d2cfbe51f57a9e4b016e5fff0da5c0e8f9294011'&&ROOT_RECEIPT_KEY_SHA256!=='8eea3558d94b83afb00105f25eb9240d2e4a80f8a2c831599c0693ac778186a8'&&VERIFIED_BACKEND_DEPLOYMENT_SHA256!=='e47d03ba738ee38c9fd17519e2ef835d2bad4b5babb9817f2bb7c8b6a376fbe5'&&INNER_SEAL_SHA256!=='969b59feb396922764938bd96f121d94b2148bf71e70b57c842fbb070c28669c'&&ROOT_RECEIPT_KEY_SHA256!=='aa5f6347caa07aff17b7df9676d5b47f765cb3d303e9406dbbcc9e86edb77bf8'&&EXPECTED_NONCE!=='b4b943aef4994d6ef1cf9e495914f097b74d7faf7c78c16b48143b336d817abc'&&INNER_SEAL_SHA256!=='f27a7890e418d9c3c8921d5bb06e4a10f10130f543a47abc94d790742ab7fd24'&&VERIFIED_BACKEND_DEPLOYMENT_SHA256!=='0a1e4b0eb58567f021d75250f2fb960ea1425dcd6ab2e7268cab7964861cc9ec'&&ROOT_RECEIPT_KEY_SHA256!=='6cab8d166c46cbe318f5070d017fa5e9629d6c816c1b06454fc9a974f84390b5'&&EXPECTED_NONCE!=='c83dda2610191989aa0124bc9666a8cbb2f17ea4a45a05433c46e07258f623a8'&&ROOT_RECEIPT_KEY_SHA256!=='d28b009fc066c91c8b2f446456db634a67fbbc39766e773b0e410928a166bbc0'&&EXPECTED_NONCE!=='59efc40d87dfee4e227024430512b1c8d3c020a70e5bb03e833c5d70fc344896'&&hex(EXPECTED_NONCE)&&hex(ROOT_RECEIPT_KEY_SHA256)&&hex(VERIFIED_BACKEND_DEPLOYMENT_SHA256)&&hex(INNER_SEAL_SHA256)&&hex(RAW_PROJECTION_SHA256)&&hex(MEMBER_MANIFEST_SHA256)&&hex(EXPECTED_ACTOR_BINDING_SHA256)&&[BACKEND_KIT,BACKEND_SQL,BACKEND_VERIFIER].every(v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v)&&v!=='0'.repeat(40))&&!['f58fee9509e5756938806e820b397066a232169fdf212d10d2edf4ff918e1be0','69a5e349d091778dc75cb044a89ef264675d34ea4f18512fb1c50dc9b8384dcd','113865693f95ce440b82b0a3ff1efdaf246834c82e1de36ed152e2a42dfa52bf','2fd04f9ac7be20561ed635df5eeaf87a87ed41df0ef90e3a0720b9e240650308'].includes(ROOT_RECEIPT_KEY_SHA256)&&!['6cba95e720ba6db6d0458e307812c669bb9c50b7f5871732a5cd4613efdd62c3','9298a9039ec82af73064e314c70f772818ce5dfd5db6b21b82bda6562074ee9f','577ecc8c672d20dc228c5e2fb9ce211345569f37619356d46fb8ce5d75820fb6','116c8b5cf000eacc148a4f22199599ef32306b51155ab630c34fd0ff9d04629b'].includes(VERIFIED_BACKEND_DEPLOYMENT_SHA256)&&!['7146b36e70828ecabd30a6b81c9e4d1713051f0405cb4d038254969013d68bd9','100a23a31c1e1a4baa0ee33ce9b403bb4e015276f01c6bd312f0e8f543718557','911caeb7e3b7f447b3032d6902878b58da4506a23f795f701793bc209914f351','e5b3fc59080e4441f4f5b9fae3607482c475c562fbbd46ff1419fe3681083ab3','97fabdecc9fb65e5a4f85b051934c33399260f8412165565cc65ba19df2745c3','343457c3d07726c19c04c48a64b72fb32b8ce74f2e01dd197c0e39f427d8af8d'].includes(INNER_SEAL_SHA256);}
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
// Exact authorized private Stage173 mount. Actual registration still requires valid signed root auth, current permit and one-use backend.
export const MOUNT_APPROVED=true;
export function stage173StaticPins(){return Object.freeze({expectedStaticScope:Object.freeze({source:SOURCE,tree:TREE,lane:'staging',versionCode:173,runtime:'private-stage-android-native-v24-combined-dec27-173-b2402537',innerSealSha256:INNER_SEAL_SHA256,memberManifestSha256:MEMBER_MANIFEST_SHA256,rawProjectionSha256:RAW_PROJECTION_SHA256,actorBindingSha256:EXPECTED_ACTOR_BINDING_SHA256,nonce:EXPECTED_NONCE}),receiptKeySpkiSha256:ROOT_RECEIPT_KEY_SHA256,stageProject:PROJECT,backendKit:BACKEND_KIT,backendSqlBlob:BACKEND_SQL,backendVerifierBlob:BACKEND_VERIFIER,backendDeploymentReadbackSha256:VERIFIED_BACKEND_DEPLOYMENT_SHA256});}
