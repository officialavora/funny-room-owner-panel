import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAgencyDraft,agencyDraftAmount,createAgencyPolicyApi,mountAgencyTransferPolicy} from './owner-agency-transfer-policy.mjs';
const A='11111111-1111-4111-8111-111111111111', B='22222222-2222-4222-8222-222222222222';
const origin={production:'https://zspcgyhchaqpiyujyxqp.supabase.co',staging:'https://supaxsiylqysvzutwjrw.supabase.co'};
const base={route:'host_agency',currency:'USD',revision:'0',minimum_minor:null,agency_owner_floor_minor:'0',fee_bps:0,host_own_agency_only:true,options_are_draft:true,activates_withdrawals:false,request_window:'future_disabled'};
function simulated(lane='production'){
 let actor=A,live=true,state={...base},fault=null,seen=[];
 const client={supabaseUrl:origin[lane],auth:{getUser:async()=>({data:{user:{id:actor}}})},rpc:async(name,args)=>{
  seen.push({name,args});
  if(fault==='read'&&name==='owner_load_usd_withdrawal_review_v1')return {error:Error('fake denied')};
  if(name==='owner_load_usd_withdrawal_review_v1'){assert.deepEqual(args,{p_route:'host_agency'});return {data:{...state}};}
  assert.equal(name,'owner_save_usd_withdrawal_review_v1');
  assert.equal(args.p_route,'host_agency');assert.equal(args.p_fee_bps,0);assert.equal(args.p_agency_owner_floor_minor,'0');
  if(fault==='save')return {error:Error('unknown save response')};
  if(fault==='scope-after')live=false;
  if(args.p_expected_revision!==state.revision)return {error:Error('stale revision')};
  state={...state,revision:String(BigInt(state.revision)+1n),minimum_minor:args.p_minimum_minor};
  return {data:fault==='reply'?{...state,activates_withdrawals:true}:{...state}};
 }};
 const api=createAgencyPolicyApi({client,actorId:A,origin:origin[lane],environment:lane,isCurrent:()=>live});
 return {api,client,seen,setActor:v=>actor=v,setLive:v=>live=v,setFault:v=>fault=v,state:()=>state};
}
test('No preset minimum; only exact positive USD or explicit no-minimum',()=>{
 assert.deepEqual(parseAgencyDraft(base),{revision:'0',minimum:null});
 assert.equal(agencyDraftAmount(true,''),null);
 assert.equal(agencyDraftAmount(false,'0.01'),'1');
 assert.equal(agencyDraftAmount(false,'12.34'),'1234');
 for(const v of ['','0','0.00','1.001','-1','1e3','01',' 1','9000000000001'])assert.throws(()=>agencyDraftAmount(false,v));
});
test('Contract rejects changed route, currency, fee, recipient scope and activation',()=>{
 for(const change of [{route:'merchant'},{currency:'Coins'},{revision:0},{minimum_minor:'0'},{agency_owner_floor_minor:'1'},{fee_bps:1},{host_own_agency_only:false},{options_are_draft:false},{activates_withdrawals:true},{request_window:'instant_request'}])assert.throws(()=>parseAgencyDraft({...base,...change}));
});
for(const lane of Object.keys(origin)){
 test(lane+' exact single draft CAS, no-op, explicit no minimum; no transfer or balance RPC',async()=>{
  const s=simulated(lane),first=await s.api.read();
  await assert.rejects(s.api.save({expected:{...first},minimum:'1234',reason:'Review minimum fixture',confirmed:true}));
  await assert.rejects(s.api.save({expected:first,minimum:'1234',reason:'Review minimum fixture',confirmed:false}));
  await assert.rejects(s.api.save({expected:first,minimum:'1234',reason:'x',confirmed:true}));
  assert.equal(s.seen.length,1);
  const next=await s.api.save({expected:first,minimum:'1234',reason:'Review minimum fixture',confirmed:true});
  assert.deepEqual(next,{revision:'1',minimum:'1234'});
  const noOp=await s.api.save({expected:next,minimum:'1234',reason:'Review minimum fixture',confirmed:true});
  assert.equal(noOp,next);assert.equal(s.seen.length,2);
  const cleared=await s.api.save({expected:next,minimum:null,reason:'Remove minimum fixture',confirmed:true});assert.deepEqual(cleared,{revision:'2',minimum:null});
  assert.equal(s.seen.length,3);
  assert.equal(s.state().activates_withdrawals,false);assert.equal(s.state().request_window,'future_disabled');
  assert.deepEqual(s.seen.map(x=>x.name),['owner_load_usd_withdrawal_review_v1','owner_save_usd_withdrawal_review_v1','owner_save_usd_withdrawal_review_v1']);
 });
}
test('Wrong target, stale actor, navigation change and read denial never dispatch draft write',async()=>{
 const s=simulated();
 assert.throws(()=>createAgencyPolicyApi({client:s.client,actorId:A,origin:origin.staging,environment:'production',isCurrent:()=>true}));
 const first=await s.api.read();s.setActor(B);
 await assert.rejects(s.api.save({expected:first,minimum:'1234',reason:'Review minimum fixture',confirmed:true}));assert.equal(s.seen.length,1);
 s.setActor(A);s.setLive(false);await assert.rejects(s.api.read());assert.equal(s.seen.length,1);
 s.setLive(true);s.setFault('read');await assert.rejects(s.api.read());assert.equal(s.seen.length,2);
});
for(const fault of ['save','reply','scope-after'])test('Ambiguous '+fault+' locks until verified fresh read; no silent retry',async()=>{
 const s=simulated(),first=await s.api.read();s.setFault(fault);
 await assert.rejects(s.api.save({expected:first,minimum:'1',reason:'Review minimum fixture',confirmed:true}));
 assert.equal(s.api.isLocked(),true);assert.equal(s.seen.length,2);
 await assert.rejects(s.api.save({expected:first,minimum:'1',reason:'Review minimum fixture',confirmed:true}));assert.equal(s.seen.length,2);
 s.setLive(true);s.setFault(null);await s.api.read();assert.equal(s.api.isLocked(),false);assert.equal(s.seen.length,3);
});
test('Mounted draft controls never auto-save or call financial route',async()=>{
 const s=simulated();const els=[];
 const make=tag=>({tag,textContent:'',children:[],isConnected:true,disabled:false,append(...v){this.children.push(...v)},prepend(v){this.children.unshift(v)},replaceChildren(...v){this.children=v},setAttribute(){}});
 const root=make('section');root.ownerDocument={createElement(tag){const n=make(tag);els.push(n);return n;}};
 const confirm=globalThis.confirm;let requested=0;globalThis.confirm=()=>{requested++;return false};
 try{
  mountAgencyTransferPolicy(root,{api:s.api,isCurrent:()=>true});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(s.seen.length,1);
  const checkbox=els.find(e=>e.type==='checkbox'),amount=els.find(e=>e.placeholder==='Minimum USD'),save=els.find(e=>e.textContent==='Save draft');
  assert.equal(checkbox.checked,true);assert.equal(amount.disabled,true);assert.equal(save.disabled,false);
  await save.onclick();assert.equal(requested,0);assert.equal(s.seen.length,1);
  checkbox.checked=false;checkbox.onchange();amount.value='15.25';await save.onclick();
  assert.equal(requested,1);assert.equal(s.seen.length,1);
 }finally{globalThis.confirm=confirm}
});
