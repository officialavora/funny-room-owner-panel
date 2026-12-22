import assert from 'node:assert/strict';
const {showProductionVoiceCapability,createProductionVoiceRpc,validateProductionVoiceRead}=await import('../owner-production-voice-capability.mjs');
const read=(over={})=>({schemaVersion:1,environment:'production',provider:'agora',revision:'0',issuanceBlocked:false,drainNotBefore:null,canRequestStop:false,canResume:false,runtimeOff:null,canAdmitPrivateMic:false,...over});
assert.equal(validateProductionVoiceRead(read({runtimeOff:false})),null);
assert.equal(validateProductionVoiceRead(read({environment:'staging'})),null);
assert.equal(validateProductionVoiceRead(read({canResume:true})),null);
assert.equal(validateProductionVoiceRead(read({revision:'9223372036854775808'})),null);
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.ownerDocument=doc;this.attrs={};}
 append(...nodes){for(const node of nodes){node.parentNode=this;this.children.push(node);}}
 replaceChildren(...xs){this.children=[];this.append(...xs);}
 setAttribute(k,v){this.attrs[k]=v;}
}
const doc={createElement:tag=>new Node(tag)};
const root=new Node('main');
let current=true,sends=[],reads=0,reply=read(),confirmCount=0,shouldConfirm=true,throwSend=false;
const id='30000000-0000-4000-8000-000000000010';
const get= (tag,label) => root.children[0].children.find(x=>x.tag===tag&&(label===undefined||x.textContent===label));
const rpc={read:async()=>{reads++;return reply;},send:async(command,data)=>{
 sends.push([command,{...data}]);if(throwSend)throw Error('uncertain');return {runtimeOff:null,canAdmitPrivateMic:false,revision:'1',issuanceBlocked:true};
}};
assert.equal(showProductionVoiceCapability({root,isCurrent:()=>current,environment:'staging',rpc}),false);
await showProductionVoiceCapability({root,isCurrent:()=>current,environment:'production',rpc,confirm:()=>{confirmCount++;return shouldConfirm},makeId:()=>id});
const reason=get('textarea'),stop=get('button','Stop new Agora credentials'),resume=get('button','Resume legacy Agora credentials'),refresh=get('button','Refresh server state');
assert.equal(stop.disabled,true);assert.equal(resume.disabled,true);assert.equal(reason.disabled,true);
await stop.onclick();assert.equal(sends.length,0);assert.equal(confirmCount,0);
reply=read({canRequestStop:true});await refresh.onclick();assert.equal(stop.disabled,true);
reason.value='Explicit safety decision';reason.oninput();assert.equal(stop.disabled,false);
shouldConfirm=false;await stop.onclick();assert.equal(sends.length,0);
shouldConfirm=true;throwSend=true;await stop.onclick();
assert.equal(sends.length,1);assert.equal(stop.disabled,true);assert.equal(resume.disabled,true);
await refresh.onclick();reason.value='Different reason';reason.oninput();await stop.onclick();assert.equal(sends.length,1);
reason.value='Explicit safety decision';reason.oninput();throwSend=false;
reply=read({revision:'1',issuanceBlocked:true,drainNotBefore:'2026-12-23T00:00:00Z',canResume:true});await stop.onclick();
assert.deepEqual(sends[0],sends[1]);assert.deepEqual(sends[1],['stop',{id,revision:'0',reason:'Explicit safety decision'}]);
assert.equal(stop.disabled,true);assert.equal(resume.disabled,false);
current=false;await resume.onclick();assert.equal(sends.length,2);
const project='https://zspcgyhchaqpiyujyxqp.supabase.co';
const actor='10000000-0000-4000-8000-000000000001',sid='10000000-0000-4000-8000-000000000002',other='10000000-0000-4000-8000-000000000003';
const session=(session_id=sid,iss=project+'/auth/v1')=>({user:{id:actor},access_token:'e.'+Buffer.from(JSON.stringify({iss,sub:actor,role:'authenticated',is_anonymous:false,session_id})).toString('base64url')+'.x'});
let sess=session(),calls=[],during=null,server=read();
const client={supabaseUrl:project,auth:{getSession:async()=>({data:{session:sess}})},rpc:(name,args)=>{
 calls.push({name,args});return {setHeader:(key,value)=>{assert.equal(key,'Authorization');assert.ok(value.startsWith('Bearer '));return {abortSignal:async signal=>{assert.equal(signal.aborted,false);during?.();return {data:server};}};}};}};
const api=createProductionVoiceRpc({client,actor,origin:project,isCurrent:()=>true});
await api.read();assert.deepEqual(calls[0],{name:'owner_read_production_agora_issuance_control_v1',args:{}});
await assert.rejects(api.send('other',{id,revision:'0',reason:'valid'}));
await assert.rejects(api.send('stop',{id,revision:'0',reason:'valid'}));assert.equal(calls.length,1);
during=()=>{sess=session(other);};await assert.rejects(api.read());assert.equal(calls.length,2);
await assert.rejects(api.read());assert.equal(calls.length,2);
const wrong=createProductionVoiceRpc({client,actor,origin:'https://supaxsiylqysvzutwjrw.supabase.co',isCurrent:()=>true});
await assert.rejects(wrong.read());assert.equal(calls.length,2);
const fresh=createProductionVoiceRpc({client,actor,origin:project,isCurrent:()=>true});during=null;server=read({canRequestStop:true});await fresh.read();
await assert.rejects(fresh.send('stop',{id,revision:'1',reason:'valid'}));
await fresh.send('stop',{id,revision:'0',reason:'valid'});
assert.deepEqual(calls.at(-1),{name:'owner_request_production_agora_issuance_stop_v1',args:{p_expected_revision:'0',p_request_id:id,p_reason:'valid'}});
console.log('PASS mounted Production Founder issuance controls: held/no writes, exact scoped read, reason/confirmation, unchanged retry UUID, server revision, wrong lane/session fencing');
