// Founder-only Agency flat reward examples. Held revisions only; no activation, settlement or payout.
const KEYS=['planned_tracking_from','tracking_active','contract','actor_id','environment','program','revision','threshold_revision','latest_threshold_revision','binding_current','period_hint','rate_bps','examples','participation','rank_limit','between_target_rule','above_maximum_rule','settlement_rule','status','activation_available','payable','prior_fixed_top10_superseded','legacy_catalog_version','legacy_catalog_active','legacy_catalog_rank_count','request_id','idempotent'];
const exact=(v,k)=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x)));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const revision=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<9223372036854775807n;
const rate=x=>Number.isInteger(x)&&x>=1&&x<=10000;
const modes=['daily','weekly','fifteen_days','monthly','custom'];
export const validAgencyTargets=v=>Array.isArray(v)&&v.length===10&&v.every((x,i)=>typeof x==='string'&&/^[1-9][0-9]{0,14}$/.test(x)&&(!i||BigInt(x)>BigInt(v[i-1])));
export function agencyFlatExamples(targets,bps){
 if(!validAgencyTargets(targets)||!rate(bps)||targets.some(x=>BigInt(x)*BigInt(bps)%10000n!==0n))throw Error('Enter ten increasing exact Coin targets and a valid rate.');
 return targets.map(x=>({target_coins:x,reward_coins:(BigInt(x)*BigInt(bps)/10000n).toString(),rate_bps:bps}));
}
export function agencyPercentToBps(x){
 const m=/^(0|[1-9][0-9]{0,2})(?:\.([0-9]{1,2}))?$/.exec(String(x).trim());if(!m)throw Error('Enter a percentage to two decimal places.');
 const bps=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));if(!rate(bps))throw Error('Enter 0.01%–100%.');return bps;
}
const pct=b=>String(Math.trunc(b/100))+(b%100?'.'+String(b%100).padStart(2,'0'):'');
const rowsSig=r=>JSON.stringify(r.map(x=>[x.target_coins,x.reward_coins,x.rate_bps]));
const stateSig=r=>JSON.stringify(KEYS.filter(k=>k!=='idempotent').map(k=>k==='examples'?rowsSig(r.examples):r[k]));
const legacySig=r=>JSON.stringify([r.legacy_catalog_version,r.legacy_catalog_active,r.legacy_catalog_rank_count]);
export function verifyAgencyFlatHeld(r,{actor,lane,threshold}){
 if(!exact(r,KEYS)||!uuid(actor)||lane!=='production'||r.contract!=='agency-flat-reward-plan-held-v1'||r.actor_id!==actor||r.environment!==lane||r.program!=='agency_weekly'||r.planned_tracking_from!=='2026-12-27T21:00:00Z'||r.tracking_active!==false||!revision(r.revision)||!revision(r.threshold_revision)||!revision(r.latest_threshold_revision)||BigInt(r.latest_threshold_revision)<BigInt(r.threshold_revision)||r.binding_current!==(r.threshold_revision===r.latest_threshold_revision)||!modes.includes(r.period_hint)||!rate(r.rate_bps)||r.participation!=='all_eligible_agencies'||r.rank_limit!==null||r.between_target_rule!==null||r.above_maximum_rule!==null||r.settlement_rule!==null||r.status!=='approved_plan_not_active'||r.activation_available!==false||r.payable!==false||r.prior_fixed_top10_superseded!==true||!revision(r.legacy_catalog_version)||typeof r.legacy_catalog_active!=='boolean'||!Number.isInteger(r.legacy_catalog_rank_count)||r.legacy_catalog_rank_count<0||r.legacy_catalog_rank_count>20||typeof r.idempotent!=='boolean'||(r.revision==='1'?r.request_id!==null:!uuid(r.request_id)))throw Error('Exact held Agency plan unavailable.');
 if(!threshold||threshold.actor_id!==actor||threshold.environment!==lane||threshold.program!=='agency_weekly'||threshold.revision!==r.latest_threshold_revision||!validAgencyTargets(threshold.thresholds)||threshold.current_program_exists!==true||threshold.current_program_active!==r.legacy_catalog_active||!modes.includes(threshold.proposed_period_kind))throw Error('Reload the exact Agency threshold draft.');
 if(!Array.isArray(r.examples)||r.examples.length!==10||r.examples.some(x=>!exact(x,['target_coins','reward_coins','rate_bps'])))throw Error('Exact Agency examples unavailable.');
 if(rowsSig(r.examples)!==rowsSig(agencyFlatExamples(r.examples.map(x=>x.target_coins),r.rate_bps)))throw Error('Agency example calculation mismatch.');
 if(r.binding_current&&(r.period_hint!==threshold.proposed_period_kind||rowsSig(r.examples)!==rowsSig(agencyFlatExamples(threshold.thresholds,r.rate_bps))))throw Error('Agency threshold binding changed.');
 return r;
}
export function prepareAgencyFlatHeldSave(before,context,percent,reason,id){
 verifyAgencyFlatHeld(before,context);const bps=agencyPercentToBps(percent);
 agencyFlatExamples(context.threshold.thresholds,bps);
 if(before.binding_current&&before.rate_bps===bps)throw Error('Change the rate or rebind the newer threshold revision.');
 if(typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||!uuid(id))throw Error('Enter an audit reason (5–250 characters).');
 return {p_expected_revision:before.revision,p_threshold_revision:context.threshold.revision,p_rate_bps:bps,p_reason:reason.trim(),p_request_id:id};
}
export function verifyAgencyFlatHeldWrite(before,args,receipt,after,context){
 verifyAgencyFlatHeld(receipt,context);verifyAgencyFlatHeld(after,context);
 const next=(BigInt(before.revision)+1n).toString(),expected=agencyFlatExamples(context.threshold.thresholds,args.p_rate_bps);
 for(const x of [receipt,after])if(x.revision!==next||x.threshold_revision!==args.p_threshold_revision||x.request_id!==args.p_request_id||x.rate_bps!==args.p_rate_bps||!x.binding_current||rowsSig(x.examples)!==rowsSig(expected)||legacySig(x)!==legacySig(before))throw Error('Held plan save not verified or legacy policy changed.');
 if(stateSig(receipt)!==stateSig(after)||after.idempotent)throw Error('Held plan readback unavailable.');
 return after;
}
export async function renderAgencyFlatRewardHeld({root,call,actor,lane,threshold,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root?.isConnected&&isCurrent();if(!alive()||!uuid(actor)||lane!=='production'||root.querySelector('[data-agency-flat-held]'))return false;
 const ctx={actor,lane,threshold},doc=root.ownerDocument,E=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const section=E('section');section.dataset.agencyFlatHeld='';section.className='card section';const status=E('p');status.setAttribute('role','status');const details=E('div'),fieldset=E('fieldset'),percent=E('input'),reason=E('textarea');percent.type='number';percent.min='0.01';percent.max='100';percent.step='0.01';percent.setAttribute('aria-label','Held Agency reward rate (%)');reason.maxLength=250;reason.setAttribute('aria-label','Held Agency plan audit reason');
 const button=(text,run)=>{const b=E('button',text);b.type='button';b.onclick=()=>void run();return b;};let snap=null,working=false;
 const reload=button('Reload verified held Agency plan',()=>load(false)),save=button('Save held preview only',write);
 const sync=()=>{fieldset.disabled=working||!snap||!alive();save.disabled=fieldset.disabled;reload.disabled=working||!alive();};
 const labels=(label,x)=>{const e=E('label',label);e.append(x);return e;};
 section.append(E('h5','Agency · flat reward plan (held)'),E('p','All eligible agencies, not a Top10 prize list. Exact target examples only; no between-target, above-maximum or settlement rule is decided here. Current legacy rewards are not changed. The new plan is not active or payable.'),reload,status,details,fieldset);
 fieldset.append(labels('Held rate (%)',percent),labels('Audit reason',reason),save);root.append(section);
 const read=async()=>verifyAgencyFlatHeld(await call('owner_load_agency_flat_reward_plan_held_v1'),ctx);
 function show(r){
  snap=r;percent.value=pct(r.rate_bps);reason.value='';
  const table=E('table'),head=E('thead'),tr=E('tr'),body=E('tbody');['Exact eligible agency target (Coins)','Rate (%)','Reward (Coins)'].forEach(h=>tr.append(E('th',h)));head.append(tr);table.append(E('caption','Saved held examples · '+r.period_hint),head,body);
  for(const row of r.examples){const tr=E('tr');tr.append(E('td',BigInt(row.target_coins).toLocaleString('en-US')),E('td',pct(row.rate_bps)+'%'),E('td',BigInt(row.reward_coins).toLocaleString('en-US')));body.append(tr);}
  details.replaceChildren(E('p','Planned start: 28 Dec 2026, 00:00 Saudi time · tracking OFF · not yet effective.'),E('p','Existing legacy catalog: version '+r.legacy_catalog_version+' · '+r.legacy_catalog_rank_count+' ranks · '+(r.legacy_catalog_active?'ON':'OFF')+' (unchanged).'),E('p','Held plan revision '+r.revision+' · bound threshold revision '+r.threshold_revision+' · current threshold revision '+r.latest_threshold_revision+'.'),table,E('p',r.binding_current?'Current threshold revision is bound. Edit the rate here; edit targets in the existing Agency threshold editor above.':'New threshold revision available. Saving explicitly rebinds the ten examples to that revision without activating anything.'));
  status.textContent='Verified '+lane+' · approved plan, not active, not payable.';sync();
 }
 async function load(initial=false){
  if(!alive()||working||(!initial&&!canAct()))return;working=true;snap=null;details.replaceChildren();sync();if(!initial)lock(true);status.textContent='Checking held Agency plan…';
  try{const r=await read();if(alive())show(r);}catch{if(alive())status.textContent='Verified held plan unavailable. No configuration changed.';}
  finally{working=false;if(alive()){if(!initial)lock(false);sync();}}
 }
 async function write(){
  if(!alive()||!canAct()||working||!snap)return;const before=snap;let args;try{args=prepareAgencyFlatHeldSave(before,ctx,percent.value,reason.value,requestId());}catch(e){status.textContent=e.message;return;}
  if(!confirmAction('Save this held Agency preview? This does not activate a reward, change the current catalogue, settle a period or credit Coins.'))return;
  if(!alive()||!canAct())return;working=true;sync();lock(true);status.textContent='Verifying current revision…';
  try{const fresh=await read();if(!alive()||stateSig(fresh)!==stateSig(before))throw Error('Plan changed');const receipt=await call('owner_save_agency_flat_reward_plan_held_v1',args);if(!alive())return;const after=await read();if(!alive())return;show(verifyAgencyFlatHeldWrite(before,args,receipt,after,ctx));status.textContent='Held preview saved and verified · '+lane+' · no activation or payout.';}
  catch{if(alive()){snap=null;details.replaceChildren();status.textContent='Outcome unverified. Reload before any retry. No activation is available.';}}
  finally{working=false;if(alive()){lock(false);sync();}}
 }
 sync();await load(true);return alive();
}
