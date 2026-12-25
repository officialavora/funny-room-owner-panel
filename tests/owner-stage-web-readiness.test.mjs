import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseStageWebReadiness,createStageWebStatusReader} from '../owner-stage-web-readiness.mjs';
const now=Date.now(),base={schema:1,environment:'staging',gate:{enabled:false,effective:false,revision:'1',expires_at:null},cohort:[],max_enabled_cohort:1,max_gate_minutes:60,max_cohort_hours:24,scope:'member-room-discovery-only'};
const actor='00000000-0000-4000-8000-000000000001',sid='00000000-0000-4000-8000-000000000002',origin='https://supaxsiylqysvzutwjrw.supabase.co';
test('held Stage exact status and fail-closed cohort',()=>{
 assert.equal(parseStageWebReadiness(base,now).effective,false);
 for(const bad of [{environment:'production'},{max_enabled_cohort:2},{scope:'wallet'},{gate:{...base.gate,effective:true}},{gate:{...base.gate,revision:1}},{gate:{...base.gate,expires_at:new Date(now+10000).toISOString()}},{cohort:[{}]}])assert.equal(parseStageWebReadiness({...base,...bad},now),null);
 const c={public_id:'123',enabled:true,eligible:true,cohort_effective:true,revision:'1',expires_at:new Date(now+600000).toISOString(),approved_at:new Date(now-1000).toISOString(),approval_ref:actor},g={enabled:true,effective:true,revision:'2',expires_at:new Date(now+10000).toISOString()};
 assert.equal(parseStageWebReadiness({...base,gate:g,cohort:[c]},now).effective,true);
 for(const bad of [{gate:g,cohort:[]},{gate:g,cohort:[c,{...c,public_id:'124'}]},{cohort:[c,c]},{cohort:[{...c,eligible:false}]},{cohort:[{...c,expires_at:new Date(now-1).toISOString()}]}])assert.equal(parseStageWebReadiness({...base,...bad},now),null);
});
const sess=(claims={})=>({user:{id:actor},access_token:'fixture.'+Buffer.from(JSON.stringify({sub:actor,iss:origin+'/auth/v1',role:'authenticated',is_anonymous:false,session_id:sid,exp:Math.floor(Date.now()/1000)+600,...claims})).toString('base64url')+'.fixture'});
const mock=(sessions=[sess(),sess()])=>{let n=0,calls=[];return {calls,auth:{getSession:async()=>({data:{session:sessions[Math.min(n++,sessions.length-1)]}})},rpc(name,args){calls.push({name,args});return {setHeader(k,v){assert.equal(k,'Authorization');assert.match(v,/^Bearer fixture\./);return this;},abortSignal(){return this;},then(resolve){return Promise.resolve({data:base}).then(resolve);}};}};};
test('only exact Stage authenticated same session read, no mutation or Prod call',async()=>{
 let client=mock(),current=true;
 const reader=createStageWebStatusReader({client,origin,environment:'staging',actor,isCurrent:()=>current});
 assert.equal((await reader()).effective,false);assert.deepEqual(client.calls,[{name:'owner_stage_web_status_v1',args:{}}]);
 current=false;await assert.rejects(reader(),/page changed/);assert.equal(client.calls.length,1);
 for(const c of [{iss:'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'},{is_anonymous:true},{role:'service_role'},{session_id:null},{exp:0}]){client=mock([sess(c)]);await assert.rejects(createStageWebStatusReader({client,origin,environment:'staging',actor,isCurrent:()=>true})(),/session not verified/);assert.equal(client.calls.length,0);}
 client=mock([sess(),sess({session_id:actor})]);await assert.rejects(createStageWebStatusReader({client,origin,environment:'staging',actor,isCurrent:()=>true})(),/status not verified/);assert.equal(client.calls.length,1);
 client=mock();assert.throws(()=>createStageWebStatusReader({client,origin:'https://zspcgyhchaqpiyujyxqp.supabase.co',environment:'production',actor,isCurrent:()=>true}),/Exact Stage Founder/);assert.equal(client.calls.length,0);
 const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8'),source=fs.readFileSync(new URL('../owner-stage-web-readiness.mjs',import.meta.url),'utf8');
 assert.match(app,/if\(panelTarget.stage&&authority.is_founder===true\)\{const sr=\$\('#content'\)/);
 assert.match(app,/owner-stage-web-readiness\.mjs\?v=20261225-iphone-stage-held-c3135d7856fe/);
 assert.doesNotMatch(source,/owner_stage_web_set_(gate|cohort)_v1|read_my_stage_web_member_admission_v1/);
});
