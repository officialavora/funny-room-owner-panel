// HELD review-only Stage Founder bridge. No mount or backend permit-read route is deployed.
// A future trusted, independently verified permit projection must supply all fields below.
// Never infer or synthesize a permit from the pasted/signed authorization itself.
export const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
export const DOMAIN='FunnyRoom.StageNativeClock.JobAuthorization.v1\0';
export const SOURCE='a72be01396c22271c8d09a9f4ca81985cb89099e',TREE='bd863e33d84dfbe00ec44ff29f6111bda9dcf1c0';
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
const scopeValid=s=>exact(s,S)&&s.source===SOURCE&&s.tree===TREE&&s.lane==='staging'&&Number.isSafeInteger(s.versionCode)&&s.versionCode>165&&s.versionCode<=999999&&s.runtime==='private-stage-android-native-v24-combined-dec27-'+s.versionCode+'-a72be013'&&S.filter(k=>k.endsWith('Sha256')||k==='nonce').every(k=>hex(s[k]))&&uuid(s.workflowId)&&uuid(s.jobId);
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
const attempts=new Set(); // Document-level repeat fence; server uniqueness is durable.
function createFounderClockRegistration({client,origin,actor,isCurrent,validateSession,approvedPermit,authorizationEnvelope,receiptKeySpkiB64,verifyBeforeRegister,wall=Date.now}){
 need(typeof verifyBeforeRegister==='function'&&origin===STAGE&&client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&uuid(actor)&&typeof validateSession==='function'&&typeof isCurrent==='function'&&isCurrent()===true);
 // Snapshot all public input data, not authentication state or a token.
 const input={approvedPermit:clone(approvedPermit),authorizationEnvelope:clone(authorizationEnvelope),receiptKeySpkiB64};
 let active=false;
 const prep=()=>prepareRegistration({...input,now:wall()});
 const readIdentity=async()=>{need(isCurrent()===true);const x=await client.auth.getSession();need(!x.error&&isCurrent()===true);return identity(x.data?.session,validateSession,actor,wall);};
 async function register(){
  need(!active);active=true;
  try{
   const prepared=await prep(),before=await readIdentity(),binding=await digest(TE.encode('funnyroom/stage-private-mp3-clock-actor-binding-v1\n'+before.actor+'\n'+prepared.p_scope.innerSealSha256));
   await verifyBeforeRegister();
   need(isCurrent()===true&&binding===prepared.p_scope.actorBindingSha256&&wall()+30000<prepared.permitExpiry&&!attempts.has(prepared.p_scope.nonce));
   attempts.add(prepared.p_scope.nonce); // Consume click before any registration request; no retry on uncertainty.
   const {p_scope,p_authorization_envelope_sha256,p_receipt_key_spki_sha256}=prepared;
   const response=await client.rpc('owner_register_stage_native_clock_lease_v1',{p_scope,p_authorization_envelope_sha256,p_receipt_key_spki_sha256}).setHeader('Authorization','Bearer '+before.accessToken);
   const after=await readIdentity();need(!response.error&&before.actor===after.actor&&before.session===after.session&&isCurrent()===true);
   const r=response.data;need(exact(r,['schema',...S,'authorizationEnvelopeSha256','registeredAt','expiresExclusive','founderActorAndSessionVerified','actorBindingVerified','noUserTokenExported','oneUse','releaseAdmitted'])&&r.schema===REG&&sameScope(r,p_scope)&&r.authorizationEnvelopeSha256===p_authorization_envelope_sha256&&r.founderActorAndSessionVerified===true&&r.actorBindingVerified===true&&r.noUserTokenExported===true&&r.oneUse===true&&r.releaseAdmitted===false);
   const registeredAt=utc(r.registeredAt),expiresAt=utc(r.expiresExclusive),now=wall();
   need(prepared.issued<=registeredAt&&registeredAt<=now&&now+30000<expiresAt&&expiresAt<=prepared.permitExpiry&&expiresAt<=prepared.expires&&expiresAt<=registeredAt+120000);
   return clone(r); // Only canonical registration receipt; no actor ID, session ID, bearer or private key.
  }finally{active=false;}
 }
 return {prepare:prep,register};
}
async function mountFounderClockRegistration({root,...options}){
 // No app.js import or public route. Future Stage-only caller must provide verified permit adapter.
 if(!root?.isConnected||options.origin!==STAGE||options.isCurrent?.()!==true||!options.approvedPermit||root.querySelector('[data-stage-native-clock-registration]'))return;
 let flow;try{flow=createFounderClockRegistration(options);await flow.prepare();}catch{return;}
 if(!root.isConnected||options.isCurrent()!==true||root.querySelector('[data-stage-native-clock-registration]'))return;
 const d=root.ownerDocument,section=d.createElement('section');section.dataset.stageNativeClockRegistration='';
 const title=d.createElement('h3');title.textContent='Register one approved Stage native clock lease';
 const note=d.createElement('p');note.textContent='Private Founder only. Exact approved job, candidate, receipt key and expiry. One registration, no native release authorization.';
 const button=d.createElement('button');button.type='button';button.textContent='Register exact approved Stage clock';
 const status=d.createElement('p');status.setAttribute('role','status');const proof=d.createElement('pre');proof.setAttribute('aria-label','Stage native clock registration receipt');
 section.append(title,note,button,status,proof);root.append(section);
 let attempted=false;
 button.onclick=async()=>{if(attempted||button.disabled||options.isCurrent()!==true)return;attempted=true;button.disabled=true;try{const r=await flow.register();if(options.isCurrent()===true){proof.textContent=canonical(r);status.textContent='Registered once. CI must still verify and consume before expiry.';}}catch{if(options.isCurrent()===true)status.textContent='Registration unavailable or uncertain. Do not retry without independent review.';}};
 return section;
}

