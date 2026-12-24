import test from 'node:test';import assert from 'node:assert/strict';
import {verifyWeeklyStarPrizeProposal,prepareWeeklyStarPrizeSave,verifyWeeklyStarPrizeSave,mountWeeklyStarPrizeProposal} from '../weekly-star-prize-proposal-control.mjs';
const t={environment:'staging',revision:'2',template_rank_limit:10,template_thresholds:Array.from({length:10},(_,i)=>String((i+1)*100000000)),current_gifts:[{},{},{},{}],next_gifts:[]},ctx={threshold:t,lane:'staging'};
const p={schema:1,environment:'staging',state:'held_prize_proposal',proposal_revision:'1',threshold_revision:'2',bound_threshold_revision:'2',reward_basis_points:100,score_unit:'original_eligible_received_gift_coins',scope:'independent_per_designated_gift',rank_count:10,prizes:t.template_thresholds.slice().reverse().map((target,i)=>({rank:i+1,target_coins:target,proposed_coins:String(BigInt(target)/100n)})),maximum_proposed_per_gift_coins:'55000000',award_rule:'at_most_one_rank_target_reward_per_gift',lower_target_fallback_decided:false,current_draft_gift_count:4,next_draft_gift_count:0,selected_gifts_verified:false,activation_available:false,published:false,payable:false,posted:false};
const id='11111111-1111-4111-8111-111111111111';
test('exact held prizes and reject identity, activated, selected, stale or mismatched receipt',()=>{
 assert.equal(verifyWeeklyStarPrizeProposal(p,ctx),p);
 for(const mutate of [x=>x.payable=true,x=>x.published=true,x=>x.activation_available=true,x=>x.selected_gifts_verified=true,x=>x.prizes[0].proposed_coins='10000001',x=>x.prizes[0].target_coins='100000000',x=>x.prizes[0].gift_id='x',x=>x.current_draft_gift_count=0,x=>x.threshold_revision='3']){const x=structuredClone(p);mutate(x);assert.throws(()=>verifyWeeklyStarPrizeProposal(x,ctx));}
});
test('rebind same rate only when stale, validate CAS and exact readback',()=>{
 const stale={...p,state:'threshold_changed_rebind_required',bound_threshold_revision:'1',prizes:[],maximum_proposed_per_gift_coins:'0'};
 const args=prepareWeeklyStarPrizeSave(stale,ctx,100,'rebind saved thresholds',id);
 assert.deepEqual(args,{p_expected_revision:'1',p_expected_threshold_revision:'2',p_basis_points:100,p_reason:'rebind saved thresholds',p_request_id:id});
 const changed={...p,proposal_revision:'2'};assert.equal(verifyWeeklyStarPrizeSave(stale,args,changed,changed,ctx),changed);
 assert.throws(()=>prepareWeeklyStarPrizeSave(p,ctx,100,'unchanged',id));assert.throws(()=>verifyWeeklyStarPrizeSave(stale,args,changed,p,ctx));
});
class El{constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.isConnected=true;this.value='';}append(...xs){this.children.push(...xs);}replaceChildren(...xs){this.children=xs;}setAttribute(){}}
const flat=x=>[x,...x.children.flatMap(flat)];
test('existing dialog mounts only held editor, read is explicit and no new gift or activation operation',async()=>{
 const calls=[],shell=new El('main'),d={E:(tag,text)=>new El(tag,text),shell,actor:id,busy:false,current:()=>true,button:(label,fn)=>Object.assign(new El('button',label),{onclick:fn}),field:(label,input)=>{const el=new El('label',label);el.append(input);return el;},run:async(name,args)=>{calls.push([name,args]);return p;}};
 const ui=mountWeeklyStarPrizeProposal({d,lane:'staging',actor:id,getThreshold:()=>t,onChange:()=>{},confirmAction:()=>false});
 assert.equal(calls.length,0);await ui.reload();assert.deepEqual(calls,[['owner_load_weekly_star_prize_proposal_v1',undefined]]);
 assert.equal(flat(shell).filter(x=>x.tag==='table').length,1);assert.equal(flat(shell).filter(x=>x.tag==='button').length,2);assert.ok(flat(shell).some(x=>x.textContent.includes('10,00,000')));
 ui.invalidate();assert.equal(flat(shell).filter(x=>x.tag==='table').length,0);
});
