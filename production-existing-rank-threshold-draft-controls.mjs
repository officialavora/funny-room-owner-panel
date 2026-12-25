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

const previewPrograms=Object.freeze({wealth_weekly:'wealth',charm_weekly:'charm'});
const keys=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===allowed.length&&allowed.every(k=>Object.hasOwn(v,k));
const uintScore=v=>typeof v==='string'&&/^[1-9][0-9]{0,39}$/.test(v);
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v));
const winKeys=['starts_at','ends_at','rows'];
const previewKeys=['kind','status','published','reward_decided','activation_available','score_unit','observed_at','draft_revision','winner_limit','thresholds','current_display_utc','riyadh_score_preview','riyadh_verified_eligibility_preview','riyadh_source_event_count','riyadh_verified_event_count'];
const mondayStart=(ms,offset)=>{const d=new Date(ms+offset);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.getTime()-offset;};
export function verifyRankGiftScorePreview(r,{lane,program,draft,now=Date.now()}){
 const kind=previewPrograms[program],ms=Date.parse(r?.observed_at),fail=()=>{throw Error('Exact current Stage score preview unavailable');};
 if(lane!=='staging'||!kind||draft?.program!==program||draft.proposed_period_kind!=='weekly'||!keys(r,previewKeys)||r.kind!==kind||r.status!=='score_preview_only'||r.published!==false||r.reward_decided!==false||r.activation_available!==false||r.score_unit!=='original_gift_coins'||!iso(r.observed_at)||!Number.isFinite(now)||Math.abs(now-ms)>120000||r.draft_revision!==draft.revision||r.winner_limit!==draft.proposed_winner_limit||!validRankThresholds(r.thresholds)||JSON.stringify(r.thresholds)!==JSON.stringify(draft.thresholds)||!Number.isSafeInteger(r.riyadh_source_event_count)||r.riyadh_source_event_count<0||!Number.isSafeInteger(r.riyadh_verified_event_count)||r.riyadh_verified_event_count<0||r.riyadh_verified_event_count>r.riyadh_source_event_count)fail();
 for(const [key,offset] of [['current_display_utc',0],['riyadh_score_preview',10800000],['riyadh_verified_eligibility_preview',10800000]]){
  const w=r[key],start=mondayStart(ms,offset);
  if(!keys(w,winKeys)||!iso(w.starts_at)||!iso(w.ends_at)||Date.parse(w.starts_at)!==start||Date.parse(w.ends_at)!==start+604800000||!Array.isArray(w.rows)||w.rows.length>r.winner_limit)fail();
  let prior=null;
  for(const [i,row] of w.rows.entries()){
   if(!keys(row,['rank','score','threshold_bands_reached'])||row.rank!==i+1||!uintScore(row.score)||(prior!==null&&BigInt(row.score)>prior)||row.threshold_bands_reached!==r.thresholds.filter(n=>BigInt(n)<=BigInt(row.score)).length)fail();
   prior=BigInt(row.score);
  }
 }
 if((r.riyadh_source_event_count===0&&r.riyadh_score_preview.rows.length)||(r.riyadh_verified_event_count===0&&r.riyadh_verified_eligibility_preview.rows.length))fail();
 return r;
}
export async function readRankGiftScorePreview({call,lane,program,draft,isCurrent,now=()=>Date.now()}){
 if(lane!=='staging'||!Object.hasOwn(previewPrograms,program)||draft?.program!==program||draft.proposed_period_kind!=='weekly'||!isCurrent())throw Error('Current Stage Founder weekly preview required');
 const r=await call('owner_preview_rank_gift_score_held_v1',{p_category:previewPrograms[program]});
 if(!isCurrent())throw Error('View changed');
 return verifyRankGiftScorePreview(r,{lane,program,draft,now:now()});
}
function appendRankGiftScorePreview({host,E,btn,call,lane,program,s,alive,canAct,lock,snapshot,working}){
 if(lane!=='staging'||!Object.hasOwn(previewPrograms,program))return;
 const section=E('section');section.dataset.rankGiftScorePreview=program;
 const msg=E('p');msg.setAttribute('role','status');const result=E('div');
 let loading=false;
 const current=()=>alive()&&section.isConnected&&snapshot()===s;
 const load=btn('Preview current weekly scores (read only)',async()=>{
  if(loading||working()||!canAct()||!current())return;
  loading=true;lock(true);result.replaceChildren();msg.textContent='Verifying current Stage score preview…';
  try{
   const r=await readRankGiftScorePreview({call,lane,program,draft:s,isCurrent:current});
   if(!current())return;
   msg.textContent='Verified at server '+new Date(r.observed_at).toISOString()+'. Reload to refresh.';
   const format=(v,offset)=>new Date(Date.parse(v)+offset).toISOString().replace('T',' ').slice(0,16);
   for(const [key,title,offset,zone] of [['current_display_utc','Existing ranking · UTC',0,'UTC'],['riyadh_score_preview','Saudi week · original gift score preview',10800000,'Riyadh (UTC+3)'],['riyadh_verified_eligibility_preview','Saudi week · strict ledger evidence preview',10800000,'Riyadh (UTC+3)']]){
    const w=r[key],box=E('section');box.append(E('h6',title),E('p',format(w.starts_at,offset)+' → '+format(w.ends_at,offset)+' '+zone+' (end exclusive).'));
    if(w.rows.length){const table=E('table'),head=E('thead'),hr=E('tr'),body=E('tbody');
     ['Score position','Original gift coins','Draft bands reached'].forEach(x=>hr.append(E('th',x)));head.append(hr);table.append(head,body);
     for(const v of w.rows){const row=E('tr');[String(v.rank),BigInt(v.score).toLocaleString('en-IN'),String(v.threshold_bands_reached)+' / '+r.thresholds.length].forEach(x=>row.append(E('td',x)));body.append(row);}box.append(table);
    }else box.append(E('p','No score rows in this window.'));
    result.append(box);
   }
   result.append(E('p','Saudi source gift events: '+r.riyadh_source_event_count+'; events with strict matched ledger evidence: '+r.riyadh_verified_event_count+'.'),E('p','Threshold bands are draft comparisons, not qualification, winning ranks, awards or settlement. No award amount is decided.'));
  }catch{if(current()){result.replaceChildren();msg.textContent='Verified current Stage preview unavailable. Reload to retry.';}}
  finally{loading=false;if(alive()){lock(false);if(current()&&s.proposed_period_kind!=='weekly')load.disabled=true;}}
 });
 if(s.proposed_period_kind!=='weekly')msg.textContent='Current saved draft is not weekly; score preview unavailable.';
 section.append(E('h5','Stage Founder · current score evidence'),E('p','Read-only comparison against the saved threshold revision, not unsaved editor values. The existing UTC ranking is unchanged. Riyadh and strict ledger evidence are preview-only; no eligibility, payout or activation.'),...(s.proposed_period_kind==='weekly'?[load]:[]),msg,result);host.append(section);
}

