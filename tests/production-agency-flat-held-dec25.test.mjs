import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyAgencyFlatHeld,prepareAgencyFlatHeldSave,verifyAgencyFlatHeldWrite,agencyFlatExamples} from '../production-agency-flat-reward-held.mjs';
const actor='11111111-1111-4111-8111-111111111111',request='22222222-2222-4222-8222-222222222222',lane='production',targets=Array.from({length:10},(_,i)=>String((i+1)*100000000));
const threshold={actor_id:actor,environment:lane,program:'agency_weekly',revision:'1',thresholds:targets,current_program_exists:true,current_program_active:true,proposed_period_kind:'weekly'};
const ctx={actor,lane,threshold};
const initial={contract:'agency-flat-reward-plan-held-v1',actor_id:actor,environment:lane,program:'agency_weekly',revision:'1',threshold_revision:'1',latest_threshold_revision:'1',binding_current:true,period_hint:'weekly',planned_tracking_from:'2026-12-27T21:00:00Z',tracking_active:false,rate_bps:100,examples:agencyFlatExamples(targets,100),participation:'all_eligible_agencies',rank_limit:null,between_target_rule:null,above_maximum_rule:null,settlement_rule:null,status:'approved_plan_not_active',activation_available:false,payable:false,prior_fixed_top10_superseded:true,legacy_catalog_version:'1',legacy_catalog_active:true,legacy_catalog_rank_count:3,request_id:null,idempotent:false};
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
test('Production exact held read, ten 1% examples, no actual tracking/settlement',()=>{
 assert.deepEqual(verifyAgencyFlatHeld(initial,ctx),initial);
 assert.equal(initial.examples[0].reward_coins,'1000000');assert.equal(initial.examples[9].reward_coins,'10000000');
 for(const v of [{...initial,tracking_active:true},{...initial,payable:true},{...initial,activation_available:true},{...initial,planned_tracking_from:'2026-12-28T00:00:00Z'},{...initial,rank_limit:10},{...initial,between_target_rule:'invented'},{...initial,environment:'staging'},{...initial,legacy_catalog_active:false},{...initial,examples:initial.examples.slice(1)}, { ...initial,examples:initial.examples.map((x,i)=>i?x:{...x,reward_coins:'2'}) }])assert.throws(()=>verifyAgencyFlatHeld(v,ctx));
 assert.throws(()=>verifyAgencyFlatHeld(initial,{...ctx,lane:'staging'}));assert.throws(()=>verifyAgencyFlatHeld(initial,{...ctx,threshold:{...threshold,revision:'2'}}));
});
test('held save exact CAS, unchanged blocked, stale/legacy mismatch denied',()=>{
 assert.throws(()=>prepareAgencyFlatHeldSave(initial,ctx,'1','held reason',request));
 const args=prepareAgencyFlatHeldSave(initial,ctx,'2','held reason',request);
 assert.deepEqual(args,{p_expected_revision:'1',p_threshold_revision:'1',p_rate_bps:200,p_reason:'held reason',p_request_id:request});
 const next={...initial,revision:'2',rate_bps:200,request_id:request,examples:agencyFlatExamples(targets,200)};
 assert.deepEqual(verifyAgencyFlatHeldWrite(initial,args,next,next,ctx),next);
 for(const v of [{...next,request_id:actor},{...next,revision:'3'},{...next,legacy_catalog_version:'2'},{...next,idempotent:true}])assert.throws(()=>verifyAgencyFlatHeldWrite(initial,args,next,v,ctx));
});
test('separate Production module + exact Stage preserved, scoped real session wrapper and visible entry',()=>{
 const p=read('production-agency-flat-reward-held.mjs'),r=read('production-existing-rank-threshold-draft-controls.mjs'),t=read('production-existing-campaign-timing-controls.mjs'),app=read('app.js'),idx=read('index.html');
 assert.equal(hash(read('agency-flat-reward-held.mjs')),'0f37cb0382765234f2b8ce7d12d6ee5ba1b33cdd');
 assert.match(r,/const agencyFlat=lane==='production'&&program==='agency_weekly'/);
 assert.match(r,/production-agency-flat-reward-held\.mjs\?v=175451e893e2/);
 assert.match(r,/agencyFlat\?s\.proposed_winner_limit:Number\(limit\.value\)/);
 assert.match(t,/const strictFlat=\['owner_load_agency_flat_reward_plan_held_v1','owner_save_agency_flat_reward_plan_held_v1'\]\.includes\(name\)/);
 assert.match(t,/origin!=='https:\/\/zspcgyhchaqpiyujyxqp\.supabase\.co'/);
 assert.match(t,/!uuid\(j\.session_id\)/); assert.match(t,/await session\(strictFlat\)!==token/);
 assert.match(t,/production-existing-rank-threshold-draft-controls\.mjs\?v=e5c8a98d3eab/);
 assert.match(app,/Agency · flat held reward plan/);assert.match(app,/focusProgram:\(stageHeld\|\|prodExisting\)&&focus\?\.focusAgencyFlat===true/);
 assert.match(app,/production-existing-campaign-timing-controls\.mjs\?v=20261225-agency-family-held-b48a3c8290c7/);
 assert.ok(idx.includes('app.js?v=20261225-production-invite-recharge-held-'+hash(app).slice(0,12)));
 assert.ok(p.includes('Planned start: 28 Dec 2026, 00:00 Saudi time · tracking OFF'));
});
