import {agencyFlatExamples,agencyPercentToBps,verifyAgencyFlatHeld,prepareAgencyFlatHeldSave,verifyAgencyFlatHeldWrite,renderAgencyFlatRewardHeld} from '../agency-flat-reward-held.mjs';
import {renderRankThresholdDraftControls} from '../rank-threshold-draft-controls.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const actor='11111111-1111-1111-1111-111111111111',id='22222222-2222-2222-2222-222222222222',other='33333333-3333-3333-3333-333333333333',targets=Array.from({length:10},(_,i)=>String((i+1)*100000000));let n=0;
const eq=(x,y,msg)=>{n++;assert.deepEqual(x,y,msg)},bad=(f,re)=>{n++;assert.throws(f,re)};
const threshold=(lane,revision='1',rows=targets)=>({actor_id:actor,environment:lane,program:'agency_weekly',revision,thresholds:rows,proposed_period_kind:'weekly',current_program_exists:true,current_program_active:lane==='production'});
const receipt=(lane,{revision='1',thresholdRevision='1',latestRevision=thresholdRevision,bps=100,exampleTargets=targets,requestId=revision==='1'?null:id,idem=false}={})=>({contract:'agency-flat-reward-plan-held-v1',actor_id:actor,environment:lane,program:'agency_weekly',revision,threshold_revision:thresholdRevision,latest_threshold_revision:latestRevision,binding_current:thresholdRevision===latestRevision,period_hint:'weekly',rate_bps:bps,examples:agencyFlatExamples(exampleTargets,bps),participation:'all_eligible_agencies',rank_limit:null,between_target_rule:null,above_maximum_rule:null,settlement_rule:null,status:'approved_plan_not_active',activation_available:false,payable:false,prior_fixed_top10_superseded:true,legacy_catalog_version:'1',legacy_catalog_active:lane==='production',legacy_catalog_rank_count:3,request_id:requestId,idempotent:idem});
eq(agencyPercentToBps('1'),100);eq(agencyPercentToBps('1.25'),125);eq(agencyPercentToBps('0.01'),1);eq(agencyPercentToBps('100'),10000);for(const x of ['1.001','-1','0','100.01','1e1','Infinity',''])bad(()=>agencyPercentToBps(x),/percentage|0.01/);
eq(agencyFlatExamples(targets,100).map(x=>x.reward_coins),targets.map(x=>String(Number(x)/100)));bad(()=>agencyFlatExamples(['1',...targets.slice(1)],100),/exact Coin/);bad(()=>agencyFlatExamples(targets.slice(1),100),/ten/);
for(const lane of ['staging','production']){
 const ctx={actor,lane,threshold:threshold(lane)},r=receipt(lane);eq(verifyAgencyFlatHeld(r,ctx),r);
 for(const change of [{actor_id:other},{environment:lane==='staging'?'production':'staging'},{contract:'wrong'},{payable:true},{activation_available:true},{rank_limit:10},{participation:'top10'},{between_target_rule:'unknown'},{above_maximum_rule:'cap'},{settlement_rule:'instant'},{prior_fixed_top10_superseded:false},{legacy_catalog_active:lane!=='production'},{latest_threshold_revision:'2'},{binding_current:false},{rate_bps:0},{request_id:id},{examples:r.examples.map((x,i)=>i?x:{...x,reward_coins:'2'})},{extra:true}])bad(()=>verifyAgencyFlatHeld({...r,...change},ctx),/Agency|threshold/);
 const args=prepareAgencyFlatHeldSave(r,ctx,'1.25','synthetic review',id);eq(args,{p_expected_revision:'1',p_threshold_revision:'1',p_rate_bps:125,p_reason:'synthetic review',p_request_id:id});
 bad(()=>prepareAgencyFlatHeldSave(r,ctx,'1','synthetic review',id),/Change the rate/);
 const saved=receipt(lane,{revision:'2',bps:125});eq(verifyAgencyFlatHeldWrite(r,args,saved,saved,ctx),saved);
 bad(()=>verifyAgencyFlatHeldWrite(r,args,saved,{...saved,idempotent:true},ctx),/readback/);bad(()=>verifyAgencyFlatHeldWrite(r,args,{...saved,legacy_catalog_rank_count:10},saved,ctx),/legacy policy/);
 const changedTargets=targets.map(x=>String(Number(x)+1000000)),newCtx={actor,lane,threshold:threshold(lane,'2',changedTargets)},oldBound=receipt(lane,{latestRevision:'2'});
 eq(verifyAgencyFlatHeld(oldBound,newCtx).binding_current,false);eq(prepareAgencyFlatHeldSave(oldBound,newCtx,'1','rebind threshold',id).p_threshold_revision,'2');
 const rebound=receipt(lane,{revision:'2',thresholdRevision:'2',bps:100,exampleTargets:changedTargets});eq(verifyAgencyFlatHeldWrite(oldBound,prepareAgencyFlatHeldSave(oldBound,newCtx,'1','rebind threshold',id),rebound,rebound,newCtx),rebound);
}
class El{constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this.parent=null;this.textContent='';this.attrs={};this.disabled=false;}append(...xs){for(const x of xs){this.children.push(x);x.parent=this;}}replaceChildren(...xs){for(const x of this.children)x.parent=null;this.children=[];this.append(...xs);}setAttribute(k,v){this.attrs[k]=v;}get isConnected(){return this.tagName==='root'||Boolean(this.parent?.isConnected);}querySelector(sel){return walk(this).find(x=>sel==='[data-agency-flat-held]'&&Object.hasOwn(x.dataset,'agencyFlatHeld'))||null;}}
const walk=e=>[e,...e.children.flatMap(walk)],doc={createElement:t=>new El(t,doc)},tick=()=>new Promise(r=>setTimeout(r,0));
for(const lane of ['staging','production']){
 let current=true,canAct=false,confirm=true,reads=0,writes=0,locks=[],confirmed=0,snap=receipt(lane),failure=false;
 const root=new El('root',doc),call=async(name,args)=>{if(name==='owner_load_agency_flat_reward_plan_held_v1'){reads++;if(failure)return {...snap,payable:true};return snap;}if(name==='owner_save_agency_flat_reward_plan_held_v1'){writes++;eq(args.p_expected_revision,'1');eq(args.p_rate_bps,125);snap=receipt(lane,{revision:'2',bps:125});return snap;}throw Error('Unexpected RPC');};
 await renderAgencyFlatRewardHeld({root,call,actor,lane,threshold:threshold(lane),isCurrent:()=>current,canAct:()=>canAct,lock:x=>locks.push(x),confirmAction:()=>{confirmed++;return confirm;},requestId:()=>id});
 eq(reads,1,'initial held read during parent load');eq(writes,0);eq(locks,[],'initial read does not unlock parent');
 const find=(tag)=>walk(root).find(x=>x.tagName===tag),btn=text=>walk(root).find(x=>x.tagName==='button'&&x.textContent===text);
 eq(walk(root).filter(x=>x.tagName==='tr').length,11);const rateInput=find('input'),reason=find('textarea'),save=btn('Save held preview only');rateInput.value='1.25';reason.value='synthetic audit reason';
 save.onclick();await tick();eq(writes,0,'busy parent denies');
 canAct=true;confirm=false;save.onclick();await tick();eq(confirmed,1);eq(writes,0,'cancel no write');
 confirm=true;save.onclick();await tick();eq(writes,1,'one held save');eq(reads,3,'fresh pre/post');eq(locks,[true,false]);eq(walk(root).filter(x=>x.tagName==='tr').length,11);
 failure=true;btn('Reload verified held Agency plan').onclick();await tick();eq(find('fieldset').disabled,true);save.onclick();await tick();eq(writes,1,'invalid result no write');
 current=false;btn('Reload verified held Agency plan').onclick();await tick();eq(reads,4,'stale route no read');
}
console.log(JSON.stringify({assertions:n,result:'PASS exact Stage/Production held contract, actor/lane, no rank/cap/settlement, CAS, idempotence, deferred page, cancel and actual UI synthetic controls'}));


