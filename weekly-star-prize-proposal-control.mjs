import {validStarLadder} from './weekly-star-threshold-contract.mjs';
const keys=['schema','environment','state','proposal_revision','threshold_revision','bound_threshold_revision','reward_basis_points','score_unit','scope','rank_count','prizes','maximum_proposed_per_gift_coins','award_rule','lower_target_fallback_decided','current_draft_gift_count','next_draft_gift_count','selected_gifts_verified','activation_available','published','payable','posted'];
const exact=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===k.length&&k.every(v=>Object.hasOwn(r,v));
const rev=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<9223372036854775807n;
const uint=(v,max)=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=max;
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
const bps=v=>Number.isInteger(v)&&v>=1&&v<=10000;
const signature=r=>JSON.stringify(keys.map(k=>r[k]));
export function verifyWeeklyStarPrizeProposal(r,{threshold,lane}){
 if(!['production','staging'].includes(lane)||!threshold||threshold.environment!==lane||!validStarLadder(threshold.template_rank_limit,threshold.template_thresholds)||!exact(r,keys)||r.schema!==1||r.environment!==lane||!['held_prize_proposal','threshold_changed_rebind_required'].includes(r.state)||!rev(r.proposal_revision)||!rev(r.bound_threshold_revision)||!rev(r.threshold_revision)||r.threshold_revision!==threshold.revision||BigInt(r.bound_threshold_revision)>BigInt(r.threshold_revision)||r.rank_count!==threshold.template_rank_limit||r.current_draft_gift_count!==threshold.current_gifts.length||r.next_draft_gift_count!==threshold.next_gifts.length||!bps(r.reward_basis_points)||r.score_unit!=='original_eligible_received_gift_coins'||r.scope!=='independent_per_designated_gift'||r.award_rule!=='at_most_one_rank_target_reward_per_gift'||['lower_target_fallback_decided','selected_gifts_verified','activation_available','published','payable','posted'].some(k=>r[k]!==false)||!Array.isArray(r.prizes)||!uint(r.maximum_proposed_per_gift_coins,20000000000n))throw Error('Exact held Weekly Star prize proposal unavailable');
 if(r.state==='threshold_changed_rebind_required'){if(r.prizes.length||r.maximum_proposed_per_gift_coins!=='0')throw Error('Stale proposal contains prize rows');return r;}
 if(r.bound_threshold_revision!==r.threshold_revision||r.prizes.length!==r.rank_count)throw Error('Held proposal threshold mismatch');
 let sum=0n;
 for(const [i,x] of r.prizes.entries()){
  const target=threshold.template_thresholds[r.rank_count-i-1],coins=BigInt(target)*BigInt(r.reward_basis_points)/10000n;
  if(!exact(x,['rank','target_coins','proposed_coins'])||x.rank!==i+1||x.target_coins!==target||!uint(x.proposed_coins,1000000000n)||BigInt(x.proposed_coins)!==coins||coins<=0n)throw Error('Exact held prize calculation unavailable');
  sum+=coins;
 }
 if(BigInt(r.maximum_proposed_per_gift_coins)!==sum)throw Error('Proposal aggregate mismatch');return r;
}
export function prepareWeeklyStarPrizeSave(before,{threshold,lane},basis,reason,requestId){
 verifyWeeklyStarPrizeProposal(before,{threshold,lane});
 if(!bps(basis)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||!uuid(requestId)||before.state==='held_prize_proposal'&&basis===before.reward_basis_points||threshold.template_thresholds.some(t=>{const x=BigInt(t)*BigInt(basis)/10000n;return x<1n||x>1000000000n;}))throw Error('Enter changed or rebind-required rate, bounded positive Coin prizes and audit reason.');
 return {p_expected_revision:before.proposal_revision,p_expected_threshold_revision:threshold.revision,p_basis_points:basis,p_reason:reason.trim(),p_request_id:requestId};
}
export function verifyWeeklyStarPrizeSave(before,args,receipt,after,context){
 verifyWeeklyStarPrizeProposal(receipt,context);verifyWeeklyStarPrizeProposal(after,context);
 if(receipt.state!=='held_prize_proposal'||receipt.proposal_revision!==(BigInt(before.proposal_revision)+1n).toString()||receipt.bound_threshold_revision!==args.p_expected_threshold_revision||receipt.reward_basis_points!==args.p_basis_points||signature(receipt)!==signature(after))throw Error('Exact held prize save readback unavailable');
 return after;
}
export function mountWeeklyStarPrizeProposal({d,lane,actor,getThreshold,onChange,confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>globalThis.crypto.randomUUID()}){
 const E=d.E,section=E('section'),body=E('div'),status=E('p'),rate=E('input'),reason=E('textarea'),save=d.button('Save held prize proposal only',()=>void write()),reload=d.button('Reload prize proposal',()=>void load());section.className='card section';section.dataset.weeklyStarPrizeProposal='';status.setAttribute('role','status');rate.inputMode='numeric';rate.setAttribute('aria-label','Proposed rate in basis points');reason.maxLength=250;reason.setAttribute('aria-label','Prize proposal audit reason');let saved=null,working=false;
 const live=()=>d.current()&&d.actor===actor&&section.isConnected;
 const snapshot=()=>getThreshold();
 function lock(){const blocked=d.busy||working||!saved||!snapshot()||!live();rate.disabled=reason.disabled=save.disabled=blocked;reload.disabled=d.busy||working||!snapshot()||!live();}
 function busy(v){working=v;lock();onChange();}
 function clear(){saved=null;body.replaceChildren();status.textContent='Load verified held prize proposal after saved thresholds.';lock();}
 function show(r,t){saved=r;rate.value=String(r.reward_basis_points);reason.value='';body.replaceChildren();status.textContent=r.state==='held_prize_proposal'?'Verified held proposal · revision '+r.proposal_revision:'Saved threshold revision changed. Rebind explicitly before viewing proposed prizes.';
 if(r.state==='held_prize_proposal'){const table=E('table'),head=E('thead'),hr=E('tr'),tbody=E('tbody');['Rank','Target Coins','Proposed Coins'].forEach(x=>hr.append(E('th',x)));head.append(hr);table.append(head,tbody);for(const p of r.prizes){const tr=E('tr');[String(p.rank),BigInt(p.target_coins).toLocaleString('en-IN'),BigInt(p.proposed_coins).toLocaleString('en-IN')].forEach(x=>tr.append(E('td',x)));tbody.append(tr);}body.append(E('p','Proposed rate '+(r.reward_basis_points/100)+'% · maximum total per independently qualified gift '+BigInt(r.maximum_proposed_per_gift_coins).toLocaleString('en-IN')+' Coins.'),table);}body.append(E('p','Current draft gifts: '+r.current_draft_gift_count+' · next draft gifts: '+r.next_draft_gift_count+'. No gift selection is verified or activated by this proposal.'));lock();}
 async function load(){if(!live()||d.busy||working||!snapshot())return;const t=snapshot();clear();busy(true);try{const r=await d.run('owner_load_weekly_star_prize_proposal_v1');if(!live()||snapshot()!==t)return;show(verifyWeeklyStarPrizeProposal(r,{threshold:t,lane}),t);}catch{if(live())status.textContent='Verified prize proposal unavailable. No changes made.';}finally{busy(false);}}
 async function write(){if(!live()||d.busy||working||!saved||!snapshot())return;const before=saved,t=snapshot();let args;try{if(!/^[1-9][0-9]{0,4}$/.test(rate.value.trim()))throw Error('Enter whole basis points.');args=prepareWeeklyStarPrizeSave(before,{threshold:t,lane},Number(rate.value.trim()),reason.value,requestId());}catch(e){status.textContent=e.message;return;}
 if(!confirmAction('Save or rebind this held prize proposal? No gift, threshold, active reward, balance or payout will change.'))return;
 if(!live()||snapshot()!==t)return;busy(true);try{const fresh=verifyWeeklyStarPrizeProposal(await d.run('owner_load_weekly_star_prize_proposal_v1'),{threshold:t,lane});if(!live()||snapshot()!==t||signature(fresh)!==signature(before))throw Error('Proposal changed');const receipt=await d.run('owner_save_weekly_star_prize_proposal_v1',args,true);if(!live()||snapshot()!==t||!receipt)throw Error('Outcome unverified');const after=await d.run('owner_load_weekly_star_prize_proposal_v1');if(!live()||snapshot()!==t)return;show(verifyWeeklyStarPrizeSave(before,args,receipt,after,{threshold:t,lane}),t);status.textContent='Held prize proposal saved and verified. No reward issued.';}catch{if(live()){clear();status.textContent='Outcome unverified. Reload before editing again.';}}finally{busy(false);}}
 section.append(E('h4','Weekly Star · held prize proposal'),E('p','Weekly receiving score per independently designated gift. One rank-target award at most; no stacking or fallback rule decided. This is a proposed template, not an active reward, payout, or verified gift selection.'),reload,status,body,d.field('Rate: basis points (100 = 1%)',rate),d.field('Audit reason',reason),save);d.shell.append(section);clear();
 return {reload:load,invalidate:clear,lock,isWorking:()=>working};
}
