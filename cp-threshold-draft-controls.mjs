// CP Founder threshold plan only: no reward amounts, items, activation, public policy or settlement writes.
export const OWNER_APPROVED_CP_THRESHOLDS=Object.freeze(Array.from({length:10},(_,i)=>String((i+1)*100000000)));
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const rev=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<9223372036854775807n;
export function validCPThresholds(rows){
 return Array.isArray(rows)&&rows.length>=1&&rows.length<=20&&rows.every((v,i)=>typeof v==='string'&&/^[1-9]\d{0,15}$/.test(v)&&BigInt(v)<=9000000000000000n&&(i===0||BigInt(v)>BigInt(rows[i-1])));
}
function exactDraft(r,{actor,lane}){
 if(!uuid(actor)||!['staging','production'].includes(lane)||r?.actor_id!==actor||r.environment!==lane||r.program!=='cp_weekly'||
 r.status!=='threshold_draft_only'||r.reward_decided!==false||r.activation_available!==false||!rev(r.revision)||!validCPThresholds(r.thresholds))throw Error('Exact CP threshold draft unavailable');
 return r;
}
export function verifyCPThresholdState(r,context){
 exactDraft(r,context);
 if(typeof r.current_program_exists!=='boolean'||typeof r.current_program_active!=='boolean'||
 (r.current_program_exists?!['daily','weekly','monthly'].includes(r.current_period_kind):(r.current_program_active||r.current_period_kind!==null)))throw Error('Current CP program readback unverified');
 return r;
}
export function prepareCPThresholdSave(before,rows,reason,requestId){
 const v=rows.map(x=>String(x).trim());
 if(!validCPThresholds(v)||JSON.stringify(v)===JSON.stringify(before.thresholds)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||!uuid(requestId))throw Error('Enter increasing positive whole-Coin thresholds and an audit reason. A changed draft is required.');
 return {p_expected_revision:before.revision,p_thresholds:v,p_reason:reason.trim(),p_request_id:requestId};
}
const stateSig=s=>JSON.stringify([s.revision,s.thresholds,s.current_program_exists,s.current_program_active,s.current_period_kind]);
export function verifyCPThresholdSave(before,args,receipt,after){
 const ctx={actor:before.actor_id,lane:before.environment};exactDraft(receipt,ctx);verifyCPThresholdState(after,ctx);
 const next=(BigInt(before.revision)+1n).toString();
 if(receipt.request_id!==args.p_request_id||receipt.revision!==next||typeof receipt.idempotent!=='boolean'||after.revision!==next||
 JSON.stringify(receipt.thresholds)!==JSON.stringify(args.p_thresholds)||JSON.stringify(after.thresholds)!==JSON.stringify(args.p_thresholds)||
 before.current_program_exists!==after.current_program_exists||before.current_program_active!==after.current_program_active||before.current_period_kind!==after.current_period_kind)throw Error('CP draft save readback unverified or current policy changed');
 return after;
}
export async function renderCPThresholdDraftControls({root,call,actor,lane,isCurrent,canAct,lock,confirmAction,requestId}){
 const alive=()=>root.isConnected&&isCurrent();
 if(!alive())return false;
 const doc=root.ownerDocument,E=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const btn=(label,fn)=>{const x=E('button',label);x.type='button';x.onclick=()=>void fn();return x;};
 const host=E('section');host.dataset.cpThresholdDraft='';
 const status=E('p');status.setAttribute('role','status');root.append(host);
 let snapshot=null,working=false;
 const read=async()=>verifyCPThresholdState(await call('owner_load_cp_reward_threshold_draft_v1'),{actor,lane});
 const render=s=>{
  host.replaceChildren(E('h5','CP threshold-only setup'),E('p','Founder-only draft. Rewards and reward assets are not decided. Nothing here is active or shown as a payout.'),E('p',s.current_program_exists?'Current CP program: '+s.current_period_kind+' · '+(s.current_program_active?'On':'Off')+' (not changed).':'Current CP canonical program is missing; this draft does not create or activate it.'),status);
  const table=E('div'),reason=E('input');reason.placeholder='Audit reason (5–250 characters)';reason.maxLength=250;host.append(table);
  let rows=s.thresholds.slice(),inputs=[];
  const paint=()=>{table.replaceChildren();inputs=[];rows.forEach((value,i)=>{const row=E('div'),label=E('label','Threshold '+String(i+1)+' (Coins)'),input=E('input');input.value=value;input.inputMode='numeric';input.setAttribute('aria-label','Coin threshold '+String(i+1));input.oninput=()=>{rows[i]=input.value;};label.append(input);row.append(label,btn('Remove',()=>{if(!alive()||!canAct()||working||rows.length<=1)return;rows.splice(i,1);paint();}));table.append(row);inputs.push(input);});};
  paint();
  host.append(btn('Add threshold',()=>{if(!alive()||!canAct()||working||rows.length>=20)return;rows.push('');paint();}),btn('Use approved 100M–1,000M setup in editor',()=>{if(!alive()||!canAct()||working)return;rows=OWNER_APPROVED_CP_THRESHOLDS.slice();paint();status.textContent='Editor values only. Save explicitly to record a changed draft.';}),reason);
  const save=btn('Save threshold draft only',async()=>{
   if(!alive()||!canAct()||working||snapshot!==s)return;
   let args;try{args=prepareCPThresholdSave(s,inputs.map(x=>x.value),reason.value,requestId());}catch(e){status.textContent=e.message;return;}
   if(!confirmAction('Save CP threshold-only draft? No active rewards, payouts, items, or current CP settings will change.'))return;
   working=true;lock(true);status.textContent='Verifying saved draft…';
   try{
    const fresh=await read();if(!alive()||stateSig(fresh)!==stateSig(s))throw Error('CP draft changed concurrently');
    const result=await call('owner_save_cp_reward_threshold_draft_v1',args),after=await read();
    if(!alive())return;snapshot=verifyCPThresholdSave(s,args,result,after);render(snapshot);status.textContent='Threshold-only draft saved. Rewards undecided; no activation.';
   }catch{if(alive()){snapshot=null;renderUnavailable();status.textContent='Outcome unverified. Reload before retrying.';}}
   finally{working=false;if(alive())lock(false);}
  });host.append(save);
 };
 const renderUnavailable=()=>host.replaceChildren(E('h5','CP threshold-only setup'),E('p','Exact saved draft unavailable. Current CP policy untouched.'),status,btn('Reload CP threshold draft',async()=>{if(!alive()||!canAct()||working)return;working=true;lock(true);try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())status.textContent='Readback unavailable';}finally{working=false;if(alive())lock(false);}}));
 try{snapshot=await read();if(alive())render(snapshot);}catch{if(alive())renderUnavailable();}
 return alive();
}
