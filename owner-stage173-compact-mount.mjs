// HELD: no call from app.js, no active backend route or new grants.
// Integration must supply a separately reviewed pinned future source module and its unchanged
// runVerifiedRootPermitOnce. Never use the consumed Stage170 module or keys for a real attempt.
import {canonical,expandCompactObservation} from './owner-stage173-compact-observation.mjs?v=384e20c8952a';
import {resolveRootSignedTrusted,staticPinsReady} from './owner-stage173-static-authorization.mjs?v=853500e71009';
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
export function mountFutureFounderCompactClockInput({root,client,origin,actor,isCurrent,validateSession,activePinnedContract,wall=Date.now}){
 const current=()=>{try{return root?.isConnected===true&&typeof isCurrent==='function'&&isCurrent()===true&&origin===STAGE&&client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&uuid(actor)}catch{return false}};
 if(!current()||typeof validateSession!=='function'||!activePinnedContract||activePinnedContract.mountApproved!==true||!staticPinsReady(activePinnedContract.staticPins)||typeof activePinnedContract.runVerifiedRootPermitOnce!=='function'||root.querySelector('[data-stage-native-clock-compact-held]'))return;
 // Contract is immutable application-owned future release config, never supplied from DOM/paste.
 const contract=activePinnedContract, staticText=canonical(contract.staticPins),staticPins=JSON.parse(staticText);
 const runOnce=contract.runVerifiedRootPermitOnce;
 const d=root.ownerDocument,section=d.createElement('section');section.dataset.stageNativeClockCompactHeld='';
 const title=d.createElement('h3');title.textContent='Private Stage native clock registration';
 const note=d.createElement('p');note.textContent='First verify signed authorization, then enter only the fresh signed observation. Never enter credentials, tokens or keys.';
 const makeInput=(label,max)=>{const x=d.createElement('textarea');x.setAttribute('aria-label',label);x.maxLength=max;x.rows=2;x.spellcheck=false;x.autocomplete='off';return x};
 const auth=makeInput('Signed root authorization',12288),compact=makeInput('Fresh compact signed observation',256);
 const makeButton=label=>{const b=d.createElement('button');b.type='button';b.textContent=label;return b};
 const pre=makeButton('Verify authorization only (no registration)'),register=makeButton('Verify fresh observation and register once');
 const status=d.createElement('p');status.setAttribute('role','status');const proof=d.createElement('pre');proof.setAttribute('aria-label','Stage native clock registration receipt');
 compact.disabled=true;register.disabled=true;section.append(title,note,auth,pre,compact,register,status,proof);root.append(section);
 let prepared=null,preStarted=false,attempted=false;
 // isCurrent must be a monotonic mount-generation predicate (logout/switch invalidates permanently).
 const context=()=>{try{return current()&&canonical(contract.staticPins)===staticText&&contract.runVerifiedRootPermitOnce===runOnce&&contract.mountApproved===true}catch{return false}};
 const stop=message=>{prepared=null;auth.value='';compact.value='';auth.disabled=true;compact.disabled=true;pre.disabled=true;register.disabled=true;if(current())status.textContent=message;};
 pre.onclick=async()=>{if(preStarted||pre.disabled)return;preStarted=true;if(!context()){stop('Context changed. Independent review required.');return;}pre.disabled=true;auth.disabled=true;const value=auth.value;auth.value='';
  try{const a=await resolveRootSignedTrusted(value,{staticPins,wall});if(!context())throw Error();prepared=a;compact.disabled=false;register.disabled=false;status.textContent='Authorization verified. No registration requested. Await fresh observation.';}
  catch{stop('Stopped before registration. Do not retry without independent review.');}
 };
 register.onclick=async()=>{if(attempted||register.disabled||!prepared)return;attempted=true;if(!context()){stop('Context changed. Independent review required.');return;}register.disabled=true;compact.disabled=true;const c=compact.value;compact.value='';const a=prepared;prepared=null;
  try{const pastedJson=await expandCompactObservation(a.prepared,c,{trusted:a.trusted,validateAuthorization:a.validateAuthorization,wall});if(!context())throw Error();
   // No separate API action: the original runOnce is the sole route, with exact legacy signed
   // observation validation, live session/actor checks, deadline, backend permit checks and nonce latch.
   const result=await runOnce({pastedJson,client,origin,actor,isCurrent:context,validateSession,wall,onStage:code=>{if(context())status.textContent=code;}});
   if(!context())return;
   if(result?.ok===true){proof.textContent=canonical(result.registration);status.textContent='Registered once. CI must still verify and consume before expiry.';}
   else status.textContent='Stopped or registration outcome uncertain. Do not retry without independent review.';
  }catch{stop('Stopped or registration outcome uncertain. Do not retry without independent review.');}
 };
 return section;
}
