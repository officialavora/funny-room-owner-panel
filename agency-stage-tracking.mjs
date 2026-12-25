const REV=v=>typeof v==='string'&&/^(0|[1-9]\d{0,15})$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)<Number.MAX_SAFE_INTEGER;
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const iso=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v));
const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function agencyMonday(value,now=Date.now()){
 if(!date(value)||new Date(value+'T00:00:00Z').getUTCDay()!==1)throw Error('Choose a future Saudi Monday.');
 const t=Date.parse(value+'T00:00:00+03:00');if(t<=now)throw Error('Choose a future Saudi Monday.');return new Date(t).toISOString();
}
export function agencyStageContext(a,b){
 if(a?.schema!==1||a.environment!=='staging'||a.posted!==false||!REV(a.switch_version)||typeof a.switch_enabled!=='boolean'||!iso(a.observed_at)||!b||b.singleton!==true||!Number.isSafeInteger(b.version)||String(b.version)!==a.switch_version||b.enabled!==a.switch_enabled||!iso(b.tracking_from))throw Error('Stage Agency schedule unavailable.');
 return {version:a.switch_version,enabled:b.enabled,trackingFrom:new Date(b.tracking_from).toISOString(),observedAt:Date.parse(a.observed_at)};
}
export function stageAgencyReceipt(r,actor,prior,target,after){
 return r?.schemaVersion===1&&r.lane==='staging'&&r.actorId===actor&&r.enabled===false&&r.posted===false&&r.version===(BigInt(prior.version)+1n).toString()&&iso(r.trackingFrom)&&Date.parse(r.trackingFrom)===Date.parse(target)&&after.enabled===false&&after.version===r.version&&after.trackingFrom===target;
}
export async function renderAgencyStageTracking({root,call,actor,lane,origin,isCurrent,canAct,lock,confirmAction}){
 if(lane!=='staging'||origin!==STAGE||!root?.isConnected||!isCurrent()||root.querySelector('[data-agency-stage-tracking]'))return false;
 const d=root.ownerDocument,E=(t,s)=>{const x=d.createElement(t);if(s!==undefined)x.textContent=s;return x;};
 const card=E('section');card.dataset.agencyStageTracking='';card.className='card section';const status=E('p');status.setAttribute('role','status');
 card.append(E('h4','Agency · future weekly tracking (Stage only)'),E('p','Set a future Saudi Monday at 00:00 while the Stage switch remains OFF. No qualification, activation, payout or historical work changes.'),status);root.append(card);
 const read=async()=>{const a=await call('owner_load_agency_weekly_top10_admission_v1',{});const b=await call('owner_agency_ranking_activation_v2',{p_enabled:null,p_expected_version:null});return agencyStageContext(a,b);};
 const live=()=>root.isConnected&&card.isConnected&&isCurrent();let pending=false;
 try{
 const prior=await read();if(!live())return false;
 status.textContent='Current tracking boundary: '+new Date(Date.parse(prior.trackingFrom)+10800000).toISOString().replace('T',' ').slice(0,16)+' Saudi · revision '+prior.version+' · switch '+(prior.enabled?'ON':'OFF');
 if(prior.enabled){card.append(E('p','Future date cannot change while Stage tracking is ON.'));return true;}
 const input=E('input'),reason=E('input'),save=E('button','Save future Stage tracking date only');input.type='date';input.setAttribute('aria-label','Agency future Saudi Monday');reason.setAttribute('aria-label','Agency tracking audit reason');reason.maxLength=250;save.type='button';
 const next=new Date(Math.max(Date.now(),prior.observedAt)+10800000);next.setUTCHours(0,0,0,0);next.setUTCDate(next.getUTCDate()+((8-next.getUTCDay())%7||7));input.value=next.toISOString().slice(0,10);
 card.append(input,reason,save);
 let blocked=false;
 save.onclick=async()=>{
 if(!live()||pending||blocked||!canAct())return;
 let target;const why=reason.value.trim();
 try{target=agencyMonday(input.value,Math.max(Date.now(),prior.observedAt));if(target===prior.trackingFrom||why.length<8||why.length>250||/[\x00-\x1f\x7f-\x9f]/.test(reason.value))throw Error('Choose a different future date and an audit reason (8–250 characters).');}catch(e){status.textContent=e.message;return;}
 if(!confirmAction('Save only the future Stage Agency tracking date '+input.value+' Saudi 00:00? The switch stays OFF. No payout or activation.'))return;
 pending=true;lock(true);
 try{
 const before=await read();if(!live()||before.enabled||before.version!==prior.version||before.trackingFrom!==prior.trackingFrom)throw Error('Schedule changed.');
 const receipt=await call('owner_plan_stage_agency_weekly_start_v1',{p_expected_version:prior.version,p_tracking_from:target,p_reason:why});
 const after=await read();if(!stageAgencyReceipt(receipt,actor,prior,target,after))throw Error('Receipt unavailable.');
 if(live()){blocked=true;status.textContent='Saved and verified · '+input.value+' Saudi 00:00 · revision '+after.version+' · Stage switch OFF. No payout or activation.';input.remove();reason.remove();save.remove();}
 }catch{if(live()){blocked=true;status.textContent='Outcome unverified. Reload the saved schedule before another action. No activation was requested.';input.remove();reason.remove();save.remove();}}
 finally{pending=false;if(live())lock(false);}
 };
 return true;
 }catch{if(live())status.textContent='Stage Agency tracking unavailable. No schedule has been changed.';return false;}
}
