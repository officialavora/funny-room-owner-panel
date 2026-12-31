import assert from 'node:assert/strict';// Stage-only Founder deliberate readiness proof. No provider activation or token export.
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

function node(tag='root'){return {tag,isConnected:true,children:[],append(...ns){this.children.push(...ns)},contains(n){return this.children.includes(n)},setAttribute(){},ownerDocument:doc}}
const doc={createElement:node};const origin='https://supaxsiylqysvzutwjrw.supabase.co';let current=true,actor='owner',calls=0,checks=0,ret={founderVerified:true,pinnedSignerVerified:true,rpcHmacVerified:true,runtimeOff:true,scopeRoleNoLogin:true},fail=false;let liveActor=actor;const client={auth:{getSession:async()=>({data:{session:{user:{id:liveActor}}}})},functions:{invoke:async(name,args)=>{assert.equal(name,'stage-voice-hardware-scope-v1');assert.deepEqual(args,{body:{action:'readiness'}});calls++;return{data:ret,error:fail}}}};const root=node();const args={root,client,actor,origin,isCurrent:()=>current,validateSession:()=>{checks++}};let n=0;const ck=x=>{assert(x);n++};ck(mountStageScopeReadiness({...args,origin:'https://zspcgyhchaqpiyujyxqp.supabase.co'})===false);ck(mountStageScopeReadiness({...args,actor:null})===false);ck(mountStageScopeReadiness(args));ck(calls===0);let btn=root.children[0].children[1],label=root.children[0].children[2];await btn.onclick();ck(calls===1);ck(checks===2);ck(label.textContent.startsWith('PASS:'));await btn.onclick();ck(calls===1);let root2=node();ck(mountStageScopeReadiness({...args,root:root2}));liveActor='other';await root2.children[0].children[1].onclick();ck(calls===1);ck(root2.children[0].children[2].textContent.startsWith('NOT VERIFIED'));liveActor=actor;let root3=node();ck(mountStageScopeReadiness({...args,root:root3}));ret={...ret,unsafe:true};await root3.children[0].children[1].onclick();ck(calls===2);ck(root3.children[0].children[2].textContent.startsWith('NOT VERIFIED'));ret={founderVerified:true,pinnedSignerVerified:true,rpcHmacVerified:true,runtimeOff:true,scopeRoleNoLogin:true};let root4=node();ck(mountStageScopeReadiness({...args,root:root4}));current=false;await root4.children[0].children[1].onclick();ck(calls===2);console.log(n+' controlled checks PASS');