export async function renderRankThresholdDraftControls({root,call,actor,lane,program,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root.isConnected&&isCurrent();
 if(!alive()||!Object.hasOwn(programs,program))return false;
 const doc=root.ownerDocument,E=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const btn=(label,fn)=>{const x=E('button',label);x.type='button';x.onclick=()=>void fn();return x;};
 const host=E('section');host.dataset.rankThresholdDraft=program; const agencyFlat=lane==='production'&&program==='agency_weekly',heading=agencyFlat?'Agency reward target examples · held':programs[program]+' threshold-only setup';
 const status=E('p');status.setAttribute('role','status');root.append(host);
 let snapshot=null,working=false;
 const read=async()=>verifyRankThresholdState(await call('owner_load_rank_reward_threshold_draft_v1',{p_program:program}),{actor,lane,program});
 const render=s=>{
  host.replaceChildren(E('h5',heading),E('p',agencyFlat?'Founder-only target draft. The flat reward rate is controlled in the held plan below. No active rewards or payments change.':'Founder-only draft. Rewards and reward assets are not decided. Nothing here is active or shown as a payout.'),E('p',s.current_program_exists?'Current rank program: '+s.current_period_kind+' · '+(s.current_program_active?'On':'Off')+' (not changed).':'Current rank canonical program is missing; this draft does not create or activate it.'),status);
  const table=E('div'),reason=E('input');reason.placeholder='Audit reason (5–250 characters)';reason.maxLength=250;host.append(table); const limit=E('input');limit.type='number';limit.min='1';limit.max='20';limit.value=String(s.proposed_winner_limit); const period=E('select');for(const m of modes){const o=E('option',m.replace('_',' '));o.value=m;period.append(o);}period.value=s.proposed_period_kind;const ll=E('label','Proposed winner count');ll.append(limit);const lp=E('label','Proposed period');lp.append(period); if(!agencyFlat)host.append(ll);host.append(lp);if(agencyFlat)host.append(E('p','Existing Top3 catalogue and past settlements are unchanged. Keep ten example targets; all eligible agencies in the held flat plan, with no new rank cap. Saving targets alone does not rebind the held rate.'));if(['lucky_weekly','games_weekly'].includes(program))host.append(E('p','Score threshold planning only. No game prize, wager, odds, or settlement control is provided here.'));if(program==='wealth_weekly')host.append(E('p','Separate ranking score setup; current individual Sender Cashback is unchanged.'));if(program==='recharge_weekly')host.append(E('p','Separate ranking score setup; current Monthly Recharge reward remains unchanged.'));
  let rows=s.thresholds.slice(),inputs=[];
  const paint=()=>{table.replaceChildren();inputs=[];rows.forEach((value,i)=>{const row=E('div'),label=E('label','Threshold '+String(i+1)+' (Coins)'),input=E('input');input.value=value;input.inputMode='numeric';input.setAttribute('aria-label','Coin threshold '+String(i+1));input.oninput=()=>{rows[i]=input.value;};label.append(input);row.append(label);if(!agencyFlat)row.append(btn('Remove',()=>{if(!alive()||!canAct()||working||rows.length<=1)return;rows.splice(i,1);paint();}));table.append(row);inputs.push(input);});};
  paint();
  if(!agencyFlat)host.append(btn('Add threshold',()=>{if(!alive()||!canAct()||working||rows.length>=20)return;rows.push('');paint();}));host.append(btn('Use approved 100M–1,000M setup in editor',()=>{if(!alive()||!canAct()||working)return;rows=OWNER_APPROVED_RANK_THRESHOLDS.slice();paint();status.textContent='Editor values only. Save explicitly to record a changed draft.';}),reason);
  const save=btn('Save threshold draft only',async()=>{
   if(!alive()||!canAct()||working||snapshot!==s)return;
   let args;try{const targets=inputs.map(x=>x.value);if(agencyFlat&&(targets.length!==10||targets.some(x=>!(/^[1-9][0-9]{0,14}$/).test(String(x).trim()))))throw Error('Agency flat plan requires ten positive exact Coin targets, editable here.');args=prepareRankThresholdSave(s,targets,agencyFlat?s.proposed_winner_limit:Number(limit.value),period.value,reason.value,requestId());}catch(e){status.textContent=e.message;return;}
   if(!confirmAction('Save Rank threshold-only draft? No active rewards, payouts, items, or current rank settings will change.'))return;
   working=true;lock(true);status.textContent='Verifying saved draft…';
   try{
    const fresh=await read();if(!alive()||stateSig(fresh)!==stateSig(s))throw Error('rank draft changed concurrently');
    const result=await call('owner_save_rank_reward_threshold_draft_v1',args),after=await read();
    if(!alive())return;snapshot=verifyRankThresholdSave(s,args,result,after);render(snapshot);status.textContent=agencyFlat?'Agency target draft saved. Explicitly rebind the held flat plan below; no activation.':'Threshold-only draft saved. Rewards undecided; no activation.';
   }catch{if(alive()){snapshot=null;renderUnavailable();status.textContent='Outcome unverified. Reload before retrying.';}}
   finally{working=false;if(alive())lock(false);}
  });host.append(save);
  appendRankGiftScorePreview({host,E,btn,call,lane,program,s,alive,canAct,lock,snapshot:()=>snapshot,working:()=>working});
  if(agencyFlat){const flatRoot=E('div');flatRoot.dataset.agencyFlatRoot='';host.append(flatRoot);const flatCurrent=()=>alive()&&flatRoot.isConnected&&snapshot===s;void import('./production-agency-flat-reward-held.mjs?v=175451e893e2').then(({renderAgencyFlatRewardHeld})=>{if(flatCurrent())return renderAgencyFlatRewardHeld({root:flatRoot,call,actor,lane,threshold:s,isCurrent:flatCurrent,canAct:()=>canAct()&&!working,lock,confirmAction,requestId});}).catch(()=>{if(flatCurrent())flatRoot.textContent='Agency flat held reward controls unavailable. Existing catalogue unchanged.';});}
 };
 const renderUnavailable=()=>host.replaceChildren(E('h5',heading),E('p','Exact saved draft unavailable. Current rank policy untouched.'),status,btn('Reload Rank threshold draft',async()=>{if(!alive()||!canAct()||working)return;working=true;lock(true);try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())status.textContent='Readback unavailable';}finally{working=false;if(alive())lock(false);}}));
 try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())renderUnavailable();}
 return alive();
}