// Existing shared threshold editor mounts the sole held flat control, preserving legacy rank-count field.
for(const lane of ['staging','production']){
 let t={...threshold(lane),proposed_winner_limit:10,status:'threshold_draft_only',reward_decided:false,activation_available:false,current_period_kind:'weekly'};
 const root=new El('root',doc),calls=[];
 const call=async(name,args)=>{calls.push(name);if(name==='owner_load_rank_reward_threshold_draft_v1')return t;if(name==='owner_load_agency_flat_reward_plan_held_v1')return receipt(lane,{latestRevision:t.revision});if(name==='owner_save_rank_reward_threshold_draft_v1'){eq(args.p_winner_limit,10,'legacy winner untouched');eq(args.p_thresholds.length,10);eq(args.p_thresholds[0],'101000000');t={...t,revision:'2',thresholds:args.p_thresholds};return {...t,request_id:id,idempotent:false};}throw Error('Unexpected RPC: '+name);};
 await renderRankThresholdDraftControls({root,call,actor,lane,program:'agency_weekly',isCurrent:()=>true,canAct:()=>true,lock:()=>{},confirmAction:()=>true,requestId:()=>id});await tick();await tick();
 const find=(label)=>walk(root).find(x=>x.textContent===label),target=walk(root).find(x=>x.attrs['aria-label']==='Coin threshold 1'),reason=walk(root).find(x=>x.placeholder==='Audit reason (5–250 characters)');
 eq(Boolean(find('Proposed winner count')),false);eq(Boolean(find('Add threshold')),false);eq(Boolean(find('Remove')),false);eq(walk(root).filter(x=>Object.hasOwn(x.dataset,'agencyFlatHeld')).length,1);eq(calls.filter(x=>x==='owner_load_agency_flat_reward_plan_held_v1').length,1);
 target.value='101000000';reason.value='new target held';find('Save threshold draft only').onclick();await tick();await tick();
 eq(calls.filter(x=>x==='owner_save_rank_reward_threshold_draft_v1').length,1);eq(calls.filter(x=>x==='owner_save_agency_flat_reward_plan_held_v1').length,0);eq(walk(root).filter(x=>Object.hasOwn(x.dataset,'agencyFlatHeld')).length,1);eq(calls.filter(x=>x==='owner_load_agency_flat_reward_plan_held_v1').length,2);eq(Boolean(walk(root).find(x=>x.textContent?.includes('New threshold revision available.'))),true);
}
console.log(JSON.stringify({assertions:n,result:'PASS exact held Agency + existing threshold integration, single mount, preserved legacy winner count, revision rebind only'}));

