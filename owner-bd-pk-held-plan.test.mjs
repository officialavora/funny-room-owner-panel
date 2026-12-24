
import assert from 'node:assert/strict';
import {validBdPkHeldSession,createBdPkHeldRpc,verifyBdThresholdDraft,verifyBdPkHeldResponse,prepareBdPkHeldSave,readBdPkHeld,saveBdPkHeld,mountBdPkHeldPlanControls,verifyPkGlobalGate,holdDrainedPkGlobalGate,mountPkGlobalRandomGate} from './owner-bd-pk-held-plan.mjs';
const actor='00000000-0000-0000-0000-000000000001',req='00000000-0000-0000-0000-000000000011',sid='00000000-0000-0000-0000-000000000021';
const origin='https://zspcgyhchaqpiyujyxqp.supabase.co',lane='production';
const claims={iss:origin+'/auth/v1',sub:actor,role:'authenticated',is_anonymous:false,session_id:sid,exp:Math.floor(Date.now()/1000)+3600};
const token=j=>'a.'+Buffer.from(JSON.stringify(j)).toString('base64url')+'.b';
const session=j=>({user:{id:actor},access_token:token(j)});
const valid=session(claims);
let n=0;const check=(name,fn)=>{fn();n++;console.log('PASS',name)};
const asyncCheck=async(name,fn)=>{await fn();n++;console.log('PASS',name)};
const threshold={actor_id:actor,environment:lane,program:'bd_weekly',revision:'1',thresholds:Array.from({length:10},(_,i)=>String((i+1)*100000000)),proposed_winner_limit:10,proposed_period_kind:'weekly',status:'threshold_draft_only',reward_decided:false,activation_available:false,current_program_exists:false,current_program_active:false,current_period_kind:null};
const bdThreshold=verifyBdThresholdDraft(threshold,{actor,lane});
const desc={bd:{metric:'eligible_team_gift_coins',selection:'rank_threshold',eligibility:{verified_event_time_team_assignment:true,exclude_refunds_reversals:true,separate_from_commission:true}},pk:{metric:'verified_global_random_wins',selection:'highest_completed_only',eligibility:{only_server_verified_global_random:true,exclude_self_room:true,exclude_friend_room:true,exclude_couple_room:true,exclude_manual:true,exclude_ties:true}}};
const bands=cat=>Array.from({length:10},(_,i)=>({tier:i+1,target:String(cat==='bd'?(10-i)*100000000:(i+1)*10),reward_coins:String((cat==='bd'?10-i:i+1)*100000)}));
const plan=cat=>({category:cat,revision:'1',threshold_revision:cat==='bd'?'1':null,period:'weekly',winner_limit:10,...clone(desc[cat]),source:'new_conservative_proposal',status:'proposed_not_active',activation_available:false,payable:false,bands:bands(cat)});
const response=cat=>({actor_id:actor,environment:lane,plan:plan(cat)});
const clone=x=>JSON.parse(JSON.stringify(x));
check('valid exact environment/sid/exp',()=>assert(validBdPkHeldSession(valid,{actor,origin})));
for(const [name,j] of [['wrong issuer',{...claims,iss:'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1'}],['missing sid',{...claims,session_id:undefined}],['bad sid',{...claims,session_id:'bad'}],['missing anon flag',{...claims,is_anonymous:undefined}],['anonymous',{...claims,is_anonymous:true}],['service role',{...claims,role:'service_role'}],['expired',{...claims,exp:1}],['wrong actor',{...claims,sub:sid}]])check(name,()=>assert(!validBdPkHeldSession(session(j),{actor,origin})));
check('BD exact canonical threshold',()=>assert.equal(verifyBdPkHeldResponse(response('bd'),{actor,lane,category:'bd',threshold:bdThreshold}).bands[0].target,'1000000000'));
check('PK win metric and exclusions',()=>assert.equal(verifyBdPkHeldResponse(response('pk'),{actor,lane,category:'pk',threshold:null}).bands[9].target,'100'));
for(const [name,mutate] of [['wrong lane',r=>r.environment='staging'],['wrong actor receipt',r=>r.actor_id=sid],['active',r=>r.plan.activation_available=true],['payable',r=>r.plan.payable=true],['wrong metric',r=>r.plan.metric='coins'],['missing exclusion',r=>delete r.plan.eligibility.exclude_friend_room],['wrong revision',r=>r.plan.threshold_revision='1'],['duplicate wins',r=>r.plan.bands[1].target='10'],['unapproved status',r=>r.plan.status='active'],['extra field',r=>r.plan.auto_pay=true]])check('reject '+name,()=>{let r=response('pk');mutate(r);assert.throws(()=>verifyBdPkHeldResponse(r,{actor,lane,category:'pk',threshold:null}))});
check('BD amount-only using original target',()=>{const b=bands('bd');b[0].reward_coins='1000001';assert.equal(prepareBdPkHeldSave({before:plan('bd'),threshold:bdThreshold,bands:b,reason:'Audit edit',requestId:req}).p_threshold_revision,'1')});
check('BD target edit rejected',()=>{const b=bands('bd');b[0].target='999999999';assert.throws(()=>prepareBdPkHeldSave({before:plan('bd'),threshold:bdThreshold,bands:b,reason:'Audit edit',requestId:req}))});
check('no-op save rejected',()=>assert.throws(()=>prepareBdPkHeldSave({before:plan('pk'),threshold:null,bands:bands('pk'),reason:'Audit edit',requestId:req})));
let tokenNow=valid,live=true,calls=[],mode='ok';
const client={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:tokenNow}})},rpc(name,args){calls.push([name,args]);return {setHeader:async(k,v)=>{assert.equal(k,'Authorization');assert.equal(v,'Bearer '+valid.access_token);if(mode==='switch')tokenNow=session({...claims,session_id:req});return {data:response('pk')};}}}};
const protectedCall=createBdPkHeldRpc({client,actor,origin,isCurrent:()=>live});
await asyncCheck('protected allowed load',async()=>assert.equal((await protectedCall('owner_load_bd_pk_held_reward_plan_v1',{p_category:'pk'})).plan.category,'pk'));
await asyncCheck('no generic mutation or wallet RPC',async()=>{await assert.rejects(protectedCall('owner_save_ranking_event_rewards_v1',{}));await assert.rejects(protectedCall('grant_reward',{}));assert.equal(calls.length,1)});
await asyncCheck('PK old threshold denied',async()=>{await assert.rejects(protectedCall('owner_load_rank_reward_threshold_draft_v1',{p_program:'pk_weekly'}));assert.equal(calls.length,1)});
await asyncCheck('account/lane changed after RPC held',async()=>{mode='switch';await assert.rejects(protectedCall('owner_load_bd_pk_held_reward_plan_v1',{p_category:'pk'}));mode='ok';tokenNow=valid});
await asyncCheck('wrong client origin rejected',async()=>assert.throws(()=>createBdPkHeldRpc({client:{...client,supabaseUrl:'https://other.invalid'},actor,origin,isCurrent:()=>true})));
let savedPlan=plan('pk'),writes=0,readMode='ok';
const call=async(name,args)=>{if(name==='owner_load_bd_pk_held_reward_plan_v1')return {actor_id:actor,environment:lane,plan:clone(savedPlan)};if(name==='owner_save_bd_pk_held_reward_plan_v1'){writes++;savedPlan={...savedPlan,revision:'2',bands:clone(args.p_bands)};return {actor_id:actor,environment:lane,request_id:args.p_request_id,plan:{...savedPlan,...(readMode==='bad'?{payable:true}:{})}};}throw Error(name)};
let before=await readBdPkHeld({call,actor,lane,category:'pk',isCurrent:()=>true});
const edit=bands('pk');edit[9].reward_coins='1000001';
const args=prepareBdPkHeldSave({before:before.plan,threshold:null,bands:edit,reason:'Audit edit',requestId:req});
await asyncCheck('CAS save + fresh readback',async()=>{const after=await saveBdPkHeld({call,actor,lane,before,args,isCurrent:()=>true});assert.equal(after.plan.revision,'2');assert.equal(after.plan.bands[9].reward_coins,'1000001');assert.equal(writes,1)});
await asyncCheck('stale draft produces no second write',async()=>{await assert.rejects(saveBdPkHeld({call,actor,lane,before,args,isCurrent:()=>true}));assert.equal(writes,1)});
savedPlan=plan('pk');readMode='bad';
await asyncCheck('unexpected active/payable receipt fail closed, do not retry',async()=>{await assert.rejects(saveBdPkHeld({call,actor,lane,before,args,isCurrent:()=>true}));assert.equal(writes,2)});
let thresholdReads=0;
await asyncCheck('BD threshold changes during read withheld',async()=>await assert.rejects(readBdPkHeld({call:async(name)=> name==='owner_load_rank_reward_threshold_draft_v1'?(++thresholdReads===1?threshold:{...threshold,revision:'2'}):response('bd'),actor,lane,category:'bd',isCurrent:()=>true})));