// Trust anchors must be independently reviewed and deployed in the private
// panel BEFORE any future native job. Never accept these pins from pasted data.
export const ROOT_RECEIPT_KEY_SHA256='f58fee9509e5756938806e820b397066a232169fdf212d10d2edf4ff918e1be0';
export const VERIFIED_BACKEND_DEPLOYMENT_SHA256='6cba95e720ba6db6d0458e307812c669bb9c50b7f5871732a5cd4613efdd62c3';
export const BACKEND_KIT='a86ae508b495a4c0cb4c14a18cd0d752f77bf5f0';
export const BACKEND_SQL='c92cc981b0bbaf8da1804f5bd3ec46e197f2136e';
export const BACKEND_VERIFIER='10a6eb0b904cc2db86b2d768cc474e22a7954ced';
export const PERMIT_OBSERVATION_DOMAIN='FunnyRoom.StageNativeClock.RootPermitObservation.v1\0';
const OBS='funnyroom.stage-native-clock-root-permit-observation.held-v1',OBS_ENV='funnyroom.stage-native-clock-root-permit-envelope.held-v1';
const PROJECT='supaxsiylqysvzutwjrw';
const OBS_KEYS=['schema','stageProject','backendKit','backendSqlBlob','backendVerifierBlob','backendDeploymentReadbackSha256','scope','authorizationEnvelopeSha256','receiptKeySpkiSha256','permitUntilExclusive','verifiedAt','enabled','independentConnectorReadback','noCredentialsExported'];
export function trustAnchorsReady(){return hex(ROOT_RECEIPT_KEY_SHA256)&&hex(VERIFIED_BACKEND_DEPLOYMENT_SHA256);}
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
// This is a data-only bridge, not a new public page or paste/file picker.
// The existing private Founder controller may pass pasted canonical text only
// after legitimate trust-anchor deployment. Invalid/absent data renders nothing.
export async function mountVerifiedRootPermitPaste({root,pastedJson,client,origin,actor,isCurrent,validateSession,wall=Date.now}){
 if(!trustAnchorsReady()||origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||typeof validateSession!=='function'||typeof isCurrent!=='function'||isCurrent()!==true||!root?.isConnected)return;
 let lastWall=-Infinity;const guardedWall=()=>{const t=wall();need(Number.isFinite(t)&&t>=lastWall);lastWall=t;return t;};
 let data;try{
  data=await verifyRootPermitPaste(pastedJson,guardedWall);
  const r=await client.auth.getSession();need(!r.error&&isCurrent()===true);
  const i=identity(r.data?.session,validateSession,actor,guardedWall);
  need(await digest(TE.encode('funnyroom/stage-private-mp3-clock-actor-binding-v1\n'+i.actor+'\n'+data.approvedPermit.scope.innerSealSha256))===data.approvedPermit.scope.actorBindingSha256);
  // Verify again after the local session read; never renew the root observation.
  data=await verifyRootPermitPaste(pastedJson,guardedWall);
 }catch{return;}
 if(!root.isConnected||isCurrent()!==true)return;
 return mountFounderClockRegistration({root,client,origin,actor,isCurrent,validateSession,wall:guardedWall,...data,verifyBeforeRegister:()=>verifyRootPermitPaste(pastedJson,guardedWall)});
}

// Future exact private Founder controller only. No clipboard API, no file
// picker, no credential input; root fills one canonical signed data payload.
// Only independently pinned receipt and backend readback permit this private data input; registration remains absent until exact signed data is verified.
export async function mountFounderClockPasteInput({root,client,origin,actor,isCurrent,validateSession,wall=Date.now}){
 if(!trustAnchorsReady()||origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||typeof validateSession!=='function'||typeof isCurrent!=='function'||isCurrent()!==true||!root?.isConnected||root.querySelector('[data-stage-native-clock-paste]'))return;
 try{const r=await client.auth.getSession();need(!r.error&&isCurrent()===true);identity(r.data?.session,validateSession,actor,wall);}catch{return;}
 if(!root.isConnected||isCurrent()!==true||root.querySelector('[data-stage-native-clock-paste]'))return;
 const d=root.ownerDocument,section=d.createElement('section');section.dataset.stageNativeClockPaste='';
 const title=d.createElement('h3');title.textContent='Private Stage native clock registration';
 const note=d.createElement('p');note.textContent='Root-verified signed permit data only. Do not enter any password, account token, credential or private key.';
 const input=d.createElement('textarea');input.setAttribute('aria-label','Signed root permit data');input.maxLength=12288;input.rows=3;input.spellcheck=false;input.autocomplete='off';
 const button=d.createElement('button');button.type='button';button.textContent='Verify exact signed permit data';
 const status=d.createElement('p');status.setAttribute('role','status');const result=d.createElement('div');
 section.append(title,note,input,button,status,result);root.append(section);
 let attempted=false;
 button.onclick=async()=>{if(attempted||button.disabled||isCurrent()!==true)return;attempted=true;button.disabled=true;input.disabled=true;
  const data=input.value;input.value=''; // Never persist or echo the input.
  try{const mounted=await mountVerifiedRootPermitPaste({root:result,pastedJson:data,client,origin,actor,isCurrent,validateSession,wall});if(isCurrent()===true)status.textContent=mounted?'Exact permit verified. One registration click remains.':'Permit unavailable or invalid. Independent review required.';}catch{if(isCurrent()===true)status.textContent='Permit unavailable or invalid. Independent review required.';}
 };
 return section;
}
