// CP Founder threshold plan only: no reward amounts, items, activation, public policy or settlement writes.
export const OWNER_APPROVED_RANK_THRESHOLDS=Object.freeze(Array.from({length:10},(_,i)=>String((i+1)*100000000)));
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const rev=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<9223372036854775807n;
export function validRankThresholds(rows){
 return Array.isArray(rows)&&rows.length>=1&&rows.length<=20&&rows.every((v,i)=>typeof v==='string'&&/^[1-9]\d{0,15}$/.test(v)&&BigInt(v)<=9000000000000000n&&(i===0||BigInt(v)>BigInt(rows[i-1])));
}
const programs=Object.freeze({room_weekly:'Room',family_monthly:'Family',agency_weekly:'Agency',wealth_weekly:'Sending',charm_weekly:'Receiving',lucky_weekly:'Lucky ranking (score only)',recharge_weekly:'Recharge ranking',games_weekly:'Game ranking (score only)',bd_weekly:'BD',pk_weekly:'PK'});
const modes=['daily','weekly','fifteen_days','monthly','custom'];
function exactDraft(r,{actor,lane,program}){
 if(!uuid(actor)||!['staging','production'].includes(lane)||r?.actor_id!==actor||r.environment!==lane||!Object.hasOwn(programs,program)||r.program!==program||!modes.includes(r.proposed_period_kind)||!Number.isInteger(r.proposed_winner_limit)||r.proposed_winner_limit<1||r.proposed_winner_limit>20||
 r.status!=='threshold_draft_only'||r.reward_decided!==false||r.activation_available!==false||!rev(r.revision)||!validRankThresholds(r.thresholds))throw Error('Exact Rank threshold draft unavailable');
 return r;
}
export function verifyRankThresholdState(r,context){
 exactDraft(r,context);
 if(typeof r.current_program_exists!=='boolean'||typeof r.current_program_active!=='boolean'||
 (r.current_program_exists?!modes.includes(r.current_period_kind):(r.current_program_active||r.current_period_kind!==null)))throw Error('Current rank program readback unverified');
 return r;
}
export function prepareRankThresholdSave(before,rows,winnerLimit,periodKind,reason,requestId){
 const v=rows.map(x=>String(x).trim());
 if(!validRankThresholds(v)||(!Number.isInteger(winnerLimit)||winnerLimit<1||winnerLimit>20||!modes.includes(periodKind))||(JSON.stringify(v)===JSON.stringify(before.thresholds)&&winnerLimit===before.proposed_winner_limit&&periodKind===before.proposed_period_kind)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||!uuid(requestId))throw Error('Enter increasing positive whole-Coin thresholds and an audit reason. A changed draft is required.');
 return {p_program:before.program,p_winner_limit:winnerLimit,p_period_kind:periodKind,p_expected_revision:before.revision,p_thresholds:v,p_reason:reason.trim(),p_request_id:requestId};
}
const stateSig=s=>JSON.stringify([s.revision,s.thresholds,s.proposed_period_kind,s.proposed_winner_limit,s.current_program_exists,s.current_program_active,s.current_period_kind]);
export function verifyRankThresholdSave(before,args,receipt,after){
 const ctx={actor:before.actor_id,lane:before.environment,program:before.program};exactDraft(receipt,ctx);verifyRankThresholdState(after,ctx);
 const next=(BigInt(before.revision)+1n).toString();
 if(receipt.proposed_winner_limit!==args.p_winner_limit||after.proposed_winner_limit!==args.p_winner_limit||receipt.proposed_period_kind!==args.p_period_kind||after.proposed_period_kind!==args.p_period_kind||receipt.request_id!==args.p_request_id||receipt.revision!==next||typeof receipt.idempotent!=='boolean'||after.revision!==next||
 JSON.stringify(receipt.thresholds)!==JSON.stringify(args.p_thresholds)||JSON.stringify(after.thresholds)!==JSON.stringify(args.p_thresholds)||
 before.current_program_exists!==after.current_program_exists||before.current_program_active!==after.current_program_active||before.current_period_kind!==after.current_period_kind)throw Error('rank draft save readback unverified or current policy changed');
 return after;
}
export async function renderRankThresholdDraftControls({root,call,actor,lane,program,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root.isConnected&&isCurrent();
 if(!alive()||!Object.hasOwn(programs,program))return false;
 const doc=root.ownerDocument,E=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const btn=(label,fn)=>{const x=E('button',label);x.type='button';x.onclick=()=>void fn();return x;};
 const host=E('section');host.dataset.rankThresholdDraft=program; const heading=programs[program]+' threshold-only setup';
 const status=E('p');status.setAttribute('role','status');root.append(host);
 let snapshot=null,working=false;
 const read=async()=>verifyRankThresholdState(await call('owner_load_rank_reward_threshold_draft_v1',{p_program:program}),{actor,lane,program});
 const render=s=>{
  host.replaceChildren(E('h5',heading),E('p','Founder-only draft. Rewards and reward assets are not decided. Nothing here is active or shown as a payout.'),E('p',s.current_program_exists?'Current rank program: '+s.current_period_kind+' · '+(s.current_program_active?'On':'Off')+' (not changed).':'Current rank canonical program is missing; this draft does not create or activate it.'),status);
  const table=E('div'),reason=E('input');reason.placeholder='Audit reason (5–250 characters)';reason.maxLength=250;host.append(table); const limit=E('input');limit.type='number';limit.min='1';limit.max='20';limit.value=String(s.proposed_winner_limit); const period=E('select');for(const m of modes){const o=E('option',m.replace('_',' '));o.value=m;period.append(o);}period.value=s.proposed_period_kind;const ll=E('label','Proposed winner count');ll.append(limit);const lp=E('label','Proposed period');lp.append(period); host.append(ll,lp); if(program==='agency_weekly')host.append(E('p','Existing rank 1–3 rewards remain unchanged; rank 4–10 amounts and items undecided.'));if(['lucky_weekly','games_weekly'].includes(program))host.append(E('p','Score threshold planning only. No game prize, wager, odds, or settlement control is provided here.'));if(program==='wealth_weekly')host.append(E('p','Separate ranking score setup; current individual Sender Cashback is unchanged.'));if(program==='recharge_weekly')host.append(E('p','Separate ranking score setup; current Monthly Recharge reward remains unchanged.'));
  let rows=s.thresholds.slice(),inputs=[];
  const paint=()=>{table.replaceChildren();inputs=[];rows.forEach((value,i)=>{const row=E('div'),label=E('label','Threshold '+String(i+1)+' (Coins)'),input=E('input');input.value=value;input.inputMode='numeric';input.setAttribute('aria-label','Coin threshold '+String(i+1));input.oninput=()=>{rows[i]=input.value;};label.append(input);row.append(label,btn('Remove',()=>{if(!alive()||!canAct()||working||rows.length<=1)return;rows.splice(i,1);paint();}));table.append(row);inputs.push(input);});};
  paint();
  host.append(btn('Add threshold',()=>{if(!alive()||!canAct()||working||rows.length>=20)return;rows.push('');paint();}),btn('Use approved 100M–1,000M setup in editor',()=>{if(!alive()||!canAct()||working)return;rows=OWNER_APPROVED_RANK_THRESHOLDS.slice();paint();status.textContent='Editor values only. Save explicitly to record a changed draft.';}),reason);
  const save=btn('Save threshold draft only',async()=>{
   if(!alive()||!canAct()||working||snapshot!==s)return;
   let args;try{args=prepareRankThresholdSave(s,inputs.map(x=>x.value),Number(limit.value),period.value,reason.value,requestId());}catch(e){status.textContent=e.message;return;}
   if(!confirmAction('Save Rank threshold-only draft? No active rewards, payouts, items, or current rank settings will change.'))return;
   working=true;lock(true);status.textContent='Verifying saved draft…';
   try{
    const fresh=await read();if(!alive()||stateSig(fresh)!==stateSig(s))throw Error('rank draft changed concurrently');
    const result=await call('owner_save_rank_reward_threshold_draft_v1',args),after=await read();
    if(!alive())return;snapshot=verifyRankThresholdSave(s,args,result,after);render(snapshot);status.textContent='Threshold-only draft saved. Rewards undecided; no activation.';
   }catch{if(alive()){snapshot=null;renderUnavailable();status.textContent='Outcome unverified. Reload before retrying.';}}
   finally{working=false;if(alive())lock(false);}
  });host.append(save);
 };
 const renderUnavailable=()=>host.replaceChildren(E('h5',heading),E('p','Exact saved draft unavailable. Current rank policy untouched.'),status,btn('Reload Rank threshold draft',async()=>{if(!alive()||!canAct()||working)return;working=true;lock(true);try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())status.textContent='Readback unavailable';}finally{working=false;if(alive())lock(false);}}));
 try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())renderUnavailable();}
 return alive();
}
