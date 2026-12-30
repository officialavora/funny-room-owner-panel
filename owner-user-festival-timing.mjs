import {scopedOwnerDialog,exactUuid,exactUnsigned} from './scoped-owner-dialog.mjs';
const ORIGINS=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
const LOAD='owner_load_user_event_review_v1',SAVE='owner_save_user_festival_timing_v1';
const dateValue=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:NaN};
const day=86400000;
export function riyadhToday(now=Date.now()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
export function validateFestivalTimingReceipt(v,{actor,origin}){
 if(!v||!ORIGINS[origin]||!exactUuid(actor)||v.actor_id!==actor||v.environment!==ORIGINS[origin]||!Array.isArray(v.events)||v.events.length>100)throw Error('Verified Founder event receipt required');
 const ids=new Set(),out=[];
 for(const r of v.events){
  if(!r||!exactUuid(r.id)||ids.has(r.id)||typeof r.title!=='string'||!r.title.trim()||r.title.length>100||!Number.isFinite(dateValue(r.starts_on))||!Number.isFinite(dateValue(r.ends_on))||dateValue(r.ends_on)<dateValue(r.starts_on)||typeof r.status!=='string'||r.status.length>40||!exactUnsigned(r.timing_revision)||typeof r.timing_editable!=='boolean'||r.timing_editable&&r.status!=='submitted')throw Error('Invalid timing receipt');
  ids.add(r.id);if(r.timing_editable)out.push({id:r.id,title:r.title,starts_on:r.starts_on,ends_on:r.ends_on,timing_revision:r.timing_revision,status:'submitted'});
 }
 return out;
}
export function festivalTimingPayload(row,start,end,reason,request,now=Date.now()){
 if(!row||row.status!=='submitted'||!exactUuid(row.id)||!exactUnsigned(row.timing_revision)||BigInt(row.timing_revision)>=9223372036854775807n||!exactUuid(request)||typeof reason!=='string'||reason.trim().length<4||reason.trim().length>300)throw Error('Select a submitted event and enter the audit reason.');
 const a=dateValue(start),b=dateValue(end),today=dateValue(riyadhToday(now));
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<=today||a>today+366*day||b<a||b-a>92*day||start===row.starts_on&&end===row.ends_on)throw Error('Choose different future Riyadh dates (start within 366 days, duration at most 93 calendar days).');
 return {p_event:row.id,p_expected_revision:row.timing_revision,p_expected_starts_on:row.starts_on,p_expected_ends_on:row.ends_on,p_new_starts_on:start,p_new_ends_on:end,p_reason:reason.trim(),p_request_id:request};
}
export function verifyFestivalTimingWrite(v,args,{actor,origin}){
 return !!v&&v.actor_id===actor&&v.environment===ORIGINS[origin]&&v.event_id===args.p_event&&v.request_id===args.p_request_id&&v.revision===(BigInt(args.p_expected_revision)+1n).toString()&&v.starts_on===args.p_new_starts_on&&v.ends_on===args.p_new_ends_on&&v.status==='submitted'&&typeof v.idempotent==='boolean';
}
export async function showUserFestivalTiming({client,document,origin,actor,isCurrent}){
 const current=()=>isCurrent()&&client.supabaseUrl===origin;
 if(!ORIGINS[origin]||!exactUuid(actor)||!current())throw Error('Verified Founder environment required');
 const d=scopedOwnerDialog({client,document,isCurrent:current,title:'User Festival · submitted timing only',allowed:[LOAD,SAVE]});
 const {E}=d,choose=E('select'),start=E('input'),end=E('input'),reason=E('textarea'),details=E('p');start.type=end.type='date';reason.maxLength=300;
 let rows=[],selected=null,unknown=true,localBusy=false;
 const reload=d.button('Reload submitted events',()=>void load()),save=d.button('Save future timing only',()=>void write());
 const lock=()=>{const busy=d.busy||localBusy;reload.disabled=busy;for(const el of [choose,start,end,reason])el.disabled=busy||unknown||!rows.length;save.disabled=busy||unknown||!selected};
 function select(){selected=rows.find(r=>r.id===choose.value)||null;start.value=selected?.starts_on||'';end.value=selected?.ends_on||'';reason.value='';details.textContent=selected?'Current submitted dates: '+selected.starts_on+' – '+selected.ends_on+' · revision '+selected.timing_revision:'No editable submitted event selected.';lock()}
 choose.onchange=select;d.onBusy=lock;
 async function load(preferred){if(!d.current()||localBusy)return;localBusy=true;unknown=true;selected=null;rows=[];lock();
  try{const r=await d.run(LOAD);if(!d.current())return;rows=validateFestivalTimingReceipt(r,{actor,origin});unknown=false;choose.replaceChildren();for(const row of rows){const option=E('option',row.title+' · '+row.starts_on+' – '+row.ends_on);option.value=row.id;choose.append(option)}if(preferred&&rows.some(x=>x.id===preferred))choose.value=preferred;select();d.status.textContent=rows.length?'Verified '+ORIGINS[origin]+' · '+rows.length+' editable submitted event(s).':'No submitted unpublished events eligible for timing edits.';}
  catch{if(d.current())d.status.textContent='Submitted timings could not be verified. Reload before editing.'}finally{localBusy=false;lock()}
 }
 async function write(){if(!d.current()||d.busy||localBusy||unknown||!selected)return;let args;
  try{args=festivalTimingPayload(selected,start.value,end.value,reason.value,crypto.randomUUID())}catch(error){d.status.textContent=error.message;return}
  localBusy=true;unknown=true;lock();let success=false;
  try{const r=await d.run(SAVE,args,true);if(!d.current())return;success=verifyFestivalTimingWrite(r,args,{actor,origin});if(!success){d.status.textContent='Save outcome unverified. Reload the recorded timing before another action.';return}}
  finally{localBusy=false;lock()}
  if(success){await load(args.p_event);if(d.current()&&!unknown){const read=rows.find(x=>x.id===args.p_event);if(read&&read.timing_revision===(BigInt(args.p_expected_revision)+1n).toString()&&read.starts_on===args.p_new_starts_on&&read.ends_on===args.p_new_ends_on)d.status.textContent='Submitted timing saved and read back. Still unpublished; no payout or reward change.';else{unknown=true;lock();d.status.textContent='Save was recorded, but current submitted timing needs verification. Reload.'}}}
 }
 d.shell.append(E('p','Only future dates of existing submitted, unpublished user events can be edited here. This does not approve, publish, release, alter rewards, or pay anyone. Published and reviewed events are excluded.'),reload,d.field('Submitted event',choose),details,d.field('New start (Riyadh date)',start),d.field('New end (Riyadh date, inclusive)',end),d.field('Audit reason',reason),save);d.finish();lock();await load();
}