const candidateSources=Object.fromEntries(['agency-flat-reward-held.mjs','rank-threshold-draft-controls.mjs','campaign-timing-controls.mjs','app.js','index.html','owner-withdrawal-route-readiness.mjs','owner-bdm-commission-draft.mjs','owner-stage-web-readiness.mjs','production-existing-campaign-timing-controls.mjs','production-existing-rank-threshold-draft-controls.mjs','production-existing-bd-pk-held-plan.mjs','production-existing-invite-qualification-draft.mjs'].map(p=>[p,fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')]));
import {createHash} from 'node:crypto';
const gitBlob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const terminal=candidateSources,src={...terminal};
const scopeManifest=JSON.parse(fs.readFileSync(new URL('../reviews/combined-owner-rewards-merchant-dec25/manifest.json',import.meta.url),'utf8'));
for(const h of [...scopeManifest.lane_scope_hunks].reverse()){eq(src['app.js'].split(h.after).length,2);src['app.js']=src['app.js'].replace(h.after,h.before);}
eq(gitBlob(src['app.js']),'6d65d44d233e81e67e1803668a8921e18b5efdff');
for(const h of [...scopeManifest.campaign_scope_hunks].reverse()){eq(src['campaign-timing-controls.mjs'].split(h.after).length,2);src['campaign-timing-controls.mjs']=src['campaign-timing-controls.mjs'].replace(h.after,h.before);}
eq(gitBlob(src['campaign-timing-controls.mjs']),'0bbbf247eac9b5957b5905774823b79fc14ff88c');
for(const h of [...scopeManifest.bdm_scope_hunks].reverse()){eq(src['owner-bdm-commission-draft.mjs'].split(h.after).length,2);src['owner-bdm-commission-draft.mjs']=src['owner-bdm-commission-draft.mjs'].replace(h.after,h.before);}
eq(gitBlob(src['owner-bdm-commission-draft.mjs']),'09813a2f7467de1bc189e7f4957b1566cb822983');
eq(terminal['index.html'].split(scopeManifest.lane_scope_index.new).length,2);src['index.html']=terminal['index.html'].replace(scopeManifest.lane_scope_index.new,scopeManifest.lane_scope_index.old);eq(gitBlob(src['index.html']),'6b65025a773bdd7645f7d115dd1fb02ab0916484');
eq(gitBlob(terminal['production-existing-rank-threshold-draft-controls.mjs']),'efd093c692cafca76fbd4e7ec7ac52b5b1f0d6a6');eq(gitBlob(terminal['production-existing-bd-pk-held-plan.mjs']),'882e1e6442a31886849aa5e59c1a20a7b10d6480');eq(gitBlob(terminal['production-existing-invite-qualification-draft.mjs']),'ea215fe4e6ff3da31f6f090bf70c7863533721b2');
const prodCampaign=terminal['production-existing-campaign-timing-controls.mjs'].replace('./production-existing-rank-threshold-draft-controls.mjs?v=efd093c692ca','./rank-threshold-draft-controls.mjs?v=20261224-stage-score-preview-efd093c692ca').replace('./production-existing-bd-pk-held-plan.mjs?v=882e1e6442a3','./owner-bd-pk-held-plan.mjs?v=20261224-production-pk-held-gate-882e1e6442a3');eq(gitBlob(prodCampaign),'837612c0e162d1f278ffbe10a75672568870243a');
eq(terminal['index.html'].includes('app.js?v=20261225-owner-lane-scope-held-'+gitBlob(terminal['app.js']).slice(0,12)),true);
const pin=(path,dependency)=>gitBlob(src[dependency]).slice(0,12);
eq(src['app.js'].includes('showAgencyTop10Admission'),false,'no superseded admission route');
eq((src['app.js'].match(/Agency · flat held reward plan/g)||[]).length,1);
eq(src['app.js'].includes("void go('banners',{focusAgencyFlat:true})"),true);
eq(src['campaign-timing-controls.mjs'].includes("data-rank-threshold-draft=\"agency_weekly\""),true);
eq(src['rank-threshold-draft-controls.mjs'].includes('agency-flat-reward-held.mjs?v='+pin('rank-threshold-draft-controls.mjs','agency-flat-reward-held.mjs')),true);
eq(src['campaign-timing-controls.mjs'].includes('rank-threshold-draft-controls.mjs?v=20261225-agency-flat-held-'+pin('campaign-timing-controls.mjs','rank-threshold-draft-controls.mjs')),true);
eq(src['app.js'].includes('campaign-timing-controls.mjs?v=20261225-agency-flat-held-'+pin('app.js','campaign-timing-controls.mjs')),true);
// Preserve the exact previous six-reward cache chain by reversing only the reviewed Merchant import hunk.
const oldMerchant='owner-withdrawal-route-readiness.mjs?v=20261222-withdrawal-readiness-f1f6d0026fca';
const currentMerchant='owner-withdrawal-route-readiness.mjs?v=20261225-merchant-opening-'+pin('app.js','owner-withdrawal-route-readiness.mjs');
eq(src['app.js'].split(currentMerchant).length,2);
const oldBdm='owner-bdm-commission-draft.mjs?v=20261224-bdm-review-06fbe92f27f0',currentBdm='owner-bdm-commission-draft.mjs?v=20261225-nonposting-registration-held-v1';
eq(gitBlob(src['owner-bdm-commission-draft.mjs']),'09813a2f7467de1bc189e7f4957b1566cb822983');
eq(src['app.js'].split(currentBdm).length,2);
const stageMount="</div>':''}`))return;wire();if(panelTarget.stage&&authority.is_founder===true){const sr=$('#content').ownerDocument.createElement('div');sr.id='stage-web-readiness';$('#content').append(sr);const sa=activeSessionUser,sb=bootRevision,so=panelTarget.url,sc=()=>sr.isConnected&&token===navigationRevision&&sb===bootRevision&&sa===activeSessionUser&&authority.is_founder===true&&panelTarget.stage&&panelTarget.url===so;import('./owner-stage-web-readiness.mjs?v=20261225-iphone-stage-held-c3135d7856fe').then(({mountStageWebReadiness,createStageWebStatusReader})=>{if(sc())mountStageWebReadiness(sr,{read:createStageWebStatusReader({client:supabase,origin:so,environment:'staging',actor:sa,isCurrent:sc}),isCurrent:sc});}).catch(()=>{if(sc())sr.textContent='Stage mobile web status unavailable. No admission or release confirmed.';});}const siteRoot=$('#public-site-visibility-settings');",priorStageMount="</div>':''}`))return;wire();const siteRoot=$('#public-site-visibility-settings');";
eq(gitBlob(src['owner-stage-web-readiness.mjs']),'c3135d7856fe994803d3568e7c4b1555905dbdf8');
eq(src['app.js'].split(stageMount).length,2);
const bdmApp=src['app.js'].replace(stageMount,priorStageMount);
eq(gitBlob(bdmApp),'78bf8a7187da42d8c8df4836ec4a6f4b07b42f17');
const merchantApp=bdmApp.replace(currentBdm,oldBdm);
eq(gitBlob(merchantApp),'6c9a72f01256097a6a7ca359b91d9ec145a25d1a');
const priorApp=merchantApp.replace(currentMerchant,oldMerchant);
eq(gitBlob(priorApp),'21e6467990a86c3c4216de4390fafda140099fa6');
const priorIndexToken='app.js?v=20261225-production-invite-recharge-held-'+gitBlob(priorApp).slice(0,12);
const merchantIndexToken='app.js?v=20261225-owner-reward-merchant-held-'+gitBlob(merchantApp).slice(0,12);
const bdmIndexToken='app.js?v=20261225-owner-reward-merchant-bdm-held-'+gitBlob(bdmApp).slice(0,12);
const terminalIndexToken='app.js?v=20261225-owner-reward-merchant-bdm-ios-stage-held-'+pin('index.html','app.js');
eq(src['index.html'].split(terminalIndexToken).length,2);
const bdmIndex=src['index.html'].replace(terminalIndexToken,bdmIndexToken);
eq(gitBlob(bdmIndex),'0fb632199ee6dddf31ed234ff13dad5409f91cd6');
eq(bdmIndex.includes(bdmIndexToken),true);
const merchantIndex=bdmIndex.replace(bdmIndexToken,merchantIndexToken);
eq(gitBlob(merchantIndex),'dde32c1f2676b340f0715d5f996b04faca58af41');
eq(merchantIndex.includes(merchantIndexToken),true);
const priorIndex=merchantIndex.replace(merchantIndexToken,priorIndexToken);
eq(gitBlob(priorIndex),'c374b6297c330440e7c3b730945a16960dfb94e7');
eq(priorIndex.includes(priorIndexToken),true);
eq(src['index.html'].includes(terminalIndexToken),true);
eq(src['index.html'].includes(priorIndexToken),false);
eq(/owner_admit_|settle_agency_week|run_agency_weekly|wallet_entries/.test(src['agency-flat-reward-held.mjs']),false);
console.log(JSON.stringify({assertions:n,result:'PASS exact held Agency source route and content-addressed import chain'}));
