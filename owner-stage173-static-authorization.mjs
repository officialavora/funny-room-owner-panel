// HELD: no active pin set, no mount or deployment. Root must install actual future static pins ONLY
// after independently verified candidate and exact scope. Dynamic actual job identity comes only from
// a verified root signature; there is no unsigned transport, inference, or new backend entitlement.
import {canonical,preStageAuthorization} from './owner-stage173-compact-observation.mjs?v=384e20c8952a';
const DOMAIN='FunnyRoom.StageNativeClock.JobAuthorization.v1\0';
const AUTH='funnyroom.stage-native-job-authorization.v1',ENV='funnyroom.stage-native-job-authorization-envelope.v1';
const STATIC=['source','tree','lane','versionCode','runtime','innerSealSha256','memberManifestSha256','rawProjectionSha256','actorBindingSha256','nonce'];
const DYNAMIC=['mp3ProofSha256','immutableNativePlanSha256','finalOuterSealSha256','workflowId','jobId'];
const S=[...STATIC,...DYNAMIC],NEVER=['releaseAdmitted','nativeBuilt','signed','published'];
const K=['expectedStaticScope','receiptKeySpkiSha256','stageProject','backendKit','backendSqlBlob','backendVerifierBlob','backendDeploymentReadbackSha256'];
export const HELD_PINS=Object.freeze({mountApproved:false,expectedStaticScope:null,receiptKeySpkiSha256:null,stageProject:null,backendKit:null,backendSqlBlob:null,backendVerifierBlob:null,backendDeploymentReadbackSha256:null});
const TE=new TextEncoder(),need=x=>{if(!x)throw Error('HELD_FUTURE_AUTH_DENIED')};
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&canonical(Object.keys(v).sort())===canonical([...k].sort());
const hex=(v,n=64)=>typeof v==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(v)&&v!=='0'.repeat(n);
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const b64=(v,n)=>{need(typeof v==='string');const b=Uint8Array.from(atob(v),x=>x.charCodeAt(0));need(b.length===n&&btoa(String.fromCharCode(...b))===v);return b};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const utc=v=>{need(typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(v));const n=Date.parse(v);need(Number.isFinite(n));return n};
const clone=x=>JSON.parse(canonical(x));
const consumed170Nonce='59efc40d87dfee4e227024430512b1c8d3c020a70e5bb03e833c5d70fc344896',consumed170Key='d28b009fc066c91c8b2f446456db634a67fbbc39766e773b0e410928a166bbc0';
export function staticPinsReady(p){
 const s=p?.expectedStaticScope;
 return exact(p,K)&&exact(s,STATIC)&&s.nonce!=='d17065ff11c552d9a8d1fdaa46ecd6f23c38ae57259c931debc72207059791c5'&&p.receiptKeySpkiSha256!=='ae46301ad8d9175fa3b42e16b6d8a8b1edd2991b7a01fc6e5793cf8f76aa38c4'&&s.innerSealSha256!=='3736b80b4032f59b168272c1f4f0c1b5adb85e9a14279c664bb12c5a4cee24f3'&&p.backendDeploymentReadbackSha256!=='0f5131cb2f5ac851dcd5ac5cba6f2e7a8a0740f36df68f0bfa0c9ebca65049ec'&&s.lane==='staging'&&Number.isSafeInteger(s.versionCode)&&s.versionCode>172&&hex(s.source,40)&&hex(s.tree,40)&&typeof s.runtime==='string'&&s.runtime.length>0&&STATIC.filter(k=>k.endsWith('Sha256')||k==='nonce').every(k=>hex(s[k]))&&s.nonce!=='b4b943aef4994d6ef1cf9e495914f097b74d7faf7c78c16b48143b336d817abc'&&s.nonce!==consumed170Nonce&&s.nonce!=='5cf365cef93501e844be46c7d2cfbe51f57a9e4b016e5fff0da5c0e8f9294011'&&p.receiptKeySpkiSha256!=='8eea3558d94b83afb00105f25eb9240d2e4a80f8a2c831599c0693ac778186a8'&&s.nonce!=='c83dda2610191989aa0124bc9666a8cbb2f17ea4a45a05433c46e07258f623a8'&&hex(p.receiptKeySpkiSha256)&&p.receiptKeySpkiSha256!=='aa5f6347caa07aff17b7df9676d5b47f765cb3d303e9406dbbcc9e86edb77bf8'&&p.receiptKeySpkiSha256!==consumed170Key&&p.receiptKeySpkiSha256!=='6cab8d166c46cbe318f5070d017fa5e9629d6c816c1b06454fc9a974f84390b5'&&p.stageProject==='supaxsiylqysvzutwjrw'&&['backendKit','backendSqlBlob','backendVerifierBlob'].every(k=>hex(p[k],40))&&hex(p.backendDeploymentReadbackSha256);
}
export async function resolveRootSignedTrusted(text,{staticPins,wall=Date.now}){
 // Snapshot immutable application-owned static pins, never accepted from paste.
 need(staticPinsReady(staticPins));const pins=clone(staticPins),snap=canonical(pins);
 need(typeof text==='string'&&TE.encode(text).length<=12288);
 const p=JSON.parse(text);need(canonical(p)===text&&exact(p,['authorizationEnvelope','receiptKeySpkiB64']));
 const e=p.authorizationEnvelope;need(exact(e,['schema','authorization','signatureB64'])&&e.schema===ENV);
 const a=e.authorization;need(exact(a,['schema',...S,'rootAuthorizedAt','authorizationExpiresExclusive','noAdditionalAuthorization',...NEVER])&&a.schema===AUTH&&a.noAdditionalAuthorization===true&&NEVER.every(k=>a[k]===false)&&STATIC.every(k=>a[k]===pins.expectedStaticScope[k]));
 need(DYNAMIC.filter(k=>k.endsWith('Sha256')).every(k=>hex(a[k]))&&uuid(a.workflowId)&&uuid(a.jobId));
 const n=wall(),issued=utc(a.rootAuthorizedAt),expiry=utc(a.authorizationExpiresExclusive);need(issued<=n&&n+30000<expiry&&expiry-issued<=120000);
 const spki=b64(p.receiptKeySpkiB64,44);need(Array.from(spki.slice(0,12),x=>x.toString(16).padStart(2,'0')).join('')==='302a300506032b6570032100'&&spki.slice(12).some(Boolean)&&await sha(spki)===pins.receiptKeySpkiSha256);
 const key=await crypto.subtle.importKey('spki',spki,'Ed25519',false,['verify']);
 need(await crypto.subtle.verify('Ed25519',key,b64(e.signatureB64,64),TE.encode(DOMAIN+canonical(a))));
 need(canonical(staticPins)===snap&&wall()>=n&&wall()+30000<expiry);
 // Only now does the root-signed dynamic job identity become the frozen trusted scope.
 const trusted=Object.freeze({...Object.fromEntries(K.filter(k=>k!=='expectedStaticScope').map(k=>[k,pins[k]])),expectedScope:Object.freeze(Object.fromEntries(S.map(k=>[k,a[k]])))});
 const signedAuthText=canonical(a);
 const validateAuthorization=v=>canonical(v)===signedAuthText;
 const prepared=await preStageAuthorization(text,{trusted,validateAuthorization,wall});
 need(canonical(staticPins)===snap);
 return Object.freeze({trusted,prepared,validateAuthorization});
}