class El{
 constructor(tag,d){this.tag=tag;this.ownerDocument=d;this.children=[];this.dataset={};this.style={};this.attrs={};this.textContent='';this.parent=null;this.disabled=false;this.value='';}
 get isConnected(){return this.tag==='root'||!!this.parent?.isConnected;}
 append(...items){for(const v of items){v.parent=this;this.children.push(v);if(this.tag==='select'&&this.children.length===1)this.value=v.value;}}
 replaceChildren(...items){for(const v of this.children)v.parent=null;this.children=[];this.append(...items);}
 setAttribute(k,v){this.attrs[k]=v;}
 querySelectorAll(selector){const matches=e=>selector==='[data-bd-pk-held-plan]'?Object.hasOwn(e.dataset,'bdPkHeldPlan'):selector==='[data-pk-global-gate]'?Object.hasOwn(e.dataset,'pkGlobalGate'):selector.split(',').includes(e.tag);const out=[];for(const c of this.children){if(matches(c))out.push(c);out.push(...c.querySelectorAll(selector));}return out;}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}
}
const doc={createElement(t){return new El(t,doc)}},root=new El('root',doc);let sharedBusy=true;
const mountCalls=[];
const mountedClient={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:valid}})},rpc(name,args){mountCalls.push(name);return {setHeader:async()=>({data:name==='owner_load_rank_reward_threshold_draft_v1'?threshold:response(args.p_category)})}}};
await asyncCheck('mount while parent lock held reads BD only, no duplicate threshold input',async()=>{assert(await mountBdPkHeldPlanControls({root,client:mountedClient,actor,origin,isCurrent:()=>true,canAct:()=>!sharedBusy,lock:v=>{sharedBusy=v}}));assert.equal(root.querySelectorAll('input').length,11);assert(!root.querySelectorAll('input').some(e=>e.attrs['aria-label']?.startsWith('Verified wins')));assert(sharedBusy);assert.equal(mountCalls.filter(n=>n.includes('save')).length,0)});
await asyncCheck('single editor mount',async()=>assert.equal(await mountBdPkHeldPlanControls({root,client:mountedClient,actor,origin,isCurrent:()=>true}),false));
await asyncCheck('PK changes only wins and amounts, no activation button',async()=>{sharedBusy=false;const select=root.querySelector('select');select.value='pk';select.onchange();await new Promise(r=>setTimeout(r,20));assert.equal(root.querySelectorAll('input').length,21);assert.equal(root.querySelectorAll('input').filter(e=>e.attrs['aria-label']?.startsWith('Verified wins')).length,10);assert(!root.querySelectorAll('button').some(e=>/activate|pay now|publish/i.test(e.textContent)));assert(!sharedBusy);});
console.log('TOTAL',n);

