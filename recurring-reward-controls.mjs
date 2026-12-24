// Owner-only metadata plans. These controls never activate a reward or rewrite historical settlements.
import {parseExplicitTime} from './campaign-timing-contract.mjs';
const programs=['room_weekly','cp_weekly','family_monthly'];
const labels={room_weekly:'Room ranking',cp_weekly:'CP ranking',family_monthly:'Family ranking'};
export const MODES=['daily','weekly','fifteen_days','monthly','custom'];
const modeLabels={daily:'Daily',weekly:'Weekly',fifteen_days:'15 days',monthly:'Monthly',custom:'Custom dates'};
const legacyModes=['daily','weekly','monthly'];
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const revision=v=>typeof v==='string'&&/^(0|[1-9]\d{0,18})$/.test(v)&&BigInt(v)<9223372036854775807n;
const time=v=>parseExplicitTime(v);
const BOOL=v=>typeof v==='boolean';
const ISO=v=>Number.isFinite(time(v));
const eqTime=(a,b)=>a===null||b===null?a===b:ISO(a)&&ISO(b)&&time(a)===time(b);
function validPending(p,latest){
 if(p===null)return true;
 return p&&revision(p.revision)&&p.revision===latest&&MODES.includes(p.mode)&&ISO(p.effective_from)&&
 (p.mode==='custom'?(ISO(p.custom_end)&&time(p.custom_end)>time(p.effective_from)):p.custom_end===null)&&
 BOOL(p.resume_after_hold)&&BOOL(p.expired_boundary)&&['held_pending_qualification','admitted'].includes(p.admission_state);
}
export function verifyRecurringState(r,{actor,lane,program}){
 if(!uuid(actor)||!['staging','production'].includes(lane)||!programs.includes(program)||r?.actor_id!==actor||r?.environment!==lane||r?.program!==program||
 !revision(r.latest_revision)||!BOOL(r.activation_qualified)||!validPending(r.pending,r.latest_revision)||!r.current||!BOOL(r.current.managed))throw Error('Recurring authority unavailable');
 const c=r.current;
 if(c.state==='program_missing'){
  if(c.managed!==false||r.pending!==null)throw Error('Invalid missing program');
 }else if(c.state==='held_no_next_schedule'){
  if(c.managed!==true||!r.activation_qualified||c.mode!=='custom'||!revision(c.revision))throw Error('Invalid held state');
 }else if(['legacy','scheduled'].includes(c.state)){
  if(c.managed!==(c.state==='scheduled')||c.state==='legacy'&&(!legacyModes.includes(c.mode)||c.revision!=='0')||
   c.state==='scheduled'&&(!r.activation_qualified||!MODES.includes(c.mode))||!revision(c.revision)||!ISO(c.period_start)||!ISO(c.period_end)||time(c.period_start)>=time(c.period_end))throw Error('Invalid recurring window');
 }else throw Error('Recurring window unverified');
 if(!r.activation_qualified&&r.pending?.admission_state==='admitted')throw Error('Unexpected admission');
 return r;
}
// Family weekly rewards follow the same Riyadh Monday ranking week. Preserve every prior whole month.
export function familyMondayMonthlyBoundary(snapshot,mode){
 if(snapshot?.program!=='family_monthly'||snapshot.current?.state!=='legacy'||snapshot.current.mode!=='monthly'||mode!=='weekly')return null;
 const next=time(snapshot.current.period_end);if(!Number.isFinite(next))throw Error('Family month boundary unavailable.');
 const offset=10800000;const local=new Date(next+offset);
 if(local.getUTCDate()!==1||local.getUTCHours()!==0||local.getUTCMinutes()!==0||local.getUTCSeconds()!==0||local.getUTCMilliseconds()!==0)throw Error('Family month boundary invalid.');
 for(let i=0;i<24;i++){const t=Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+i,1);if(new Date(t).getUTCDay()===1)return t-offset;}
 throw Error('No aligned Family month boundary.');
}
const compactState=r=>JSON.stringify([r.latest_revision,r.activation_qualified,r.current.managed,r.current.state,r.current.mode??null,r.current.revision??null,r.current.period_start??null,r.current.period_end??null,r.pending]);
export function prepareRecurringPlan(snapshot,{mode,effectiveFrom,customEnd,reason,requestId,resumeAfterHold=false},now=Date.now()){
 const s=snapshot,c=s.current; const effective=time(effectiveFrom),end=customEnd?time(customEnd):NaN;
 if(s.pending!==null||!MODES.includes(mode)||!uuid(requestId)||typeof reason!=='string'||reason.trim().length<5||reason.trim().length>250||
 !Number.isFinite(effective)||effective<=now)throw Error('Choose a future period boundary and enter a reason.');
 if(mode==='custom'?(!Number.isFinite(end)||end<=effective):Boolean(customEnd))throw Error('Custom end must follow start; omit for a recurring mode.');
 if(c.state==='legacy'||c.state==='scheduled'){
  const familyAligned=familyMondayMonthlyBoundary(s,mode);
  const required=familyAligned===null?time(c.period_end):familyAligned;
  if(resumeAfterHold||effective!==required||mode===c.mode&&mode!=='custom')throw Error(familyAligned===null?'Choose the next closed period boundary and a different cadence.':'Choose the first Monday that is also a Saudi month boundary; existing full months are preserved.');
 }else if(c.state==='held_no_next_schedule'){
  if(!resumeAfterHold)throw Error('Confirm resume after held custom interval.');
 }else throw Error('Program does not exist.');
 const local=new Date(effective+10800000);
 if(mode==='monthly'&&(local.getUTCDate()!==1||local.getUTCHours()!==0||local.getUTCMinutes()!==0||local.getUTCSeconds()!==0||local.getUTCMilliseconds()!==0))throw Error('Monthly cadence requires Saudi month boundary.');
 return {p_program:s.program,p_expected_revision:s.latest_revision,p_mode:mode,p_effective_from:effectiveFrom,p_custom_end:mode==='custom'?customEnd:null,p_reason:reason.trim(),p_request_id:requestId,p_resume_after_hold:resumeAfterHold};
}
export function verifyRecurringPlan(before,args,receipt,after){
 verifyRecurringState(after,{actor:before.actor_id,lane:before.environment,program:before.program});
 const revisionNext=(BigInt(before.latest_revision)+1n).toString(),p=after.pending;
 if(receipt?.actor_id!==before.actor_id||receipt.environment!==before.environment||receipt.program!==args.p_program||receipt.request_id!==args.p_request_id||
 receipt.revision!==revisionNext||receipt.mode!==args.p_mode||!eqTime(receipt.effective_from,args.p_effective_from)||!eqTime(receipt.custom_end,args.p_custom_end)||
 receipt.resume_after_hold!==args.p_resume_after_hold||receipt.cancelled!==false||receipt.admission_state!=='held_pending_qualification'||
 receipt.activation_qualified!==before.activation_qualified||!BOOL(receipt.idempotent)||after.latest_revision!==revisionNext||!p||p.revision!==revisionNext||
 p.mode!==args.p_mode||!eqTime(p.effective_from,args.p_effective_from)||!eqTime(p.custom_end,args.p_custom_end)||p.resume_after_hold!==args.p_resume_after_hold||
 p.admission_state!=='held_pending_qualification'||after.activation_qualified!==before.activation_qualified||
 JSON.stringify(after.current)!==JSON.stringify(before.current))throw Error('Recurring plan readback unverified');
 return after;
}
export function verifyRecurringCancel(before,args,receipt,after){
 verifyRecurringState(after,{actor:before.actor_id,lane:before.environment,program:before.program});
 if(receipt?.actor_id!==before.actor_id||receipt.environment!==before.environment||receipt.program!==before.program||receipt.request_id!==args.p_request_id||
 receipt.revision!==before.latest_revision||receipt.cancelled!==true||!BOOL(receipt.idempotent)||after.latest_revision!==before.latest_revision||after.pending!==null||
 after.activation_qualified!==before.activation_qualified||JSON.stringify(after.current)!==JSON.stringify(before.current))throw Error('Recurring cancel readback unverified');
 return after;
}
export function verifyRecurringAdmission(before,args,receipt,after){
 verifyRecurringState(after,{actor:before.actor_id,lane:before.environment,program:before.program});
 const p=before.pending,q=after.pending;
 if(before.activation_qualified!==true||after.activation_qualified!==true||!p||p.admission_state!=='held_pending_qualification'||p.expired_boundary||
 receipt?.actor_id!==before.actor_id||receipt.environment!==before.environment||receipt.program!==before.program||receipt.request_id!==args.p_request_id||
 receipt.revision!==before.latest_revision||receipt.admitted!==true||receipt.cancelled!==false||!BOOL(receipt.idempotent)||!eqTime(receipt.effective_from,p.effective_from)||
 after.latest_revision!==before.latest_revision||!q||q.admission_state!=='admitted'||q.revision!==p.revision||q.expired_boundary||q.mode!==p.mode||
 !eqTime(q.effective_from,p.effective_from)||!eqTime(q.custom_end,p.custom_end)||q.resume_after_hold!==p.resume_after_hold||
 JSON.stringify(after.current)!==JSON.stringify(before.current))throw Error('Recurring admission readback unverified');
 return after;
}
export async function renderRecurringRewardControls({root,call,actor,lane,isCurrent,canAct,lock,confirmAction,requestId,clock=Date.now,excludePrograms=[]}){
 const alive=()=>root.isConnected&&isCurrent();
 if(!alive())return false;
 const doc=root.ownerDocument,E=(tag,text)=>{const x=doc.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
 const btn=(label,fn)=>{const x=E('button',label);x.type='button';x.onclick=()=>void fn();return x;};
 const read=async program=>verifyRecurringState(await call('owner_load_rank_reward_period_v1',{p_program:program}),{actor,lane,program});
 const host=E('section');host.dataset.recurringRewardSchedule='';
 root.append(host);
 let running=false;
 for(const program of programs.filter(p=>!excludePrograms.includes(p))){
  if(!alive())return false;
  const node=E('section'),status=E('p');status.setAttribute('role','status');host.append(node);
  let snapshot;
  try{snapshot=await read(program);}catch{if(alive())node.append(E('h5',labels[program]),E('p','Protected prospective schedule controls unavailable on this server. Existing cadence unchanged.'));continue;}
  if(!alive())return false;
  const render=s=>{
   node.replaceChildren(E('h5',labels[program]),E('p','Current: '+(modeLabels[s.current.mode]||s.current.state)+(s.current.period_end?' · ends '+s.current.period_end:'')+'.'),status);
   if(s.current.state==='program_missing'){node.append(E('p','Canonical program is missing. No record created.'));return;}
   if(!s.activation_qualified)node.append(E('p','A saved schedule remains held; release qualification is not verified. No activation from this editor.'));
   const reason=E('input');reason.placeholder='Audit reason (5–250 characters)';reason.maxLength=250;
   const run=async(kind,build)=>{
    if(!alive()||!canAct()||running||snapshot!==s)return;
    let args;try{args=build();}catch(e){status.textContent=e.message;return;}
    if(!confirmAction(kind==='save'?'Save the next reward schedule as held metadata only? Existing cadence and rewards stay unchanged.':kind==='admit'?'Authorize this reviewed future reward schedule at its exact future boundary? Current period, earned rewards and earlier payouts stay unchanged.':'Cancel the saved pending schedule? Current cadence and past payouts stay unchanged.'))return;
    running=true;lock(true);status.textContent='Verifying…';
    try{
     const fresh=await read(program);if(!alive()||compactState(fresh)!==compactState(s))throw Error('Schedule changed');
     const receipt=await call(kind==='save'?'owner_schedule_rank_reward_period_v1':kind==='admit'?'owner_admit_rank_reward_period_v1':'owner_cancel_rank_reward_period_v1',args);
     const after=await read(program);if(!alive())return;
     snapshot=kind==='save'?verifyRecurringPlan(s,args,receipt,after):kind==='admit'?verifyRecurringAdmission(s,args,receipt,after):verifyRecurringCancel(s,args,receipt,after);
     render(snapshot);status.textContent=kind==='save'?'Held draft saved. Effective cadence unchanged.':kind==='admit'?'Future boundary admitted. Current period remains unchanged.':'Pending draft cancelled. Earned rewards unchanged.';
    }catch{if(alive()){snapshot=null;node.replaceChildren(E('h5',labels[program]),E('p','Outcome unverified. Reload saved schedule before retrying.'),btn('Reload schedule',async()=>{if(running||!canAct())return;running=true;lock(true);try{snapshot=await read(program);if(alive())render(snapshot);}catch{if(alive())node.append(E('p','Readback unavailable'));}finally{running=false;if(alive())lock(false);}}));}}
    finally{running=false;if(alive())lock(false);}
   };
   if(s.pending){
    const p=s.pending;const actionArgs=()=>{const r=reason.value.trim(),id=requestId();if(r.length<5||r.length>250||!uuid(id))throw Error('Enter an audit reason.');return{p_program:program,p_expected_revision:s.latest_revision,p_reason:r,p_request_id:id};};
    node.append(E('p','Pending: '+modeLabels[p.mode]+' · starts '+p.effective_from+' · '+(p.expired_boundary?'Boundary expired; cancel before a new plan.':p.admission_state)),reason,
     btn('Cancel pending schedule',()=>run('cancel',actionArgs)));
    if(s.activation_qualified===true&&p.admission_state==='held_pending_qualification'&&!p.expired_boundary)node.append(btn('Authorize exact future boundary',()=>run('admit',actionArgs)));
    return;
   }
   const mode=E('select');mode.setAttribute('aria-label','New recurring reward cadence');for(const m of MODES){const option=E('option',modeLabels[m]);option.value=m;mode.append(option);}mode.value=s.current.mode==='weekly'?'monthly':'weekly';
   const start=E('input');start.value=s.current.period_end||'';start.setAttribute('aria-label','Prospective boundary (ISO with timezone)');start.readOnly=!!s.current.period_end;
   const end=E('input');end.placeholder='Custom end ISO with timezone';end.setAttribute('aria-label','Custom exclusive end');end.hidden=true;
   const boundaryNote=E('p');const chooseBoundary=()=>{end.hidden=mode.value!=='custom';if(end.hidden)end.value='';const aligned=familyMondayMonthlyBoundary(s,mode.value);if(s.current.period_end)start.value=aligned===null?s.current.period_end:new Date(aligned).toISOString();boundaryNote.textContent=aligned===null?'First change begins at the next existing cycle boundary (Saudi time). Old periods are not recalculated.':'Family weekly begins at the first Monday that is also a Saudi month boundary. Every prior full month is preserved; no partial bridge payout.';};
   mode.onchange=chooseBoundary;chooseBoundary();
   const resume=E('input');resume.type='checkbox';resume.hidden=s.current.state!=='held_no_next_schedule';const resumeLabel=E('label','Explicit resume after a held custom period');resumeLabel.append(resume);resumeLabel.hidden=resume.hidden;
   node.append(mode,boundaryNote,start,end,resumeLabel,reason,
    btn('Save prospective schedule (held)',()=>run('save',()=>prepareRecurringPlan(s,{mode:mode.value,effectiveFrom:start.value,customEnd:end.value,reason:reason.value,requestId:requestId(),resumeAfterHold:resume.checked},clock()))));
  };
  render(snapshot);
 }
 return alive();
}
