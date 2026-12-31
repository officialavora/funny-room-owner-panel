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
 return true;
}
