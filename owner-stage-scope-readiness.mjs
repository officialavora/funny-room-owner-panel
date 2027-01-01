// Stage-only Founder deliberate readiness proof. No provider activation or token export.
const ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
const FIELDS=['founderVerified','pinnedSignerVerified','rpcHmacVerified','runtimeOff','scopeRoleNoLogin'];
export function mountStageScopeReadiness({root,client,actor,origin,isCurrent,validateSession}={}){
 if(!root?.isConnected||origin!==ORIGIN||!actor||typeof isCurrent!=='function'||!isCurrent()||typeof validateSession!=='function'||typeof client?.auth?.getSession!=='function'||typeof client?.functions?.invoke!=='function')return false;
 const doc=root.ownerDocument,section=doc.createElement('section'),button=doc.createElement('button'),label=doc.createElement('p'),heading=doc.createElement('h3');
 section.className='card';heading.textContent='Stage voice security readiness only';button.type='button';button.className='btn';button.textContent='Verify security readiness';label.setAttribute('role','status');label.textContent='No provider, device intent, or live voice will be activated.';
 section.append(heading,button,label);root.append(section);
 let consumed=false;
 const here=()=>root.isConnected&&section.isConnected&&root.contains(section)&&isCurrent()&&origin===ORIGIN;
 const actorCurrent=async()=>{
  if(!here())return false;
  const {data,error}=await client.auth.getSession();const session=data?.session;
  if(error||session?.user?.id!==actor||!here())return false;
  try{validateSession(session)}catch{return false}
  return here();
 };
 button.onclick=async()=>{
  if(consumed||!here())return;consumed=true;button.disabled=true;label.textContent='Checking the authenticated Stage security boundary…';
  try{
   if(!await actorCurrent())throw Error();
   const {data,error}=await client.functions.invoke('stage-voice-hardware-scope-v1',{body:{action:'readiness'}});
   if(!await actorCurrent())return;
   const ok=!error&&data&&Object.getPrototypeOf(data)===Object.prototype&&Object.keys(data).sort().join('|')===FIELDS.join('|')&&FIELDS.every(k=>data[k]===true);
   label.textContent=ok?'PASS: Founder verified; runtime OFF; scope role NOLOGIN; RPC HMAC verified; pinned signer verified. No device or voice admitted.':'NOT VERIFIED. No activation was requested.';
  }catch{if(here())label.textContent='NOT VERIFIED. No activation was requested.';}
 };
 // Separate, collapsed by default, Founder-only diagnostic connection readiness.
 // The mounted existing actorCurrent guard supplies the normal authenticated
 // functions.invoke transport. No bearer exposure or simulated hardware action.
 const details=doc.createElement('details'),summary=doc.createElement('summary'),diagButton=doc.createElement('button'),diagLabel=doc.createElement('p');
 details.open=false;summary.textContent='Private hardware connection readiness';diagButton.type='button';diagButton.className='btn';diagButton.disabled=true;diagButton.textContent='Verify private connection';
 diagLabel.setAttribute('role','status');diagLabel.textContent='Read-only, available only during an operator-approved Stage readiness window. No device or provider starts.';
 details.append(summary,diagButton,diagLabel);section.append(details);
 let diagConsumed=false;
 details.ontoggle=()=>{diagButton.disabled=!details.open||diagConsumed||!here();};
 const diagFields=['configurationReady','connectionReady','founderVerified','hardwareVerified','principalReady','providerAdmission','runtimeOff','signerVerified','status'];
 diagButton.onclick=async()=>{
  if(diagConsumed||!details.open||!here())return;
  diagConsumed=true;diagButton.disabled=true;diagLabel.textContent='Checking private Stage connection readiness…';
  try{
   if(!await actorCurrent())throw Error();
   const {data,error}=await client.functions.invoke('stage-voice-hardware-diagnostic-v2',{body:{action:'readiness'}});
   if(!await actorCurrent())return;
   if(error||!data||Object.getPrototypeOf(data)!==Object.prototype||Object.keys(data).sort().join('|')!==diagFields.join('|')||
    !['ready','not_ready'].includes(data.status)||diagFields.filter(k=>k!=='status').some(k=>typeof data[k]!=='boolean')||data.founderVerified!==true||data.hardwareVerified!==false||data.providerAdmission!==false)throw Error();
   const ready=data.runtimeOff&&data.configurationReady&&data.connectionReady&&data.principalReady&&data.signerVerified;
   if((data.status==='ready')!==ready||data.principalReady&&!data.connectionReady||data.connectionReady&&!data.configurationReady||!data.runtimeOff&&(data.configurationReady||data.connectionReady||data.principalReady||data.signerVerified))throw Error();
   const mark=(ok)=>ok?'PASS':'NOT VERIFIED';
   diagLabel.textContent=(ready?'PASS: private connection readiness. ':'NOT READY. ')+'Runtime OFF: '+mark(data.runtimeOff)+'; configuration: '+mark(data.configurationReady)+'; connection: '+mark(data.connectionReady)+'; principal: '+mark(data.principalReady)+'; pinned signer: '+mark(data.signerVerified)+'. No hardware or voice admitted.';
  }catch{if(here())diagLabel.textContent='NOT VERIFIED. No device or provider was started.';}
 };
 return true;
}
