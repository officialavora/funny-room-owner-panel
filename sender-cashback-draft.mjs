// Separate future rule. Current Instant policy is never written from this component.
const modes=['instant','weekly','15_day','monthly','custom'];
const daysFor=(mode,days)=>({instant:1,weekly:7,'15_day':15,monthly:1}[mode]??days);
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='2000-01-01'&&s<='2100-12-31'&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const integer=(x,min,max)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const percent=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=20&&Math.abs(x*100-Math.round(x*100))<1e-7;
export function validateScheduleReceipt(r,actor){
 const d=r?.draft,p=r?.current_instant;
 if(!actor||r?.actor_id!==actor||r.state!=='draft_only'||r.activation_available!==false||r.timezone!=='Asia/Riyadh'||r.weekly_reset!=='Monday 00:00'||!d||!p||!integer(d.revision,1,Number.MAX_SAFE_INTEGER)||typeof d.proposed_enabled!=='boolean'||!integer(d.threshold,0,9000000000000000)||!percent(d.rate)||!modes.includes(d.cadence)||!integer(d.days,1,365)||d.days!==daysFor(d.cadence,d.days)||!isDate(d.anchor)||typeof p.enabled!=='boolean'||!percent(p.percent)||!integer(p.minimum,0,9007199254740991))throw Error('Sender schedule receipt is unavailable or invalid');
 return r;
}
export function schedulePayload(values,revision){
 const threshold=Number(values.threshold),rate=Number(values.rate),days=Number(values.days),mode=values.cadence,reason=String(values.reason??'').trim();
 if(!integer(revision,1,Number.MAX_SAFE_INTEGER)||!['true','false'].includes(values.enabled)||!/^\d+$/.test(String(values.threshold))||!integer(threshold,0,9000000000000000)||!/^\d+(?:\.\d{1,2})?$/.test(String(values.rate))||!percent(rate)||!modes.includes(mode)||!/^\d+$/.test(String(values.days))||!integer(days,1,365)||!isDate(values.anchor)||reason.length<3||reason.length>300)throw Error('Enter a valid threshold, rate, period, anchor and audit reason.');
 return {p_expected_revision:revision,p_enabled:values.enabled==='true',p_threshold:threshold,p_rate:rate,p_cadence:mode,p_days:daysFor(mode,days),p_anchor:values.anchor,p_reason:reason};
}
export function verifyScheduleSave(receipt,before,args,actor){
 const after=validateScheduleReceipt(receipt,actor),d=after.draft;
 if(d.revision!==before.draft.revision+1||d.proposed_enabled!==args.p_enabled||d.threshold!==args.p_threshold||d.rate!==args.p_rate||d.cadence!==args.p_cadence||d.days!==args.p_days||d.anchor!==args.p_anchor||['enabled','percent','minimum'].some(k=>after.current_instant[k]!==before.current_instant[k]))throw Error('Draft save receipt mismatch; reload to inspect before retrying.');
 return after;
}
export async function mountSenderCashbackDraft({host,rpc,actor,isCurrent,onBusy=()=>{}}){
 let current=null,working=false;
 const safe=()=>host.isConnected&&isCurrent();
 host.innerHTML='<h3>Sender Cashback · future schedule</h3><p>Save a future proposal only. The current Instant cashback remains unchanged. Weekly starts Monday 00:00 Asia/Riyadh; only eligible normal sending above the selected threshold earns cashback. No prior gifts are credited.</p><p id="scheduleCurrent"></p><form id="senderScheduleForm" hidden><label>Proposed ON/OFF<select name="enabled"><option value="true">ON</option><option value="false">OFF</option></select></label><label>Threshold (Coins)<input name="threshold" type="number" min="0" max="9000000000000000" step="1" required></label><label>Coin cashback %<input name="rate" type="number" min="0" max="20" step="0.01" required></label><label>Period<select name="cadence"><option value="instant">Instant · per gift</option><option value="weekly">Weekly</option><option value="15_day">15 days</option><option value="monthly">Calendar month</option><option value="custom">Custom days</option></select></label><label>Custom days<input name="days" type="number" min="1" max="365" step="1" required></label><label>Period anchor (for 15/custom days)<input name="anchor" type="date" min="2000-01-01" max="2100-12-31" required></label><label>Audit reason<textarea name="reason" minlength="3" maxlength="300" required></textarea></label><button type="submit">Save future draft</button></form><button id="senderScheduleReload" type="button">Reload schedule</button><p id="senderScheduleStatus" role="status"></p>';
 const form=host.querySelector('form'),status=host.querySelector('#senderScheduleStatus'),refresh=host.querySelector('#senderScheduleReload');
 const field=k=>form.elements.namedItem(k);const sync=()=>{const mode=field('cadence').value;field('days').value=daysFor(mode,Number(field('days').value)||7);field('days').readOnly=mode!=='custom';field('anchor').readOnly=!['15_day','custom'].includes(mode);};
 const show=r=>{current=r;const d=r.draft,p=r.current_instant;host.querySelector('#scheduleCurrent').textContent='Current Instant: '+(p.enabled?'ON':'OFF')+' · '+p.percent+'% · minimum '+p.minimum.toLocaleString('en-US')+' Coins. Future schedule: draft only; not active.';for(const [k,v] of Object.entries({enabled:String(d.proposed_enabled),threshold:d.threshold,rate:d.rate,cadence:d.cadence,days:d.days,anchor:d.anchor,reason:''}))field(k).value=String(v);form.hidden=false;sync();};
 const lock=v=>{working=v;onBusy(v);if(!safe())return;refresh.disabled=v;for(const el of form.elements)el.disabled=v;};
 async function load(){if(working||!safe())return;current=null;form.hidden=true;lock(true);try{const result=await rpc('owner_load_sender_cashback_schedule_draft_v1');if(!safe())return;show(validateScheduleReceipt(result,actor));status.textContent='Draft loaded. No active policy changed.';}catch(e){if(safe())status.textContent='Future schedule is unavailable for this server. Current Instant remains unchanged. '+String(e.message||e);}finally{lock(false);}}
 field('cadence').onchange=sync;refresh.onclick=load;
 form.onsubmit=async e=>{e.preventDefault();if(working||!current||!safe())return;let args;try{args=schedulePayload(Object.fromEntries(new FormData(form)),current.draft.revision);}catch(error){status.textContent=error.message;return;}const before=current;lock(true);try{const result=await rpc('owner_save_sender_cashback_schedule_draft_v1',args);if(!safe())return;show(verifyScheduleSave(result,before,args,actor));status.textContent='Future draft saved and audited. Live Instant cashback unchanged.';}catch(error){if(safe()){current=null;form.hidden=true;status.textContent='Check latest draft before retrying: '+String(error.message||error);}}finally{lock(false);}};
 await load();
}