const gateStage='https://supaxsiylqysvzutwjrw.supabase.co';
const stageSession=session({...claims,iss:gateStage+'/auth/v1'});
const gate=enabled=>({environment:'staging',enabled,activation_available:false,payable:false,waiting_tickets:0,offered_matches:0,active_matches:0});
let gateCalls=[],gateState=gate(true);
const stageGateClient={supabaseUrl:gateStage,auth:{getSession:async()=>({data:{session:stageSession}})},rpc(name,args){gateCalls.push([name,args]);return {setHeader:async(k,v)=>{assert.equal(v,'Bearer '+stageSession.access_token);if(name==='owner_hold_pk_global_random_gate_v1')gateState=gate(false);return {data:clone(gateState)};}}}};
const stageGateCall=createBdPkHeldRpc({client:stageGateClient,actor,origin:gateStage,isCurrent:()=>true});
await asyncCheck('Production cannot read or hold Stage Global PK',async()=>{const c=createBdPkHeldRpc({client,actor,origin,isCurrent:()=>true});const b=calls.length;await assert.rejects(c('owner_load_pk_global_random_gate_v1',{}));await assert.rejects(c('owner_hold_pk_global_random_gate_v1',{p_expected_enabled:true,p_enabled:false}));assert.equal(calls.length,b);});
await asyncCheck('Stage gate rejects ON and unexpected args without RPC',async()=>{await assert.rejects(stageGateCall('owner_hold_pk_global_random_gate_v1',{p_expected_enabled:false,p_enabled:true}));await assert.rejects(stageGateCall('owner_load_pk_global_random_gate_v1',{p_leak:true}));assert.equal(gateCalls.length,0);});
check('Stage gate rejects fake payoff or invalid counts',()=>{assert.throws(()=>verifyPkGlobalGate({...gate(true),payable:true}));assert.throws(()=>verifyPkGlobalGate({...gate(true),active_matches:-1}));assert.throws(()=>verifyPkGlobalGate({...gate(true),environment:'production'}));});
await asyncCheck('drain required, no OFF call when waiting',async()=>{await assert.rejects(holdDrainedPkGlobalGate({call:stageGateCall,before:{...gate(true),waiting_tickets:1},isCurrent:()=>true}));assert.equal(gateCalls.length,0);});
await asyncCheck('Stage OFF only fresh state and readback',async()=>{assert.equal((await holdDrainedPkGlobalGate({call:stageGateCall,before:gate(true),isCurrent:()=>true})).enabled,false);assert.deepEqual(gateCalls.map(c=>c[0]),['owner_load_pk_global_random_gate_v1','owner_hold_pk_global_random_gate_v1','owner_load_pk_global_random_gate_v1']);assert.deepEqual(gateCalls[1][1],{p_expected_enabled:true,p_enabled:false});});
await asyncCheck('stale snapshot does not write again',async()=>{await assert.rejects(holdDrainedPkGlobalGate({call:stageGateCall,before:gate(true),isCurrent:()=>true}));assert.equal(gateCalls.filter(c=>c[0]==='owner_hold_pk_global_random_gate_v1').length,1);});

await asyncCheck('Stage gate mount singleton, OFF state has no enable control',async()=>{
 const root2=new El('root',doc);gateState=gate(false);
 assert(await mountPkGlobalRandomGate({root:root2,client:stageGateClient,actor,origin:gateStage,isCurrent:()=>true}));
 assert.equal(await mountPkGlobalRandomGate({root:root2,client:stageGateClient,actor,origin:gateStage,isCurrent:()=>true}),false);
 assert(root2.querySelectorAll('button').find(e=>e.textContent==='Hold Global PK OFF').disabled);
 assert(!root2.querySelectorAll('button').some(e=>/activate|enable|pay/i.test(e.textContent)));
 const root3=new El('root',doc);assert.equal(await mountPkGlobalRandomGate({root:root3,client,actor,origin,isCurrent:()=>true}),false);assert.equal(root3.children.length,0);
});
