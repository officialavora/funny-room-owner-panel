import test from 'node:test';import assert from 'node:assert/strict';
import {verifyRankGiftScorePreview,readRankGiftScorePreview,renderRankThresholdDraftControls,OWNER_APPROVED_RANK_THRESHOLDS} from '../rank-threshold-draft-controls.mjs';
const actor='11111111-1111-4111-8111-111111111111';
const draft={actor_id:actor,environment:'staging',program:'wealth_weekly',revision:'1',proposed_period_kind:'weekly',proposed_winner_limit:10,thresholds:[...OWNER_APPROVED_RANK_THRESHOLDS],status:'threshold_draft_only',reward_decided:false,activation_available:false,current_program_exists:false,current_program_active:false,current_period_kind:null};
const w=(starts_at,ends_at,rows=[])=>({starts_at,ends_at,rows});
const row={rank:1,score:'120000000',threshold_bands_reached:1};
const observed='2026-12-27T21:00:00+00:00';
const data={kind:'wealth',status:'score_preview_only',published:false,reward_decided:false,activation_available:false,score_unit:'original_gift_coins',observed_at:observed,draft_revision:'1',winner_limit:10,thresholds:[...draft.thresholds],current_display_utc:w('2026-12-21T00:00:00Z','2026-12-28T00:00:00Z'),riyadh_score_preview:w('2026-12-27T21:00:00Z','2027-01-03T21:00:00Z',[row]),riyadh_verified_eligibility_preview:w('2026-12-27T21:00:00Z','2027-01-03T21:00:00Z',[row]),riyadh_source_event_count:1,riyadh_verified_event_count:1};
const ctx={lane:'staging',program:'wealth_weekly',draft,now:Date.parse(observed)};
test('server observed Riyadh Monday boundary; distinct UTC week and strict evidence',()=>assert.equal(verifyRankGiftScorePreview(data,ctx),data));
test('reject malformed, identifiers, activation flags, stale, incompatible unit and changed saved revision',()=>{
 for(const mutate of [
 x=>x.published=true,x=>x.reward_decided=true,x=>x.activation_available=true,x=>x.kind='charm',x=>x.actor_id='x',x=>x.riyadh_score_preview.rows[0].uid='x',x=>x.riyadh_score_preview.rows[0].threshold_bands_reached=10,x=>x.riyadh_verified_event_count=2,x=>x.riyadh_score_preview.starts_at='2026-12-28T00:00:00Z',x=>x.riyadh_source_event_count=0,x=>x.thresholds[0]='1',x=>x.draft_revision='2',x=>x.observed_at='2026-12-28T00:00:00Z',x=>x.riyadh_score_preview.rows[0].score='0',x=>x.score_unit='game_count'
 ]){const x=structuredClone(data);mutate(x);assert.throws(()=>verifyRankGiftScorePreview(x,ctx));}
});
test('read invokes only exact current server RPC; no arbitrary date; no unsupported / Prod / stale call',async()=>{
 const args=[],call=async(...x)=>{args.push(x);return data;};const c={call,lane:ctx.lane,program:ctx.program,draft,isCurrent:()=>true,now:()=>ctx.now};
 await readRankGiftScorePreview(c);
 assert.deepEqual(args,[['owner_preview_rank_gift_score_held_v1',{p_category:'wealth'}]]);
 for(const bad of [{lane:'production'},{program:'pk_weekly'},{isCurrent:()=>false},{draft:{...draft,proposed_period_kind:'monthly'}}])await assert.rejects(readRankGiftScorePreview({...c,...bad}));
 assert.equal(args.length,1);
 let live=true;await assert.rejects(readRankGiftScorePreview({...c,call:async()=>{live=false;return data;},isCurrent:()=>live}));
});
class E{constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this.isConnected=true;this.textContent='';} append(...x){this.children.push(...x);} replaceChildren(...x){this.children=x;} setAttribute(){} }
const doc={createElement(t){return new E(t,doc);}};
const flatten=n=>[n,...n.children.flatMap(flatten)];
test('only Stage Sending and Receiving render extra read-only control, no eager preview or new save',async()=>{
 for(const [lane,program,expected] of [['staging','wealth_weekly',true],['staging','charm_weekly',true],['staging','games_weekly',false],['production','wealth_weekly',false],['production','charm_weekly',false]]){
 const root=new E('main',doc),calls=[];await renderRankThresholdDraftControls({root,call:async(...q)=>{calls.push(q);return {...draft,environment:lane,program};},actor,lane,program,isCurrent:()=>true,canAct:()=>true,lock:()=>{},confirmAction:()=>false,requestId:()=>actor});
 assert.equal(flatten(root).some(x=>x.dataset.rankGiftScorePreview===program),expected);
 assert.equal(flatten(root).filter(x=>x.textContent==='Preview current weekly scores (read only)').length,expected?1:0);
 assert.deepEqual(calls,[['owner_load_rank_reward_threshold_draft_v1',{p_program:program}]]);
 }
});
