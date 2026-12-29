// Exact Founder recurring draft metadata per lane. No request-window adapter or payout action.
import {normalizeCompanyWindowRead} from './owner-company-window-preview.mjs?v=20261225-held-7aea6a0257d6';
export const STAGE_COMPANY_ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
export const PRODUCTION_COMPANY_ORIGIN='https://zspcgyhchaqpiyujyxqp.supabase.co';
const laneOrigin=Object.freeze({staging:STAGE_COMPANY_ORIGIN,production:PRODUCTION_COMPANY_ORIGIN});
const validLane=environment=>Object.hasOwn(laneOrigin,environment);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const v4=x=>uuid(x)&&x[14]==='4';
const rev=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const validMinimumMinor=x=>typeof x==='string'&&/^[1-9][0-9]{0,14}$/.test(x)&&BigInt(x)<=900000000000000n;
const validFeeBps=x=>Number.isInteger(x)&&x>=0&&x<=10000;
export function currentCompanyTermsLabel(policy){if(!validMinimumMinor(policy?.minimumMinor)||!validFeeBps(policy?.feeBps))return null;const cents=BigInt(policy.minimumMinor),whole=cents/100n,fraction=String(cents%100n).padStart(2,'0'),fee=String(Math.floor(policy.feeBps/100))+(policy.feeBps%100?'.'+String(policy.feeBps%100).padStart(2,'0').replace(/0$/,''):'');return '$'+whole.toString()+(fraction==='00'?'':'.'+fraction)+' minimum/'+fee+'% fee';}
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...k].sort().join(',');
const hm=x=>typeof x==='string'&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const copy=x=>JSON.parse(JSON.stringify(x));
const NONE=['applies_to_requests','activates_withdrawals','monthly_count_changed','gate_changed','moves_money'];
export function normalizeRecurringConfig(c){
 if(c===null)return null;
 if(!exact(c,['short_month_rule','windows'])||!['reject_nonexistent','clamp_to_last_day'].includes(c.short_month_rule)||!Array.isArray(c.windows)||c.windows.length!==2)return undefined;
 const a=[];for(const w of c.windows){
  if(!exact(w,['day_from','day_through','opens_at','closes_at'])||![w.day_from,w.day_through].every(n=>Number.isInteger(n)&&n>=1&&n<=31)||w.day_from>w.day_through)return undefined;
  if(c.short_month_rule==='reject_nonexistent'&&w.day_through>28)return undefined;
  if(!((w.opens_at===null&&w.closes_at===null)||(hm(w.opens_at)&&hm(w.closes_at)&&w.opens_at<w.closes_at)))return undefined;
  a.push({day_from:w.day_from,day_through:w.day_through,opens_at:w.opens_at,closes_at:w.closes_at});
 }
 if(a[0].day_through>=a[1].day_from||[28,29,30,31].some(n=>Math.min(a[0].day_through,n)>=Math.min(a[1].day_from,n)))return undefined;
 return {short_month_rule:c.short_month_rule,windows:a};
}
export function normalizeRecurringReceipt(x,environment='staging'){
 if(!validLane(environment)||x?.schema!==1||x.environment!==environment||x.route!=='company_usd'||x.zone!=='Asia/Riyadh'||!rev(x.revision)||typeof x.configured!=='boolean'||NONE.some(k=>x[k]!==false))return null;
 const config=normalizeRecurringConfig(x.config);if(config===undefined||x.configured!==(config!==null))return null;
 const p=x.current_policy;if(!p||!rev(p.revision)||!validMinimumMinor(p.minimum_minor)||!validFeeBps(p.fee_bps)||['request_enabled','request_admitted','settlement_enabled','settlement_admitted'].some(k=>p[k]!==false))return null;
 const old=normalizeCompanyWindowRead({...x.existing_single_rule,route:'company_usd',zone:'Asia/Riyadh',changes_payout_gate:false});if(!old)return null;
 return {revision:x.revision,config,configured:x.configured,currentPolicy:{revision:p.revision,minimumMinor:p.minimum_minor,feeBps:p.fee_bps,requestEnabled:false,requestAdmitted:false,settlementEnabled:false,settlementAdmitted:false},oldRule:old};
}
function claims(s,actor,now,origin){try{
 if(s?.user?.id!==actor||typeof s.access_token!=='string')return null;const raw=s.access_token.split('.');if(raw.length!==3)return null;
 const b=raw[1].replace(/-/g,'+').replace(/_/g,'/');const c=JSON.parse(atob(b+'='.repeat((4-b.length%4)%4)));
 if(c.sub!==actor||c.iss!==origin+'/auth/v1'||c.role!=='authenticated'||c.is_anonymous!==false||!uuid(c.session_id)||!Number.isSafeInteger(c.exp)||c.exp*1000<=now)return null;
 return c;
}catch{return null}}
function reasonValid(reason){return typeof reason==='string'&&reason===reason.trim()&&reason.length>=8&&reason.length<=250&&!/[\x00-\x1f\x7f]/.test(reason)}
export function riyadhPreviewUtc(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))return null;
 const raw=value.slice(0,10),clock=value.slice(11);if(!hm(clock))return null;
 const date=new Date(raw+'T00:00:00Z');if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==raw)return null;
 const at=new Date(value+':00+03:00');return Number.isNaN(at.getTime())?null:at.toISOString();
}
export function createRecurringDraftApi({client,actorId,origin,environment,isCurrent,now=Date.now}){
 if(!validLane(environment)||origin!==laneOrigin[environment]||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actorId)||!client.auth?.getSession||typeof isCurrent!=='function')throw Error('Exact Founder lane context required');
 let boundSession=null;
 async function call(name,args){
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   if(!isCurrent())throw Error('Panel changed');
   const before=await client.auth.getSession(),s=before.data?.session,c=claims(s,actorId,now(),origin);
   if(before.error||!c||boundSession&&boundSession!==c.session_id||!isCurrent()||expired)throw Error('Account or session changed');
   if(!boundSession)boundSession=c.session_id;
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof q.abortSignal!=='function')throw Error('Protected cancellation unavailable');q=q.abortSignal(abort.signal);
   const r=await q,after=await client.auth.getSession(),a=claims(after.data?.session,actorId,now(),origin);
   if(r.error||after.error||!a||a.session_id!==boundSession||!isCurrent()||expired)throw Error('Draft result not verified');
   if(!normalizeRecurringReceipt(r.data,environment))throw Error('Unexpected current-lane draft receipt');
   return r.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Draft command timed out'));},15000)})])}
  finally{clearTimeout(timer);}
 }
 return Object.freeze({
  load:()=>call('owner_load_company_two_windows_draft_v1',{}),
  save:command=>{if(!command||!rev(command.expectedRevision)||!v4(command.id)||normalizeRecurringConfig(command.config)===undefined||!reasonValid(command.reason))throw Error('Exact draft command required');
   return call('owner_save_company_two_windows_draft_v1',{p_expected_revision:command.expectedRevision,p_request:command.id,p_config:normalizeRecurringConfig(command.config),p_reason:command.reason});},
  preview:(revision,at)=>{if(!rev(revision)||typeof at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(at)||Number.isNaN(Date.parse(at)))throw Error('Exact preview timestamp required');return call('owner_preview_company_two_windows_draft_v1',{p_expected_revision:revision,p_at:at});}
 });
}
export function createRecurringDraftController({api,newId=()=>globalThis.crypto.randomUUID(),isCurrent=()=>true,environment='staging'}){
 if(!validLane(environment))throw Error('Exact draft lane required');
 let current=null,pending=null,busy=false;
 const guard=()=>{if(busy||!isCurrent())throw Error('Draft operation unavailable')};
 const state=()=>({current:current&&copy(current),pending:pending!==null,busy});
 const checked=raw=>{const x=normalizeRecurringReceipt(raw,environment);if(!x)throw Error('Draft receipt not verified');return x};
 const consistent=(a,b)=>same(a.currentPolicy,b.currentPolicy)&&same(a.oldRule,b.oldRule);
 async function load(){guard();busy=true;try{const x=checked(await api.load());if(!isCurrent())throw Error('Panel changed');current=x;return state()}catch(e){current=null;throw e}finally{busy=false}}
 async function send(){
  if(!pending)throw Error('No pending exact draft command');
  busy=true;const cmd=pending;
  try{const raw=await api.save(copy(cmd.command)),r=checked(raw);
   const changed=!same(cmd.base.config,cmd.command.config);
   const expected=String(BigInt(cmd.command.expectedRevision)+(changed?1n:0n));
   if(raw.command_receipt!==true||raw.requires_current_reload!==true||raw.request_id!==cmd.command.id||raw.draft_changed!==changed||r.revision!==expected||!same(r.config,cmd.command.config)||!consistent(cmd.base,r))throw Error('Draft command receipt mismatch');
   const fresh=checked(await api.load());
   if(!isCurrent()||fresh.revision!==r.revision||!same(fresh.config,r.config)||!consistent(r,fresh))throw Error('Draft changed during reload');
   current=fresh;pending=null;return state();
  }catch{current=null;throw Error('Draft command outcome not verified. Do not send another command. Reload or retry the identical command only.')}
  finally{busy=false}
 }
 return Object.freeze({state,load,
  submit:(config,reason)=>{guard();if(pending||!current)throw Error('Load current draft or resolve the existing command first');const normalized=normalizeRecurringConfig(config);if(normalized===undefined||!reasonValid(reason))throw Error('Explicit valid draft and reason required');
   const id=newId();if(!v4(id))throw Error('Secure command ID unavailable');
   pending={base:copy(current),command:{id,expectedRevision:current.revision,config:copy(normalized),reason}};return send();},
  retry:()=>{guard();return send();},
  preview:async(at)=>{guard();if(pending||!current)throw Error('Load current verified draft first');busy=true;try{const base=current,raw=await api.preview(base.revision,at),r=checked(raw),p=raw.preview;
   if(!isCurrent()||r.revision!==base.revision||!same(r.config,base.config)||!consistent(base,r)||p?.configured!==r.configured||typeof p.would_match!=='boolean'||p.zone!=='Asia/Riyadh'||p.applies_to_requests!==false||p.activates_withdrawals!==false||!([28,29,30,31].includes(p.month_days))||!(p.would_match?[1,2].includes(p.window_index):p.window_index===null)||typeof p.local_at!=='string')throw Error('Preview not verified');return {configured:p.configured,match:p.would_match,window:p.window_index,localAt:p.local_at,monthDays:p.month_days};
  }catch(e){throw e}finally{busy=false}}
 });
}
export function mountRecurringCompanyDraft(root,{api,isCurrent,environment}){
 if(!root||!validLane(environment)||!api||typeof isCurrent!=='function')throw Error('Exact Founder draft lane only');
 const d=root.ownerDocument,el=(tag,text='')=>{const e=d.createElement(tag);e.textContent=text;return e;};
 const box=el('section');box.className='section card';const status=el('p');status.setAttribute('role','status');const current=el('p','Draft not loaded.'),result=el('p');
 const controller=createRecurringDraftController({api,environment,isCurrent:()=>box.isConnected&&isCurrent()});
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b};
 const input=(parent,label,type)=>{const l=el('label',label),i=el('input');i.type=type;l.append(i);parent.append(l);return i};
 const fields=el('fieldset');const mode=el('select');for(const [value,label] of [['','Choose short-month rule'],['reject_nonexistent','Use days 1–28 only (valid every month)'],['clamp_to_last_day','Clamp missing 29–31 to last day (no overlap)']]){const o=el('option',label);o.value=value;mode.append(o)}fields.append(mode);
 const rows=[];for(const n of [1,2]){const r=el('div');r.append(el('h4','Recurring window '+n));
  const from=input(r,'First calendar day 1–31','number'),through=input(r,'Last calendar day 1–31','number'),allDay=input(r,'All day (explicit)','checkbox'),opens=input(r,'Open time (Riyadh)','time'),closes=input(r,'Close time (Riyadh)','time');for(const x of [from,through]){x.min='1';x.max='31';x.step='1'}
  allDay.onchange=()=>{opens.disabled=closes.disabled=allDay.checked;if(allDay.checked){opens.value='';closes.value='';}};rows.push({from,through,allDay,opens,closes});fields.append(r);
 }
 const reason=input(fields,'Reason for draft edit (8–250 chars)','text');reason.maxLength=250;const confirm=input(fields,'Confirm metadata draft only: no request or payout activation','checkbox');
 const at=input(box,'Preview saved draft at Riyadh date/time','datetime-local');
 const currentText=x=>x?'Draft rev '+x.revision+' · '+(x.configured?'Two recurring windows saved as metadata':'Unconfigured — no dates set')+' · Company USD request/settlement OFF · '+currentCompanyTermsLabel(x.currentPolicy)+'. Existing rule rev '+x.oldRule.revision+'; monthly request cap '+(x.oldRule.monthlyMax===null?'not configured':x.oldRule.monthlyMax)+'.':'Draft unavailable or outcome unverified.';
 function fill(x){mode.value=x?.config?.short_month_rule||'';rows.forEach((r,i)=>{const w=x?.config?.windows[i];r.from.value=w?String(w.day_from):'';r.through.value=w?String(w.day_through):'';r.allDay.checked=!!w&&w.opens_at===null;r.opens.disabled=r.closes.disabled=r.allDay.checked;r.opens.value=w?.opens_at||'';r.closes.value=w?.closes_at||'';});reason.value='';confirm.checked=false;result.textContent=''}
 function nextConfig(){return normalizeRecurringConfig({short_month_rule:mode.value,windows:rows.map(r=>({day_from:r.from.value===''?0:Number(r.from.value),day_through:r.through.value===''?0:Number(r.through.value),opens_at:r.allDay.checked?null:r.opens.value,closes_at:r.allDay.checked?null:r.closes.value}))})}
 let running=false;
 async function run(action,refill=false){if(running||!isCurrent()||!box.isConnected)return;running=true;sync();try{const x=await action();if(!isCurrent()||!box.isConnected)return;if(refill&&!controller.state().pending)fill(controller.state().current);status.textContent=controller.state().pending?'Current draft loaded; unresolved command remains held. Retry the identical command only.':'Verified. Only draft metadata, no withdrawal change.';return x}catch(e){if(isCurrent()&&box.isConnected)status.textContent=e.message||'Draft result not verified.';}finally{running=false;sync();}}
 const loadBtn=button('Read current saved recurring draft',()=>void run(()=>controller.load(),true));
 const saveBtn=button('Save recurring draft only',()=>{const x=nextConfig();if(!confirm.checked||x===undefined||!reasonValid(reason.value.trim())){status.textContent='Choose two valid windows, explicit short-month rule, reason and confirmation.';return;}void run(()=>controller.submit(x,reason.value.trim()),true)});
 const clearBtn=button('Clear saved draft only',()=>{if(!confirm.checked||!reasonValid(reason.value.trim())){status.textContent='Confirm metadata-only clear and enter reason.';return;}void run(()=>controller.submit(null,reason.value.trim()),true)});
 const retryBtn=button('Retry identical unresolved draft command',()=>void run(()=>controller.retry(),true));
 const previewBtn=button('Preview saved draft at selected time',async()=>{const utc=riyadhPreviewUtc(at.value);if(!utc){status.textContent='Choose a valid Riyadh date and time.';return;}const p=await run(()=>controller.preview(utc));if(p&&isCurrent()&&box.isConnected)result.textContent=p.configured?(p.match?'Would match recurring window '+p.window:'Outside configured windows')+' · '+p.localAt+' Riyadh · Preview only.':'No recurring windows configured.';});
 function sync(){if(!isCurrent()||!box.isConnected)return;const s=controller.state();current.textContent=currentText(s.current);fields.disabled=running||s.busy||s.pending||!s.current;saveBtn.disabled=clearBtn.disabled=fields.disabled;loadBtn.disabled=running;retryBtn.hidden=!s.pending;retryBtn.disabled=running||!s.pending;previewBtn.disabled=running||s.pending||!s.current;}
 fields.append(saveBtn,clearBtn);box.prepend(el('h3','Official withdrawal recurring windows — '+(environment==='staging'?'Stage':'Production')+' draft'),el('p','Two monthly windows, not a limit of two requests. No dates are seeded. Saving only prepares draft metadata; the existing request rule, admission and payout stay unchanged.'),loadBtn,current,status,fields,retryBtn);box.append(previewBtn,result);root.replaceChildren(box);sync();
 return ()=>box.remove();
}
