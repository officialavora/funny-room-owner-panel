import {test} from 'node:test';import assert from 'node:assert/strict';
import {createJanuaryScheduleController,verifyJanuaryPreview,verifyJanuaryReceipt} from './owner-monthly-recharge-january-schedule.mjs';
const actor='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002',sid='00000000-0000-0000-0000-000000000003';
const stage='https://supaxsiylqysvzutwjrw.supabase.co',prod='https://zspcgyhchaqpiyujyxqp.supabase.co';
const DEC='2026-11-30T21:00:00Z',JAN='2026-12-31T21:00:00Z',FEB='2027-01-31T21:00:00Z';
const usd=[100,200,300,500,1000,2000,3000,5000,7000,10000];
const make=(origin=stage)=>{
 let live=true,now=Date.parse('2026-12-25T15:35:00Z'),environment=origin===stage?'staging':'production',sessionActor=actor,issuer=origin+'/auth/v1',authrole='authenticated',anon=false,bad=false,hash='x',calls=[],state={actor_id:actor,environment,enabled:true,control_revision:'1',effective_from:DEC,legacy_resumes_on_pause:false},draft={actor_id:actor,environment,revision:'1',state:'unpublished_draft',activate_available:false,effective_from:null,tiers:usd.map(x=>({threshold_usd_cents:String(x*100),target_coins:String(x*10000)}))},receipt={actor_id:actor,environment,state:'scheduled',policy_revision:'1',period_start:JAN,period_end:FEB};
 const token=()=>['x',Buffer.from(JSON.stringify({iss:issuer,sub:sessionActor,role:authrole,is_anonymous:anon,session_id:sid})).toString('base64url'),hash].join('.');
 const client={supabaseUrl:origin,auth:{getSession:async()=>({data:{session:{user:{id:sessionActor},access_token:token()}}})},rpc:(name,args)=>({setHeader:async(k,v)=>{calls.push({name,args,k,v});if(name==='owner_schedule_monthly_recharge_fixed_v1'&&bad) return {error:{message:'ambiguous'}};return {data: name.includes('_state_')?structuredClone(state):name.includes('_draft_')?structuredClone(draft):structuredClone(receipt)}}})};
 const ctl=createJanuaryScheduleController({client,actor,origin,isCurrent:()=>live,now:()=>now});
 return {ctl,calls,state,draft,receipt,client,token,change:{live:x=>live=x,now:x=>now=Date.parse(x),actor:x=>sessionActor=x,issuer:x=>issuer=x,role:x=>authrole=x,anon:x=>anon=x,bad:x=>bad=x,hash:x=>hash=x}};
};
const schedule=f=>f.calls.filter(x=>x.name==='owner_schedule_monthly_recharge_fixed_v1');
for(const o of [stage,prod])test('exact unchanged preview/one confirmed RPC/readback '+o,async()=>{
 const f=make(o),p=await f.ctl.read();assert.equal(schedule(f).length,0);assert.deepEqual(p.tiers[0],{usd:100,coins:1000000});assert.deepEqual(p.tiers[9],{usd:10000,coins:100000000});
 const r=await f.ctl.schedule(p,true);assert.equal(r.state,'scheduled');assert.equal(schedule(f).length,1);assert.deepEqual(schedule(f)[0].args,{p_expected_revision:1,p_period_start:JAN,p_reason:'Approved automatic monthly rollover; pin unchanged revision 1 ahead of Riyadh January boundary'});
 assert.ok(f.calls.every(c=>c.k==='Authorization'&&c.v==='Bearer '+f.token()));await assert.rejects(f.ctl.schedule(p,true));assert.equal(schedule(f).length,1);assert.equal(f.ctl.isLocked(),true);
});
test('already scheduled accepted without retry',async()=>{const f=make();f.receipt.state='already_scheduled';assert.equal((await f.ctl.schedule(await f.ctl.read(),true)).state,'already_scheduled');assert.equal(schedule(f).length,1)});
test('explicit confirmation required',async()=>{const f=make();await assert.rejects(f.ctl.schedule(await f.ctl.read(),false));assert.equal(schedule(f).length,0)});
for(const [name,change] of [['revision',f=>f.draft.revision='2'],['draft tier',f=>f.draft.tiers[0].target_coins='1000001'],['disabled',f=>f.state.enabled=false],['state control revision',f=>f.state.control_revision='2'],['legacy',f=>f.state.legacy_resumes_on_pause=true],['actor',f=>f.draft.actor_id=other],['lane',f=>f.draft.environment='production'],['issuer',f=>f.change.issuer(prod+'/auth/v1')],['session user',f=>f.change.actor(other)],['anonymous',f=>f.change.anon(true)],['role',f=>f.change.role('service_role')],['navigation',f=>f.change.live(false)],['boundary',f=>f.change.now(JAN)]])test('deny '+name,async()=>{const f=make();change(f);await assert.rejects(f.ctl.read());assert.equal(schedule(f).length,0)});
test('stale revision after preview',async()=>{const f=make(),p=await f.ctl.read();f.draft.revision='2';await assert.rejects(f.ctl.schedule(p,true));assert.equal(schedule(f).length,0)});
test('ambiguous response remains locked',async()=>{const f=make(),p=await f.ctl.read();f.change.bad(true);await assert.rejects(f.ctl.schedule(p,true));assert.equal(f.ctl.isLocked(),true);await assert.rejects(f.ctl.schedule(p,true));assert.equal(schedule(f).length,1)});
test('mismatched receipt locks',async()=>{const f=make(),p=await f.ctl.read();f.receipt.period_end='2027-02-01T00:00:00Z';await assert.rejects(f.ctl.schedule(p,true));assert.equal(f.ctl.isLocked(),true);assert.equal(schedule(f).length,1)});
test('duplicate clicks single call',async()=>{const f=make(),p=await f.ctl.read();const first=f.ctl.schedule(p,true),second=f.ctl.schedule(p,true);await assert.rejects(second);assert.equal((await first).state,'scheduled');assert.equal(schedule(f).length,1)});
