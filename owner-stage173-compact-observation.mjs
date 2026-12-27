// HELD ONLY. Not mounted or deployed. No network, SDK, provider, session or credential access.
// The caller supplies compile-time pinned trusted anchors for a NEW candidate, never pasted data.
// Final output MUST go unchanged to the existing one-use verifier/registration function.
// All independently observed fields are reconstructed solely to verify the root signature.
const AUTH_DOMAIN='FunnyRoom.StageNativeClock.JobAuthorization.v1\0';
const OBS_SCHEMA='funnyroom.stage-native-clock-root-permit-observation.held-v1';
const OBS_ENV='funnyroom.stage-native-clock-root-permit-envelope.held-v1';
const AUTH_SCHEMA='funnyroom.stage-native-job-authorization.v1';
const AUTH_ENV='funnyroom.stage-native-job-authorization-envelope.v1';
const S=['source','tree','lane','versionCode','runtime','innerSealSha256','memberManifestSha256','rawProjectionSha256','mp3ProofSha256','actorBindingSha256','immutableNativePlanSha256','finalOuterSealSha256','nonce','workflowId','jobId'];
export const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const need=x=>{if(!x)throw Error('HELD_COMPACT_DENIED')};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&canonical(Object.keys(x).sort())===canonical([...keys].sort());
const TE=new TextEncoder();
const strict=(text,keys,max)=>{need(typeof text==='string'&&TE.encode(text).length<=max);const x=JSON.parse(text);need(canonical(x)===text&&exact(x,keys));return x};
const b64=(s,n)=>{need(typeof s==='string');const a=Uint8Array.from(atob(s),x=>x.charCodeAt(0));need(a.length===n&&btoa(String.fromCharCode(...a))===s);return a};
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
const digest=async bytes=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
const utc=s=>{need(typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(s));const d=Date.parse(s);need(Number.isFinite(d));return d};
const clone=x=>JSON.parse(canonical(x));
// No import of old candidate pins; caller must validate trusted source/version/job/nonce/actor and NEVER flags
// using exact current source module's immutable shape. validateAuthorization is read-only and MUST return true.
export async function preStageAuthorization(text,{trusted,validateAuthorization,wall=Date.now}){
 const p=strict(text,['authorizationEnvelope','receiptKeySpkiB64'],12288),e=p.authorizationEnvelope;
 need(exact(trusted,['expectedScope','receiptKeySpkiSha256','stageProject','backendKit','backendSqlBlob','backendVerifierBlob','backendDeploymentReadbackSha256'])&&exact(trusted.expectedScope,S)&&trusted.expectedScope.lane==='staging'&&trusted.expectedScope.versionCode>171);
 need(typeof validateAuthorization==='function'&&exact(e,['schema','authorization','signatureB64'])&&e.schema===AUTH_ENV&&e.authorization.schema===AUTH_SCHEMA&&validateAuthorization(e.authorization)===true);
 const a=e.authorization,scope=Object.fromEntries(S.map(k=>[k,a[k]]));need(canonical(scope)===canonical(trusted.expectedScope));
 const now=wall(),issued=utc(a.rootAuthorizedAt),expires=utc(a.authorizationExpiresExclusive);need(issued<=now&&now+30000<expires&&expires-issued<=120000);
 const spki=b64(p.receiptKeySpkiB64,44);need(hex(spki.slice(0,12))==='302a300506032b6570032100'&&spki.slice(12).some(Boolean)&&await digest(spki)===trusted.receiptKeySpkiSha256);
 const key=await crypto.subtle.importKey('spki',spki,{name:'Ed25519'},false,['verify']);
 need(await crypto.subtle.verify('Ed25519',key,b64(e.signatureB64,64),TE.encode(AUTH_DOMAIN+canonical(a))));
 need(wall()>=now&&wall()+30000<expires);
 return Object.freeze({authorizationText:canonical(p),trustedText:canonical(clone(trusted)),authExpires:expires});
}
// Use only after pre-stage readback. No approval/register action here.
// The original complete verifier remains the ultimate signature/actor/DB/replay authority.
export async function expandCompactObservation(prepared,compactText,{trusted,validateAuthorization,wall=Date.now}){
 need(prepared&&prepared.trustedText===canonical(trusted));
 const pre=await preStageAuthorization(prepared.authorizationText,{trusted,validateAuthorization,wall});
 need(pre.authExpires===prepared.authExpires);
 const c=strict(compactText,['verifiedAt','permitUntilExclusive','signatureB64'],256),p=JSON.parse(pre.authorizationText);
 b64(c.signatureB64,64);
 const now=wall(),verified=utc(c.verifiedAt),permit=utc(c.permitUntilExclusive);
 need(verified<=now&&now<verified+30000&&now+30000<permit&&permit<=pre.authExpires);
 const o={schema:OBS_SCHEMA,stageProject:trusted.stageProject,backendKit:trusted.backendKit,backendSqlBlob:trusted.backendSqlBlob,backendVerifierBlob:trusted.backendVerifierBlob,backendDeploymentReadbackSha256:trusted.backendDeploymentReadbackSha256,scope:clone(trusted.expectedScope),authorizationEnvelopeSha256:await digest(TE.encode(canonical(p.authorizationEnvelope))),receiptKeySpkiSha256:trusted.receiptKeySpkiSha256,permitUntilExclusive:c.permitUntilExclusive,verifiedAt:c.verifiedAt,enabled:true,independentConnectorReadback:true,noCredentialsExported:true};
 const after=wall();need(after>=now&&after<verified+30000&&after+30000<permit);
 return canonical({...p,permitObservationEnvelope:{schema:OBS_ENV,observation:o,signatureB64:c.signatureB64}});
}
