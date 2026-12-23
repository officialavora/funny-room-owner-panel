import {ownerRuntimeView} from './sender-cashback-live-runtime.mjs?v=20261223-live-marginal-epoch';
// Prospective-only Sender Cashback marginal tiers. No activation or current-policy writes.
export const TIER_DRAFT_RPCS=Object.freeze({load:'owner_load_sender_cashback_tiers_draft_v1',save:'owner_save_sender_cashback_tiers_draft_v1'});
export const APPROVED_MARGINAL_PROPOSAL=Object.freeze(Array.from({length:11},(_,i)=>Object.freeze({threshold_coins:(i+1)*100000000,rate_percent:10+i})));
const modes=['legacy','scheduled','off'];
const cadence=['instant','weekly','15_day','monthly','custom'];
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const pct=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(v*100-Math.round(v*100))<1e-7;
const revision=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
const date=v=>v===null||typeof v==='string'&&Number.isFinite(Date.parse(v));
const invalid=()=>{throw Error('Sender tier draft receipt is unavailable or invalid.')};
export function validMarginalTiers(rows,maxSender,{allowEmpty=true}={}){
 if(!Array.isArray(rows)||rows.length>20||!allowEmpty&&!rows.length||!pct(maxSender,0,20))return false;
 return rows.every((r,i)=>r&&whole(r.threshold_coins,0,9000000000000000)&&whole(r.rate_percent,0,Math.floor(maxSender))&&(!i||r.threshold_coins>rows[i-1].threshold_coins&&r.rate_percent===rows[i-1].rate_percent+1));
}
export function validateTierDraftReceipt(r,actor){
 const d=r?.draft,c=r?.capacity,a=r?.current_runtime;
 if(!actor||r?.actor_id!==actor||r.state!=='draft_only'||r.activation_available!==false||!d||!revision(d.revision)||!['single','marginal'].includes(d.mode)||!c||!pct(c.receiver_percent,0,100)||!pct(c.max_sender_percent,0,20)||c.max_sender_percent>100-c.receiver_percent+1e-7||!a||!revision(a.revision)||!modes.includes(a.mode)||!whole(a.threshold,0,9000000000000000)||!pct(a.rate,0,20)||!cadence.includes(a.cadence)||typeof a.ready!=='boolean'||!date(a.effective_at)||!ownerRuntimeView(a))invalid();
 if(d.mode==='single'&&d.tiers?.length!==0||!Array.isArray(d.tiers)||!validMarginalTiers(d.tiers,20))invalid();
 return r;
}
const tierStamp=rows=>rows.map(x=>x.threshold_coins+':'+x.rate_percent).join('|');
const runtimeStamp=a=>[a.revision,a.mode,a.threshold,a.rate,a.cadence,a.ready,a.effective_at,a.tier_mode,a.max_rate,a.tier_runtime_revision,Array.isArray(a.tiers)?tierStamp(a.tiers):''].join('|');
export function marginalTierPayload(values,before){
 const d=before.draft,c=before.capacity,reason=String(values?.reason??'').trim(),inputs=values?.tiers;
 if(!revision(d.revision)||!Array.isArray(inputs)||reason.length<5||reason.length>300)throw Error('Enter an audit reason (5–300 characters).');
 const rows=inputs.map(r=>{const threshold=String(r?.threshold??''),rate=String(r?.rate??'');if(!/^(0|[1-9]\d{0,15})$/.test(threshold)||!/^(0|[1-9]\d?)$/.test(rate))throw Error('Enter each threshold as exact Coins and rate as a whole percentage.');return {threshold_coins:Number(threshold),rate_percent:Number(rate)}});
 if(!validMarginalTiers(rows,c.max_sender_percent,{allowEmpty:false}))throw Error('Use 1–20 increasing distinct thresholds, and adjacent cashback rates exactly +1 percentage point, within the permitted maximum.');
 return {p_expected_revision:d.revision,p_mode:'marginal',p_tiers:rows,p_reason:reason};
}
export function verifyTierDraftSave(receipt,before,args,actor){
 const a=validateTierDraftReceipt(receipt,actor);
 if(a.draft.revision!==String(BigInt(before.draft.revision)+1n)||a.draft.mode!==args.p_mode||tierStamp(a.draft.tiers)!==tierStamp(args.p_tiers)||runtimeStamp(a.current_runtime)!==runtimeStamp(before.current_runtime)||a.capacity.receiver_percent!==before.capacity.receiver_percent||a.capacity.max_sender_percent!==before.capacity.max_sender_percent)throw Error('Save receipt mismatch or active settings changed concurrently. Reload before another change.');
 return a;
}
export async function mountSenderCashbackTierDraft({host,rpc,actor,isCurrent,canAct=()=>true,onBusy=()=>{}}){
 const doc=host.ownerDocument,E=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
 let previous=null,working=false,rows=[];const safe=()=>host.isConnected&&isCurrent()===true;
 const form=E('form'),table=E('div'),status=E('p'),limit=E('p'),reason=E('textarea'),add=E('button','Add threshold'),save=E('button','Save future tiers only'),reload=E('button','Reload saved tier draft'),preset=E('button','Use approved proposal in editor');
 host.replaceChildren(E('h3','Sender Cashback · marginal tier draft'),E('p','Draft only. No saved tier here changes the current active policy or pays cashback. Future rates are selected in whole percentage points. Each rate applies only to the portion in its own band, not to all earlier Sending. To stop increasing, leave the final band as the last tier.'));
 const example=E('div');example.append(E('h4','Preset for editing the tier draft'));const list=E('ul');for(const r of APPROVED_MARGINAL_PROPOSAL)list.append(E('li',r.threshold_coins.toLocaleString('en-US')+' Coins → '+r.rate_percent+'%'));example.append(list,E('p','Each additional 100M introduces a +1 percentage-point band. Only sending in that band uses its rate; earlier sending is not recalculated. The final rate is capped at 20% above 1,100M, including 2,000M and beyond; no 21% band. The verified active schedule is shown separately above; this preset edits the draft only.'),preset);host.append(example,limit);
 const datalist=E('datalist');datalist.id='futureSenderTierThresholdOptions';for(const value of [100000000,200000000,300000000,400000000,500000000,600000000,700000000,800000000,900000000,1000000000,1100000000,2000000000]){const o=E('option');o.value=String(value);datalist.append(o);}
 add.type=reload.type=preset.type='button';save.type='submit';reason.maxLength=300;reason.minLength=5;reason.required=true;status.setAttribute('role','status');
 const label=E('label','Audit reason · 5–300 characters');label.append(reason);form.append(table,datalist,add,label,save);host.append(form,reload,status);
 const lock=(element,disabled)=>{if(disabled)element.setAttribute('data-disabled','');else element.removeAttribute('data-disabled');element.disabled=disabled||working;};
 function updateDisabled(){const blocked=!previous;for(const e of form.querySelectorAll('button,input,textarea'))lock(e,blocked);lock(add,blocked||rows.length>=20);lock(preset,blocked||!previous||previous.capacity.max_sender_percent<20);reload.disabled=working;}
 function render(){table.replaceChildren();rows.forEach((row,i)=>{const wrap=E('div'),threshold=E('input'),rate=E('input'),drop=E('button','Remove');threshold.type=rate.type='text';threshold.inputMode=rate.inputMode='numeric';threshold.setAttribute('list',datalist.id);threshold.setAttribute('aria-label','Threshold '+(i+1)+' Coins');rate.setAttribute('aria-label','Threshold '+(i+1)+' cashback percentage');threshold.placeholder='Coins';rate.placeholder='Whole %';threshold.value=row.threshold;rate.value=row.rate;threshold.oninput=()=>row.threshold=threshold.value;rate.oninput=()=>row.rate=rate.value;drop.type='button';drop.onclick=()=>{if(working||!previous||!safe()||!canAct())return;rows.splice(i,1);render()};wrap.append(E('span','Band '+(i+1)),threshold,rate,drop);table.append(wrap)});updateDisabled();}
 function show(r){previous=r;rows=r.draft.tiers.map(r=>({threshold:String(r.threshold_coins),rate:String(r.rate_percent)}));reason.value='';limit.textContent='Maximum future percentage permitted by the server: '+Math.floor(r.capacity.max_sender_percent)+'%. Stored draft is shown unchanged.'+(r.draft.tiers.some(x=>x.rate_percent>r.capacity.max_sender_percent)?' Saved draft exceeds current capacity; edit it before saving.':'');render();}
 const setBusy=v=>{working=v;onBusy(v);if(safe())updateDisabled()};
 async function load(){if(working||!safe()||!canAct())return;previous=null;rows=[];render();setBusy(true);try{const r=await rpc(TIER_DRAFT_RPCS.load);if(!safe())return;show(validateTierDraftReceipt(r,actor));status.textContent='Saved future draft loaded. Current policy unchanged.';}catch(e){if(safe())status.textContent='Future tier draft unavailable. Current policy was not changed. '+String(e?.message||e);}finally{setBusy(false)}}
 add.onclick=()=>{if(working||!previous||!safe()||!canAct()||rows.length>=20)return;rows.push({threshold:'',rate:''});render()};
 preset.onclick=()=>{if(working||!previous||!safe()||!canAct()||previous.capacity.max_sender_percent<20)return;rows=APPROVED_MARGINAL_PROPOSAL.map(r=>({threshold:String(r.threshold_coins),rate:String(r.rate_percent)}));render();status.textContent='Approved proposal loaded in editor only. No change saved or activated.';};
 reload.onclick=()=>void load();
 form.onsubmit=async e=>{e.preventDefault();if(working||!previous||!safe()||!canAct())return;let args;try{args=marginalTierPayload({tiers:rows,reason:reason.value},previous);}catch(err){status.textContent=String(err?.message||err);return}const before=previous;setBusy(true);try{const r=await rpc(TIER_DRAFT_RPCS.save,args);if(!safe())return;show(verifyTierDraftSave(r,before,args,actor));status.textContent='Future marginal draft saved and audited. No current-policy change or cashback activation.';}catch(err){if(safe()){previous=null;render();status.textContent='Save outcome unverified. Reload before retrying. '+String(err?.message||err);}}finally{setBusy(false)}};
 render();await load();
}
