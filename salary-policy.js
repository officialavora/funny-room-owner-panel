export function salaryAttendanceDraftTemplate(policy){
 const a=policy?.attendance_rule&&typeof policy.attendance_rule==='object'&&!Array.isArray(policy.attendance_rule)?policy.attendance_rule:null;
 const active=policy?.time_requirement_enabled===true,valid=Number.isInteger(policy?.valid_day_minutes)&&policy.valid_day_minutes>=1&&policy.valid_day_minutes<=1440?policy.valid_day_minutes:null;
 const counts=Array.isArray(policy?.tiers)?[...new Set(policy.tiers.map(t=>t.days).filter(d=>Number.isInteger(d)&&d>=0&&d<=31))]:[];
 return {enabled:active,mode:a&&['daily_minimum','total_minutes'].includes(a.mode)?a.mode:'',days:a&&Number.isInteger(a.minimum_qualifying_days)?String(a.minimum_qualifying_days):'',daily:a&&Number.isInteger(a.minimum_minutes_per_day)?String(a.minimum_minutes_per_day):'',total:a&&Number.isInteger(a.minimum_total_minutes)?String(a.minimum_total_minutes):'',room:a&&['own_room','other_rooms','any'].includes(a.room_scope)?a.room_scope:'',mute:a&&['muted','unmuted','any'].includes(a.mute_scope)?a.mute_scope:'',reference:valid,referenceDays:counts};
}
export function salaryAttendanceDraftSelectorsValid(mode,room,mute){
 return ['daily_minimum','total_minutes'].includes(mode)&&['own_room','other_rooms','any'].includes(room)&&['muted','unmuted','any'].includes(mute);
}
export function instantHostControls(gate){
 const known=gate?.worker==='usd-instant-host-v1'&&typeof gate.admitted==='boolean'&&typeof gate.panel_enabled==='boolean';
 const admitted=known&&gate.admitted,enabled=known&&gate.panel_enabled;
 return {known,checked:enabled,editable:admitted||enabled,allowOn:admitted,
  message:known?'Backend admission '+(admitted?'YES':'NO')+' • Panel '+(enabled?'ON':'OFF')+' • '+(admitted?(enabled?'Gates ON. Verify payout receipts.':'Payout paused.'):(enabled?'Payout held. Only OFF is available.':'Payout held until backend admission.')):'Server gate unknown.'};
}
const minorToUsd=value=>{const n=BigInt(value||0);return String(n/100n)+'.'+String(n%100n).padStart(2,'0');};
const parseUsdMinorInput=value=>{if(typeof value!=='string'||!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value))return null;const [whole,fraction='']=value.split('.');const n=BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));return n>0n&&n<=900000000000000n?n.toString():null;};
// Embedded in the existing Owner Salary staff-workspace cluster. No financial posting RPCs.
const firstCommissionRoles=Object.freeze([['agency_owner','Agency'],['bd','BD']]);
const commissionReadRpc='owner_get_first_month_commission_policy_v1';
const commissionSwitchRpc='owner_set_first_month_commission_policy_v1';
const commissionStandardRpc='owner_prepare_standard_commission_from_next_month_v1';
const commissionRevision=(v,{positive=false}={})=>{
 const s=typeof v==='number'&&Number.isSafeInteger(v)?String(v):v;
 return typeof s==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(s)&&BigInt(s)<=9223372036854775807n&&(!positive||s!=='0')?s:null;
};
const commissionTime=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
const commissionSaudiMonthBoundary=v=>{
 const at=commissionTime(v),local=at&&new Date(Date.parse(at)+10800000);
 return !!local&&local.getUTCDate()===1&&local.getUTCHours()===0&&local.getUTCMinutes()===0&&local.getUTCSeconds()===0&&local.getUTCMilliseconds()===0;
};
const commissionRiyadh=v=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(new Date(v))+' Saudi time';
export function parseFirstCommissionPolicy(v,expectedEnvironment){
 if(!['staging','production'].includes(expectedEnvironment)||v?.environment!==expectedEnvironment||typeof v.backend_ready!=='boolean'||typeof v.january_successor_attested!=='boolean'||v.bd_leader?.supported!==false||v.bd_leader?.effective_on!==false||v.bd_leader?.reason!=='no_payable_engine'||!v.roles||Object.keys(v.roles).length!==2)return null;
 const adopted=v.adopted_host_revision==null?null:commissionRevision(v.adopted_host_revision,{positive:true});
 if(v.adopted_host_revision!=null&&adopted===null)return null;
 const roles={};
 for(const [key] of firstCommissionRoles){
  if(!Object.hasOwn(v.roles,key))return null;
  const r=v.roles[key],rev=commissionRevision(r?.switch_version),host=r?.host_revision==null?null:commissionRevision(r.host_revision,{positive:true});
  if(typeof r?.requested_on!=='boolean'||typeof r?.effective_on!=='boolean'||rev===null||r.host_revision!=null&&host===null||r.last_change!=null&&!commissionTime(r.last_change)||r.ordinary_release_from!=null&&!commissionSaudiMonthBoundary(r.ordinary_release_from)
   ||(rev==='0'&&(r.last_change!=null||host!==null||r.requested_on))||(rev!=='0'&&(host===null||!commissionTime(r.last_change)))
   ||(r.effective_on&&(!r.requested_on||!v.backend_ready||!v.january_successor_attested||(adopted!==null&&host!==adopted))))return null;
  roles[key]={requested:r.requested_on,effective:r.effective_on,revision:rev,hostRevision:host,ordinarySince:commissionTime(r.ordinary_release_from)};
 }
 return {environment:expectedEnvironment,ready:v.backend_ready,january:v.january_successor_attested,adopted,roles};
}
export function mountFirstCommissionControls({anchor,rpc,live,environment,isPageBusy}){
 if(!anchor||anchor.parentElement?.querySelector('#firstCommissionPolicyControls'))throw Error('Expected exactly one staff Salary anchor');
 anchor.insertAdjacentHTML('afterend','<section id="firstCommissionPolicyControls" class="salary-attendance" aria-labelledby="firstCommissionHeading"><h4 id="firstCommissionHeading">Agency and BD • First approved Saudi month</h4><p id="firstCommissionProof" role="status">Reading verified backend policy…</p><p>The waiver applies only to qualifying activity in the first approved Saudi calendar month, after the rule is enabled. It does not apply to previous approvals or restart on rejoining.</p><p>BDM: not available. No payout engine is installed.</p>'+firstCommissionRoles.map(([key,label])=>'<fieldset data-first-commission-role="'+key+'"><legend>'+label+'</legend><p data-role-state role="status"></p><label>First-month waiver action <select data-switch-action disabled><option value="">Select an action</option><option value="on">Turn waiver ON</option><option value="off">Turn waiver OFF</option></select></label><label>Waiver audit reason <input data-switch-reason minlength="5" maxlength="250" disabled></label><label><input type="checkbox" data-switch-confirm disabled> Confirm this waiver change for '+label+'</label><button class="mini" type="button" data-switch-submit disabled>Save waiver change</button><p data-ordinary-state role="status"></p><label>Separate ordinary release audit reason <input data-standard-reason minlength="8" maxlength="120" disabled></label><label><input type="checkbox" data-standard-confirm disabled> Authorize this role from the next full Saudi month at its usual minimum</label><button class="mini" type="button" data-standard-submit disabled>Authorize ordinary release</button><p data-result role="status"></p></fieldset>').join('')+'</section>');
 const section=anchor.nextElementSibling, proof=section.querySelector('#firstCommissionProof');
 const row=key=>section.querySelector('[data-first-commission-role="'+key+'"]');
 const el=(key,k)=>row(key).querySelector('[data-'+k+']');
 const stillLive=()=>typeof live==='function'&&live()&&section.isConnected;
 const text=(key,k,m)=>{el(key,k).textContent=m;};
 const onoff=v=>v?'ON':'OFF';
 const validReason=(v,min,max)=>v.length>=min&&v.length<=max;
 let state=null,busy=false,uncertain=false;
 const modeDrafts=mountCommissionModeDrafts({section,rpc,live:stillLive,environment,isPageBusy:()=>busy||isPageBusy()});
 function invalidateConfirmations(key){
  el(key,'switch-confirm').checked=false;el(key,'standard-confirm').checked=false;
 }
 function setDefaults(key){
  el(key,'switch-action').value='';el(key,'switch-reason').value='';el(key,'standard-reason').value='';
  invalidateConfirmations(key);
 }
 function sync(){
  if(!stillLive())return;
  for(const [key] of firstCommissionRoles){
   const r=state?.roles[key],blocked=busy||uncertain||!r||isPageBusy();
   const action=el(key,'switch-action'), choice=action.value;
   const canOn=!!r&&!r.effective&&state.ready&&state.january;
   const canOff=!!r&&r.requested;
   action.querySelector('[value="on"]').disabled=!canOn;
   action.querySelector('[value="off"]').disabled=!canOff;
   const switchOK=!blocked&&((choice==='on'&&canOn)||(choice==='off'&&canOff));
   const stdOK=!blocked&&state.ready&&state.january&&state.adopted!==null&&r.ordinarySince===null;
   action.disabled=blocked||!(canOn||canOff);
   el(key,'switch-reason').disabled=!switchOK;
   el(key,'switch-confirm').disabled=!switchOK||!validReason(el(key,'switch-reason').value.trim(),5,250);
   el(key,'switch-submit').disabled=el(key,'switch-confirm').disabled||!el(key,'switch-confirm').checked;
   el(key,'standard-reason').disabled=!stdOK;
   el(key,'standard-confirm').disabled=!stdOK||!validReason(el(key,'standard-reason').value.trim(),8,120);
   el(key,'standard-submit').disabled=el(key,'standard-confirm').disabled||!el(key,'standard-confirm').checked;
  }
  modeDrafts.sync();
 }
 const read=async()=>{
  const result=parseFirstCommissionPolicy(await rpc(commissionReadRpc),environment);
  if(!stillLive()||!result)throw Error('Commission readback could not be bound to this Owner Panel.');
  return result;
 };
 function render(s){
  state=s;uncertain=false;
  proof.textContent='Backend '+(s.ready?'ready':'held')+' • January successor '+(s.january?'verified':'not verified')+'. '+(!s.january?'ON and ordinary authorization are unavailable. ':'')+'Asia/Riyadh.';
  for(const [key] of firstCommissionRoles){
   const r=s.roles[key];setDefaults(key);
   text(key,'role-state','Requested '+onoff(r.requested)+' • Effective '+onoff(r.effective)+' • Switch revision '+r.revision+'.');
   text(key,'ordinary-state',r.ordinarySince?'Ordinary release authorized from '+commissionRiyadh(r.ordinarySince)+'. Usual minimum applies.':s.adopted===null?'Ordinary release unverified: active Host revision is unavailable.':'Ordinary release not authorized. Waiver ON does not authorize it.');
  }
  sync();
 }
 async function refresh(){
  if(busy||!stillLive())return;
  busy=true;state=null;
  for(const [key] of firstCommissionRoles){setDefaults(key);text(key,'result','');}
  sync();
  try{render(await read());}
  catch{if(stillLive()){
   uncertain=true;proof.textContent='Commission settings unavailable or unverified. No change was sent.';
   for(const [key] of firstCommissionRoles){text(key,'role-state','Requested and effective state unverified.');text(key,'ordinary-state','Ordinary authorization unverified.');}
  }}finally{busy=false;sync();}
 }
 async function save(key,kind){
  if(!stillLive()||busy||uncertain||isPageBusy()||!firstCommissionRoles.some(([role])=>role===key))return;
  sync();
  if(el(key,kind+'-submit').disabled||!state)return;
  const before=state,requested=el(key,'switch-action').value==='on',rid=before.roles[key].revision;
  const reason=el(key,kind+'-reason').value.trim();
  busy=true;sync();
  try{
   if(!stillLive())return;
   if(kind==='switch'){
    const response=parseFirstCommissionPolicy(await rpc(commissionSwitchRpc,{a_role:key,a_enabled:requested,a_expected:rid,a_reason:reason}),environment);
    const observed=await read();
    const projection=s=>s&&s.roles[key].requested===requested&&(!requested?!s.roles[key].effective:true)&&BigInt(s.roles[key].revision)>BigInt(rid)&&s.roles[key].ordinarySince===before.roles[key].ordinarySince;
    if(!projection(response)||!projection(observed)||response.roles[key].revision!==observed.roles[key].revision||response.roles[key].effective!==observed.roles[key].effective)throw Error('Unverified change');
    render(observed);text(key,'result','Waiver verified: requested '+onoff(requested)+', effective '+onoff(observed.roles[key].effective)+'.');
   }else if(kind==='standard'){
    const receipt=await rpc(commissionStandardRpc,{a_role:key,a_expected_host_revision:before.adopted,a_reason:reason});
    const observed=await read(),at=commissionTime(receipt?.effective_from);
    if(receipt?.status!=='prepared_role_authority'||receipt.role!==key||receipt.paid!==false||!at||!commissionSaudiMonthBoundary(at)||observed.roles[key].ordinarySince!==at||observed.adopted!==before.adopted||observed.roles[key].revision!==rid)throw Error('Unverified authorization');
    render(observed);text(key,'result','Ordinary release authorization verified for '+commissionRiyadh(at)+'. No amount posted by this control.');
   }
  }catch{if(stillLive()){
   uncertain=true;invalidateConfirmations(key);
   proof.textContent='Outcome unconfirmed. Refresh to verify before making another change.';
   text(key,'result','Do not retry from the prior values.');
  }}finally{busy=false;sync();}
 }
 for(const [key] of firstCommissionRoles){
  for(const kind of ['switch','standard']){
   const listener=()=>{el(key,kind+'-confirm').checked=false;sync();};
   el(key,kind+'-reason').oninput=listener;
   el(key,kind+'-confirm').onchange=sync;
   el(key,kind+'-submit').onclick=()=>save(key,kind);
   if(kind==='switch')el(key,'switch-action').onchange=listener;
  }
 }
 sync();
 return {refresh:()=>Promise.all([refresh(),modeDrafts.refresh()]),sync:()=>{sync();modeDrafts.sync();}};
}

// Founder-only controls for the same versioned salary backend used by the app.
export async function showSalaryPolicy({root,client,isCurrent,toast}){
 const origin=client?.supabaseUrl?.replace(/\/$/,'');
 const environment=new Map([['https://supaxsiylqysvzutwjrw.supabase.co','Staging'],['https://zspcgyhchaqpiyujyxqp.supabase.co','Production']]).get(origin);
 if(!environment||!isCurrent())return;
 const sessionMatches=(session,actor)=>{try{const t=session?.access_token?.split('.');if(t?.length!==3||session.user?.id!==actor)return false;const c=JSON.parse(atob(t[1].replace(/-/g,'+').replace(/_/g,'/')));return c.iss===origin+'/auth/v1'&&c.sub===actor&&c.is_anonymous!==true&&c.is_anonymous!=='true';}catch{return false;}};
 const initial=await client.auth.getSession(),actorId=initial.data?.session?.user?.id;
 if(initial.error||!actorId||!sessionMatches(initial.data?.session,actorId)||!isCurrent())return;
 const live=()=>isCurrent()&&root.isConnected!==false&&client.supabaseUrl?.replace(/\/$/,'')===origin;
 const rpc=async(name,args={})=>{
  const before=await client.auth.getSession(),session=before.data?.session;
  if(before.error||!sessionMatches(session,actorId)||!live())throw Error('Session changed. Reopen salary controls.');
  const result=await client.rpc(name,args).setHeader('Authorization',`Bearer ${session.access_token}`);
  const after=await client.auth.getSession();
  if(after.error||!sessionMatches(after.data?.session,actorId)||after.data?.session?.access_token!==session.access_token||!live())throw Error('Result unconfirmed after session change. Reopen this control.');
  if(result.error)throw result.error;return result.data;
 };
 root.innerHTML='<section class="card"><h3>Host &amp; Agency Salary</h3><p>Normal gifts count 100%; Lucky gift counting is editable by policy. Salary uses the highest fully completed target. Paid records are retained.</p><p id="salaryStatus" role="status">Loading policy…</p><div class="actions"><button id="salaryReload" class="mini">Refresh</button><button id="salaryAuto" class="mini" disabled>Automatic release</button><button id="salaryPause" class="mini" disabled>Salary operations</button></div><p id="salaryCurrentPolicy" class="salary-current-policy" role="status">Loading current effective rate…</p><fieldset class="salary-attendance"><legend>Current Global Monthly Lucky gift counting</legend><p>Forward only. Normal gifts stay at 100%. This changes new eligible events only; it does not change payout gates, earlier records, or future policy templates.</p><label>Effective Lucky counting (%)<input id="salaryLuckyNow" type="number" min="0" max="100" step="0.01" disabled></label><label>Audit reason<input id="salaryLuckyReason" minlength="3" maxlength="300" disabled></label><button id="salaryLuckySave" class="primary" disabled>Save rate for new activity</button><p id="salaryLuckyStatus" role="status">Loading effective Lucky rate…</p></fieldset><fieldset class="salary-attendance"><legend>Agency commission release minimum</legend><p>Applies to aggregate earned Agency commission. A new rule applies to periods ending after its server timestamp, including the open period; it does not rewrite closed periods or posted receipts.</p><p id="agencyStatus" role="status">Reading Agency rule…</p><label>Aggregate minimum in USD<input id="agencyMin" type="number" min="0" max="1000000000000" step="0.01" disabled></label><label><input id="agencyOn" type="checkbox" disabled> Enforce minimum</label><label><input id="agencyConfirm" type="checkbox" disabled> Confirm audited change for this environment</label><button id="agencySave" class="primary" disabled>Save Agency rule</button></fieldset><h4>Schedule a future policy</h4><p>This section is for future country and schedule templates. It does not show the current Host payout mode. See the server-verified Global Instant Host gate below. Editing never rewrites paid history.</p><label>Existing program template<select id="salaryTemplate" disabled></select></label><label>Country code (* = global)<input id="salaryCountry" value="*" disabled></label><label>Cycle<select id="salaryCycle" disabled><option value="monthly">Monthly</option><option value="weekly">Weekly</option><option value="daily">Daily</option></select></label><label>Timezone<input id="salaryZone" value="Asia/Riyadh" disabled></label><label>Future effective date<input id="salaryDate" type="date" disabled></label><label>Country rule active<select id="salaryActive" disabled><option value="true">Active</option><option value="false">Inactive: inherit global</option></select></label><label>Policy: targets, salaries and optional future conditions<textarea id="salaryJson" rows="18" spellcheck="false" disabled></textarea></label><label>Lucky gift counting (%)<input id="salaryLuckyPercent" type="number" min="0" max="100" step="0.01" value="20" disabled></label><p>Normal gifts remain 100%. Lucky gifts use this policy percentage.</p><fieldset class="salary-attendance"><legend>Host personal activity timing • future policy only</legend><p id="salaryAttendanceReference" role="status">Reading selected policy attendance reference…</p><p>Personal activity only; Agency Owner team statistics are separate. Agency-specific room authorization is not supported by the existing historical attendance proof and is not selectable.</p><label><input id="salaryTimeEnabled" type="checkbox" disabled> Require room-time eligibility before salary is earned</label><div class="salary-attendance-grid"><label>Timing rule<select id="salaryTimeMode" disabled><option value="">Choose timing rule</option><option value="daily_minimum">Minimum time each qualifying day</option><option value="total_minutes">Total qualifying time in the period</option></select></label><label>Qualifying days required<input id="salaryMinDays" type="number" min="1" max="31" placeholder="Not configured" disabled></label><label>Minimum minutes each day<input id="salaryMinDayMinutes" type="number" min="1" max="1440" placeholder="Not configured" disabled></label><label>Total minutes required<input id="salaryMinTotalMinutes" type="number" min="0" max="44640" placeholder="Not configured" disabled></label><label>Room scope<select id="salaryRoomScope" disabled><option value="">Choose eligible room scope</option><option value="any">Any eligible room (your own verified activity)</option><option value="own_room">Own room only (your own activity)</option><option value="other_rooms">Other rooms only (your own activity; not specifically Agency rooms)</option></select></label><label>Count presence<select id="salaryMuteScope" disabled><option value="">Choose mute policy</option><option value="any">Muted and unmuted</option><option value="unmuted">Unmuted only</option><option value="muted">Muted only</option></select></label></div><p>Example: in a monthly cycle, 15 qualifying days × 120 minutes = 30 hours, or 15 × 60 minutes = 15 hours. Total-time mode can require 1,800 minutes across those 15 days. Server room/mute tracking starts when deployed; older time is not reconstructed.</p></fieldset><fieldset class="salary-attendance"><legend>BD commission • future policy</legend><div class="salary-attendance-grid"><label>Effective month<input id="bdMonth" type="month" disabled></label><label>BD rate (%)<input id="bdRate" type="number" min="0" max="100" step="0.0001" value="5" disabled></label><label>Minimum BD amount (USD)<input id="bdMinimum" type="number" min="0" step="0.01" value="300" disabled></label><label>Apply minimum to<select id="bdMinimumBasis" disabled><option value="bd_commission">BD commission amount</option><option value="agency_commission">Eligible base amount</option></select></label><label>Agency commission source<select id="bdSource" disabled><option value="earned_before_minimum">Earned before agency minimum</option><option value="agency_payout">Agency payout only</option></select></label><label><input id="bdEnabled" type="checkbox" disabled> Enable BD calculation for this future month</label></div><p>BD base follows eligible Host salary plus earned Agency commission. USD release stays separate from the legacy coin payout gate.</p><button id="bdSave" class="primary" disabled>Save future BD policy</button><p id="bdStatus" role="status">Load a future month to edit BD settings.</p></fieldset><fieldset class="salary-attendance"><legend>Role and target catalogue • Founder draft</legend><p>Manage supported salary roles, host targets, USD amounts, cadence, and percentage rules here. The server currently marks this catalogue payable=false, so saving records a versioned draft and does not release income.</p><label>Role / salary catalogue JSON<textarea id="salaryCatalogueDraft" rows="14" spellcheck="false" disabled></textarea></label><label>Reason for this version<input id="salaryCatalogueReason" maxlength="500" disabled></label><button id="salaryCatalogueSave" class="primary" disabled>Save catalogue draft</button><p id="salaryCatalogueStatus" role="status">Loading versioned catalogue…</p><p>Server validation presently accepts up to 40 target tiers and 11 staff roles, with rate fields up to 100%. These are backend schema bounds, not per-user restrictions; unsupported role keys or values outside those bounds need a separately reviewed server schema change.</p></fieldset><fieldset class="salary-attendance"><legend>USD salary → Merchant coin withdrawal</legend><p>Uses only released My Income. The server reserves USD once per request. Merchant CREDIT COINS credits the saved coin rate and bonus; reject/cancel refunds the held USD.</p><label><input id="usdMerchantEnabled" type="checkbox" disabled> Allow USD → Merchant coin withdrawal</label><div class="salary-attendance-grid"><label>Coins per $1<input id="usdMerchantRate" type="number" min="1" max="900000000000000" step="1" value="1000000" disabled></label><label>Merchant bonus (%)<input id="usdMerchantBonus" type="number" min="0" max="100" step="0.01" value="0" disabled></label><label>Minimum USD<input id="usdMerchantMin" type="number" min="0.01" step="0.01" value="1.00" disabled></label><label>Maximum USD<input id="usdMerchantMax" type="number" min="0.01" step="0.01" value="9000000000000.00" disabled></label></div><label>Reason for this change<input id="usdMerchantReason" maxlength="500" disabled></label><button id="usdMerchantSave" class="primary" disabled>Save USD withdrawal route</button><p id="usdMerchantStatus" role="status">Loading USD withdrawal policy…</p></fieldset><fieldset class="salary-attendance"><legend>USD instant Host salary • live gate</legend><p>Eligible non-refunded Host gifts are queued by the server and, at configured target tiers, posted as USD to My Income. This audited gate is separate from legacy coin salary. The status below is read from this environment’s server. Future templates do not turn this gate on or off.</p><label><input id="usdInstantEnabled" type="checkbox" disabled> Enable automatic USD Host earnings</label><label>Audit reason<input id="usdInstantReason" minlength="5" maxlength="250" disabled></label><button id="usdInstantToggle" class="primary" disabled>Save USD Host earning gate</button><p id="usdInstantStatus" role="status">Loading USD Host gate…</p></fieldset><fieldset class="salary-attendance"><legend>USD closed-period payroll • Agency / BD</legend><p>Closed-cycle Host/Agency/BD salary records use the USD payroll ledger. Host amounts already posted by the instant route are reconciled as advances to prevent duplicate credit.</p><label><input id="usdPeriodEnabled" type="checkbox" disabled> Enable automatic USD period materialization and release</label><label>Audit reason<input id="usdPeriodReason" minlength="5" maxlength="250" disabled></label><button id="usdPeriodToggle" class="primary" disabled>Save USD period release gate</button><p id="usdPeriodStatus" role="status">Loading USD period gate…</p></fieldset><fieldset class="salary-attendance"><legend>USD salary schedule • versioned draft</legend><p>The current server API saves and previews future USD salary schedule drafts only. It returns activates_payroll=false; this control cannot create periods or release salary.</p><label>Schedule scope (* = global; country = ISO code)<input id="usdScheduleScope" value="*" maxlength="2" disabled></label><label>Cycle<select id="usdScheduleCadence" disabled><option value="instant">Instant</option><option value="after_24_hours">After 24 hours</option><option value="weekly">Weekly</option><option value="every_10_days">Every 10 days</option><option value="every_15_days">Every 15 days</option><option value="monthly">Monthly</option><option value="one_time">One time</option></select></label><label>Enabled for future draft<input id="usdScheduleEnabled" type="checkbox" disabled></label><label>Starts at<input id="usdScheduleStarts" type="datetime-local" disabled></label><label>Timezone<input id="usdScheduleZone" value="Asia/Riyadh" disabled></label><label>Host eligible coin target<input id="usdScheduleTarget" type="number" min="1" max="900000000000000" disabled></label><label>Host salary in cents<input id="usdScheduleSalary" type="number" min="1" max="900000000000000" step="1" disabled></label><label>Preview country<input id="usdSchedulePreviewCountry" value="SA" maxlength="2" disabled></label><label>Reason<input id="usdScheduleReason" minlength="3" maxlength="250" disabled></label><div class="actions"><button id="usdScheduleSave" class="primary" disabled>Save USD schedule draft</button><button id="usdScheduleRemove" class="mini" disabled>Remove future schedule</button><button id="usdSchedulePreview" class="mini" disabled>Preview match</button></div><p id="usdScheduleStatus" role="status">Loading USD schedule drafts…</p></fieldset><p>During continuing Global Instant Host authority, future table edits are recorded for review; current and pinned successor terms stay unchanged. Country and settlement execution require separate authority.</p><label>Future policy review reason<input id="salaryProgramReviewReason" minlength="8" maxlength="250"></label><div class="actions"><button id="salarySave" class="primary" disabled>Save future policy</button><button id="salaryRemove" class="mini" disabled>Remove selected future program</button></div><p id="salaryProgramReviewStatus" role="status">Checking salary review status…</p><label>Separate approval reason<input id="salaryProgramApprovalReason" minlength="8" maxlength="250"></label><button id="salaryProgramApprove" class="mini" disabled>Approve saved review (no activation)</button></section>';
 const q=id=>root.querySelector('#'+id),status=q('salaryStatus');let busy=false,uncertain=false,programs=[],auto=null,ops=null,bdData=null,catalogueData=null,bdSelectedVersion=0,usdScheduleData=null,usdScheduleDrafts=[],usdRouteData=null,usdRouteReady=false,instantGateData=null,instantGateReady=false,periodGateData=null,periodGateReady=false;
 const ids=['salaryPause','salaryTemplate','salaryCountry','salaryCycle','salaryZone','salaryDate','salaryActive','salaryJson','salaryLuckyPercent','salaryTimeEnabled','salaryTimeMode','salaryMinDays','salaryMinDayMinutes','salaryMinTotalMinutes','salaryRoomScope','salaryMuteScope','bdMonth','bdRate','bdMinimum','bdMinimumBasis','bdSource','bdEnabled','bdSave','salaryCatalogueDraft','salaryCatalogueReason','salaryCatalogueSave','usdScheduleScope','usdScheduleCadence','usdScheduleEnabled','usdScheduleStarts','usdScheduleZone','usdScheduleTarget','usdScheduleSalary','usdSchedulePreviewCountry','usdScheduleReason','usdScheduleSave','usdScheduleRemove','usdSchedulePreview','usdMerchantEnabled','usdMerchantRate','usdMerchantBonus','usdMerchantMin','usdMerchantMax','usdMerchantReason','usdMerchantSave','usdInstantEnabled','usdInstantReason','usdInstantToggle','usdPeriodEnabled','usdPeriodReason','usdPeriodToggle','salarySave','salaryRemove'];
 const disable=()=>{syncStaffButtons();syncCutover();agencyIds.forEach(id=>{q(id).disabled=!agencyAllowed||busy||uncertain||!agency;});luckyIds.forEach(id=>{q(id).disabled=busy||uncertain||!lucky?.editable_now;});ids.forEach(id=>{q(id).disabled=busy||uncertain||!auto;});['usdInstantEnabled','usdInstantReason','usdInstantToggle'].forEach(id=>{q(id).disabled=busy||uncertain||!auto||!instantGateReady;});['usdPeriodEnabled','usdPeriodReason','usdPeriodToggle'].forEach(id=>{q(id).disabled=busy||uncertain||!auto||!periodGateReady;});q('salaryReload').disabled=busy;['usdMerchantEnabled','usdMerchantRate','usdMerchantBonus','usdMerchantMin','usdMerchantMax','usdMerchantReason','usdMerchantSave'].forEach(id=>{q(id).disabled=busy||uncertain||!auto||!usdRouteReady;});q('salarySave').textContent=instantGateData?.admitted||instantGateData?.panel_enabled?'Save future review only':'Save future policy';q('salaryProgramApprove').disabled=busy||uncertain||!auto||catalogueData?.draft?.schema!=='fr.salary-program-review.v2'||catalogueData?.draft?.reviewState!=='saved_review_only';q('salaryRemove').disabled=busy||uncertain||!programs.some(p=>p.id===q('salaryTemplate').value&&Date.parse(p.effective_at)>Date.now());const d=usdScheduleDrafts.find(x=>x.scope===q('usdScheduleScope').value.trim().toUpperCase());q('usdScheduleRemove').disabled=busy||uncertain||!auto||!d||d.removed||!d.starts_at||Date.parse(d.starts_at)<=Date.now();gateScheduleWidgets();};
 const renderCurrentPolicy=()=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const month=parts.year+'-'+parts.month+'-01';const versions=Array.isArray(ops?.versions)?ops.versions:[];const current=versions.filter(x=>typeof x.effective_month==='string'&&x.effective_month<=month).sort((a,b)=>a.effective_month.localeCompare(b.effective_month)).at(-1);const tier=current?.policy?.tiers?.find(x=>Number(x.target)===5000000);const usd=String.fromCharCode(36);q('salaryCurrentPolicy').textContent=tier?'Current effective '+current.effective_month+': 5,000,000 eligible coins = Host '+usd+Number(tier.host_usd).toFixed(2)+' • Agency '+usd+Number(tier.agent_usd).toFixed(2)+' • '+(ops.enabled?'salary operations ON':'salary operations OFF')+'. Automatic release remains '+(auto?.enabled?'ON':'OFF')+'.':'Current effective USD salary rate unavailable; refresh or inspect the backend.';};
 const template=()=>{const p=programs.find(x=>x.id===q('salaryTemplate').value);if(!p)return;q('salaryCountry').value=p.country_scope;q('salaryCycle').value=p.cycle;q('salaryZone').value=p.timezone;q('salaryActive').value=String(p.active);q('salaryJson').value=JSON.stringify(p.policy,null,2);q('salaryLuckyPercent').value=String(p.policy?.lucky_percent??20);const a=salaryAttendanceDraftTemplate(p.policy);q('salaryTimeEnabled').checked=a.enabled;q('salaryTimeMode').value=a.mode;q('salaryMinDays').value=a.days;q('salaryMinDayMinutes').value=a.daily;q('salaryMinTotalMinutes').value=a.total;q('salaryRoomScope').value=a.room;q('salaryMuteScope').value=a.mute;q('salaryAttendanceReference').textContent=(a.enabled?'Selected template attendance rule ON; review exact terms.':'Selected template attendance rule OFF. No minimum days or hours is enforced.')+(a.reference!==null?' Reference valid day: '+a.reference+' minutes; tier day references '+a.referenceDays.join(' / ')+'.':'')+(!a.enabled?' These reference values are not mandatory salary qualifications.':'');disable();};
 const luckyIds=['salaryLuckyNow','salaryLuckyReason','salaryLuckySave'];
 let lucky=null;
 const luckyStatus=q('salaryLuckyStatus');
 const luckyShape=(x,id)=>x?.program_id===id&&x.scope==='*'&&typeof x.editable_now==='boolean'&&typeof x.revision==='string'&&/^(0|[1-9]\d{0,18})$/.test(x.revision)&&BigInt(x.revision)<=9223372036854775807n&&typeof x.effective_at==='string'&&Number.isFinite(Date.parse(x.effective_at))&&typeof x.lucky_percent==='number'&&x.lucky_percent>=0&&x.lucky_percent<=100&&x.normal_percent===100;
 const selectLucky=p=>p.filter(x=>x?.country_scope==='*'&&x.cycle==='monthly'&&x.active===true&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(x.id)&&Number.isFinite(Date.parse(x.effective_at))&&Date.parse(x.effective_at)<=Date.now()).sort((a,b)=>Date.parse(b.effective_at)-Date.parse(a.effective_at))[0];
 const showLucky=x=>{lucky=x;q('salaryLuckyNow').value=String(x.lucky_percent);q('salaryLuckyReason').value='';luckyStatus.textContent='Effective Lucky counting: '+x.lucky_percent+'% • revision '+x.revision+' • '+new Date(x.effective_at).toISOString()+(x.editable_now?'':' • read-only');};
 const readLucky=async p=>{
  lucky=null;q('salaryLuckyNow').value='';q('salaryLuckyReason').value='';luckyStatus.textContent='Reading effective Lucky rate…';
  try{const current=Array.isArray(p)&&selectLucky(p);if(!current)throw Error();
   const x=await rpc('owner_read_salary_lucky_rate_v1',{p_program:current.id});
   if(!luckyShape(x,current.id)||!live())throw Error();showLucky(x);
  }catch{if(live())luckyStatus.textContent='Effective Lucky rate unavailable. Refresh before editing.';}
 };
 q('salaryLuckySave').onclick=async()=>{
  if(busy||uncertain||!live()||!lucky?.editable_now)return;
  const before=lucky,raw=q('salaryLuckyNow').value.trim(),percent=Number(raw),reason=q('salaryLuckyReason').value.trim();
  if(!/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$|^100(?:\.0{1,2})?$/.test(raw)||[...reason].length<3||[...reason].length>300){luckyStatus.textContent='Enter 0–100%, up to two decimal places, and an audit reason of 3–300 characters.';return;}
  if(percent===before.lucky_percent){luckyStatus.textContent='No rate change to save.';return;}
  busy=true;disable();
  try{
   const saved=await rpc('owner_set_salary_lucky_rate_v1',{p_program:before.program_id,p_expected_revision:before.revision,p_percent:percent,p_reason:reason});
   const confirmed=await rpc('owner_read_salary_lucky_rate_v1',{p_program:before.program_id});
   if(!luckyShape(saved,before.program_id)||!luckyShape(confirmed,before.program_id)||!confirmed.editable_now||!saved.editable_now||saved.lucky_percent!==percent||confirmed.lucky_percent!==percent||BigInt(saved.revision)<=BigInt(before.revision)||confirmed.revision!==saved.revision||confirmed.effective_at!==saved.effective_at)throw Error();
   showLucky(confirmed);
  }catch{if(live()){lucky=null;luckyStatus.textContent='Save outcome unconfirmed. Refresh the server rate before another change.';}}
  finally{busy=false;if(live())disable();}
 };
 const agencyAllowed=Boolean(environment), agencyIds=['agencyMin','agencyOn','agencyConfirm','agencySave'];
 const agencyStatus=q('agencyStatus'), rpcAgency='owner_agency_commission_release_rule_v2';
 let agency=null;
 const validAgency=x=>x?.actor_id===actorId&&Number.isSafeInteger(x.current?.version)&&x.current.version>=0&&typeof x.current.enabled==='boolean'&&typeof x.current.minimum_usd==='number'&&x.current.minimum_usd>=0&&x.current.minimum_usd<=1e12&&(x.current.version===0?!x.current.enabled:Number.isFinite(Date.parse(x.current.effective_from)));
 const readAgency=()=>rpc(rpcAgency,{p_minimum_usd:null,p_enabled:null,p_expected_version:null});
 const showAgency=x=>{agency=x.current;q('agencyMin').value=String(agency.minimum_usd);q('agencyOn').checked=agency.enabled;q('agencyConfirm').checked=false;agencyStatus.textContent=(agency.version===0?'No current rule. Displayed server default is not active.':'Revision '+agency.version+' • '+(agency.enabled?'Minimum '+agency.minimum_usd+' USD':'Minimum OFF')+' • '+new Date(agency.effective_from).toISOString())+(agencyAllowed?'':' • Read-only');};
 const loadAgency=async()=>{agency=null;try{const x=await readAgency();if(!validAgency(x))throw Error();if(live())showAgency(x);}catch{if(live())agencyStatus.textContent='Agency rule unavailable. No edit allowed.';}};
 q('agencySave').onclick=async()=>{
  if(!agencyAllowed||busy||uncertain||!agency||!live())return;
  const before=agency,raw=q('agencyMin').value.trim(),amount=Number(raw),enabled=q('agencyOn').checked;
  if(!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(raw)||amount>1e12||!q('agencyConfirm').checked){agencyStatus.textContent='Enter a valid USD minimum and confirm the audited change for this environment.';return;}
  if(before.minimum_usd===amount&&before.enabled===enabled){agencyStatus.textContent='No Agency rule change to save.';return;}
  busy=true;disable();
  try{const saved=await rpc(rpcAgency,{p_minimum_usd:amount,p_enabled:enabled,p_expected_version:before.version}),read=await readAgency();
   if(!validAgency(saved)||!validAgency(read)||[saved,read].some(x=>x.current.version!==before.version+1||x.current.minimum_usd!==amount||x.current.enabled!==enabled)||saved.current.effective_from!==read.current.effective_from)throw Error();
   if(live())showAgency(read);
  }catch{if(live()){agency=null;agencyStatus.textContent='Save outcome unconfirmed. Refresh the server rule before retrying.';}}
  finally{busy=false;if(live())disable();}
 };
 let firstCommission={refresh:async()=>{},sync:()=>{}};
 const load=async()=>{if(busy||!live())return;busy=true;lucky=null;disable();const commissionLoad=firstCommission.refresh();
  const agencyLoad=loadAgency(),staffLoad=readStaff(),cutoverLoad=loadCutover();
  const readPrograms=rpc('owner_salary_programs_v1'), luckyLoad=readPrograms.then(readLucky,()=>readLucky(null));
  try{
  const [p,a,o,b,catalogue,usdSchedule,usdRouteResult,instantGateResult,periodGateResult]=await Promise.all([readPrograms,rpc('owner_salary_auto_release_v1'),rpc('owner_host_agency_salary_policy_v1'),rpc('owner_bd_commission_policy_v1'),rpc('owner_load_salary_catalogue_draft_v1'),rpc('owner_read_usd_salary_schedule_drafts_v2'),rpc('owner_load_usd_merchant_withdrawal_policy_v1').then(data=>({data})).catch(error=>({error})),rpc('owner_usd_instant_salary_gate_v1').then(data=>({data})).catch(error=>({error})),rpc('owner_usd_period_release_gate_v1').then(data=>({data})).catch(error=>({error}))]);if(!live())return;
  if(!Array.isArray(p)||typeof a?.enabled!=='boolean'||typeof o?.enabled!=='boolean'||!Array.isArray(b?.versions)||!b?.template||!Number.isSafeInteger(catalogue?.revision)||catalogue?.payable!==false||(!catalogue?.draft&&!catalogue?.catalogue&&!(catalogue?.revision===0&&catalogue.draft===null&&catalogue.catalogue===null))||usdSchedule?.scope!=='staging_drafts'||usdSchedule?.activates_payroll!==false||!Array.isArray(usdSchedule?.drafts))throw Error('Policy, role catalogue, or USD schedule response unavailable');
  programs=p;auto=a;ops=o;bdData=b;catalogueData=catalogue;usdScheduleData=usdSchedule;usdScheduleDrafts=usdSchedule.drafts;uncertain=false;renderCurrentPolicy();
  const ur=usdRouteResult?.data;if(!usdRouteResult?.error&&ur&&Number.isSafeInteger(Number(ur.revision))&&typeof ur.enabled==='boolean'&&Number.isSafeInteger(Number(ur.coins_per_usd))&&Number(ur.coins_per_usd)>0&&Number.isSafeInteger(Number(ur.bonus_bps))&&Number(ur.bonus_bps)>=0&&Number.isSafeInteger(Number(ur.min_amount_minor))&&Number(ur.min_amount_minor)>0&&Number.isSafeInteger(Number(ur.max_amount_minor))&&Number(ur.max_amount_minor)>=Number(ur.min_amount_minor)){
   usdRouteData=ur;usdRouteReady=true;q('usdMerchantEnabled').checked=ur.enabled;q('usdMerchantRate').value=String(ur.coins_per_usd);q('usdMerchantBonus').value=(Number(ur.bonus_bps)/100).toFixed(2);q('usdMerchantMin').value=minorToUsd(ur.min_amount_minor);q('usdMerchantMax').value=minorToUsd(ur.max_amount_minor);q('usdMerchantStatus').textContent='Saved server policy • revision '+ur.revision+' • rate and bonus are snapshotted on every request.';
  }else{usdRouteData=null;usdRouteReady=false;q('usdMerchantStatus').textContent='USD route controls are not installed or could not be verified on this server. No route setting was changed.';}const ig=instantGateResult?.data;const host=instantHostControls(instantGateResult?.error?null:ig);q('usdInstantEnabled').checked=host.checked;if(host.known){instantGateData=ig;instantGateReady=host.editable;q('usdInstantStatus').textContent=host.message+' • queue pending '+Number(ig.queue?.pending||0)+' • posted '+Number(ig.queue?.posted||0)+' • blocked '+Number(ig.queue?.blocked||0)+'.';}else{instantGateData=null;instantGateReady=false;q('usdInstantStatus').textContent='USD instant worker gate is not installed or could not be verified on this server.';}const pg=periodGateResult?.data;if(!periodGateResult?.error&&pg&&typeof pg.ready==='boolean'&&typeof pg.panel_enabled==='boolean'&&pg.runner==='usd-period-v1'){periodGateData=pg;periodGateReady=true;q('usdPeriodEnabled').checked=Boolean(pg.ready&&pg.panel_enabled);q('usdPeriodStatus').textContent='Server gate '+(pg.ready&&pg.panel_enabled?'ON':'OFF')+' • periods '+Number(pg.period_count||0)+' • releases '+Number(pg.release_count||0)+'.';}else{periodGateData=null;periodGateReady=false;q('usdPeriodStatus').textContent='USD closed-period worker gate is not installed or could not be verified on this server.';}
q('salaryCatalogueDraft').value=JSON.stringify(catalogue.draft||catalogue.catalogue||{},null,2);q('salaryCatalogueReason').value='';q('salaryCatalogueStatus').textContent=catalogue.draft||catalogue.catalogue?`Revision ${catalogue.revision}; saved catalogue is draft-only and not payable.`:'No salary catalogue saved yet. Enter a complete draft to create the first version. Existing salary policies remain separate.';
  const select=q('salaryTemplate');select.replaceChildren();for(const item of p){const option=document.createElement('option');option.value=item.id;option.textContent=`${item.country_scope} / ${item.cycle} / ${item.effective_at}`;select.append(option);}const now=Date.now(),ordered=[...p].sort((x,y)=>Date.parse(y.effective_at)-Date.parse(x.effective_at));const currentGlobal=ordered.find(x=>x.country_scope==='*'&&x.active&&Number.isFinite(Date.parse(x.effective_at))&&Date.parse(x.effective_at)<=now);const currentAny=ordered.find(x=>x.active&&Number.isFinite(Date.parse(x.effective_at))&&Date.parse(x.effective_at)<=now);const defaultProgram=currentGlobal||currentAny||ordered.find(x=>x.country_scope==='*')||ordered[0];if(defaultProgram)select.value=defaultProgram.id;
  template();q('salaryAuto').textContent=`Legacy coin salary release: ${a.enabled?'ON — must be OFF for USD-only salary':'OFF (locked)'}`;q('salaryAuto').disabled=true;q('salaryPause').textContent=`Salary operations: ${o.enabled?'ON':'PAUSED'}`;status.textContent=`Processing every ${a.interval_minutes} minutes after period close. Completed batches: ${a.completed}; errors: ${a.errors}.`;syncBd();syncUsdSchedule();
 }catch(e){if(live()){auto=null;status.textContent=e.message;}}finally{await Promise.all([luckyLoad,agencyLoad,staffLoad,cutoverLoad ,commissionLoad]);busy=false;if(live()){disable();firstCommission.sync();}}};
 const write=async(name,args)=>{if(busy||uncertain||!auto||!live())return;busy=true;disable();try{const receipt=await rpc(name,args);if(!live())return;if(name==='owner_save_usd_salary_schedule_draft_v2'&&(receipt?.draft_saved!==true||receipt.activates_payroll!==false||receipt.scope!==args.p_scope||receipt.revision!==args.p_expected+1||receipt.removed!==args.p_remove))throw Error('Draft receipt did not match.');status.textContent='Saved. Reloading authoritative state.';toast('Salary policy saved');}catch(e){if(live()){uncertain=true;status.textContent='Save outcome unconfirmed: '+e.message+' Refresh and verify before another change.';}}finally{busy=false;if(live()){disable();if(!uncertain)await load();}}};
 q('salaryReload').onclick=load;q('salaryTemplate').onchange=template;
 q('usdMerchantSave').onclick=()=>{try{
  if(!usdRouteReady||!usdRouteData)throw Error('Reload the server USD withdrawal policy first.');
  const rateText=q('usdMerchantRate').value.trim(),rate=BigInt(rateText),bonus=Number(q('usdMerchantBonus').value),lo=parseUsdMinorInput(q('usdMerchantMin').value),hi=parseUsdMinorInput(q('usdMerchantMax').value),reason=q('usdMerchantReason').value.trim();
  if(!/^[1-9]\d{0,14}$/.test(rateText)||rate>900000000000000n||!Number.isFinite(bonus)||bonus<0||bonus>100||Math.round(bonus*100)!==bonus*100||lo===null||hi===null||BigInt(hi)<BigInt(lo)||reason.length<8||reason.length>500)throw Error('Check rate, 0–100% bonus, USD limits and 8–500 character reason.');
  return write('owner_update_usd_merchant_withdrawal_policy_v1',{p_expected_revision:Number(usdRouteData.revision),p_enabled:q('usdMerchantEnabled').checked,p_coins_per_usd:rate.toString(),p_bonus_bps:Math.round(bonus*100),p_min_amount_minor:lo,p_max_amount_minor:hi,p_reason:reason});
 }catch(e){q('usdMerchantStatus').textContent=e.message;}};
 const localAtZone=(instant,zone)=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant));const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return v.year+'-'+v.month+'-'+v.day+'T'+v.hour+':'+v.minute;};
 const instantFromZone=(value,zone)=>{
  if(!/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)||typeof zone!=='string'||!zone)throw Error('Enter a valid local start time and timezone.');
  const base=Date.parse(value+':00Z');
  if(!Number.isFinite(base)||new Date(base).toISOString().slice(0,16)!==value)throw Error('Enter a valid local start time.');
  const minute=60000,hour=60*minute,offsets=new Set();
  try{for(let step=-48;step<=48;step+=6){const sample=base+step*hour;offsets.add(Date.parse(localAtZone(sample,zone)+':00Z')-sample);}}
  catch{throw Error('Enter a supported IANA timezone.');}
  const candidates=[...offsets].map(offset=>base-offset).filter(t=>Number.isFinite(t)&&localAtZone(t,zone)===value);
  if(!candidates.length)throw Error('That local time does not exist in the selected timezone.');
  if(candidates.length!==1)throw Error('That local time occurs twice in the selected timezone. Choose an unambiguous time.');
  return new Date(candidates[0]).toISOString();
 };
 const syncLegacyUsdSchedule=()=>{if(!usdScheduleData)return;const scope=q('usdScheduleScope').value.trim().toUpperCase()||'*',d=usdScheduleDrafts.find(x=>x.scope===scope);q('usdScheduleScope').value=scope;q('usdScheduleCadence').value=d?.cadence||'instant';q('usdScheduleEnabled').checked=Boolean(d?.requested_enabled);q('usdScheduleZone').value=d?.time_zone||'Asia/Riyadh';q('usdScheduleStarts').value=d?.starts_at?localAtZone(d.starts_at,q('usdScheduleZone').value):'';q('usdSchedulePreviewCountry').value=scope==='*'?'SA':scope;q('usdScheduleTarget').value=d?.host_target_units||'';q('usdScheduleSalary').value=d?.host_salary_minor||'';q('usdScheduleReason').value='';q('usdScheduleStatus').textContent=d?'Revision '+d.revision+'; '+(d.removed?'removed':'saved')+'; draft only; payroll activation is false.':'No saved USD schedule for this scope; draft only; payroll activation is false.';q('usdScheduleRemove').disabled=busy||uncertain||!d||d.removed||!d.starts_at||Date.parse(d.starts_at)<=Date.now();};
 q('usdScheduleScope').onchange=syncLegacyUsdSchedule;
 q('usdScheduleSave').onclick=()=>{try{const scope=q('usdScheduleScope').value.trim().toUpperCase(),cadence=q('usdScheduleCadence').value,reason=q('usdScheduleReason').value.trim(),starts=q('usdScheduleStarts').value,zone=q('usdScheduleZone').value.trim(),target=q('usdScheduleTarget').value,salary=q('usdScheduleSalary').value,d=usdScheduleDrafts.find(x=>x.scope===scope);if(!/^(\*|[A-Z]{2})$/.test(scope)||!['instant','after_24_hours','weekly','every_10_days','every_15_days','monthly','one_time'].includes(cadence)||reason.length<3||reason.length>250||!starts||!zone||!/^[1-9][0-9]{0,14}$/.test(target)||Number(target)>900000000000000||!/^[1-9][0-9]{0,14}$/.test(salary)||Number(salary)>900000000000000)throw Error('Check scope, cadence, future start, timezone, positive target/salary cents and reason.');const instant=instantFromZone(starts,zone);if(!globalThis.confirm('Save an audited future draft for '+environment+'? This does not activate payroll.'))return;return write('owner_save_usd_salary_schedule_draft_v2',{p_scope:scope,p_expected:d?.revision||0,p_cadence:cadence,p_requested_enabled:q('usdScheduleEnabled').checked,p_remove:false,p_reason:reason,p_starts_at:instant,p_time_zone:zone,p_host_target_units:Number(target),p_host_salary_minor:Number(salary)});}catch(e){q('usdScheduleStatus').textContent=e.message;}};
 q('usdScheduleRemove').onclick=()=>{const scope=q('usdScheduleScope').value.trim().toUpperCase(),d=usdScheduleDrafts.find(x=>x.scope===scope),reason=q('usdScheduleReason').value.trim();if(!d||d.removed||!d.starts_at||Date.parse(d.starts_at)<=Date.now()||reason.length<3){q('usdScheduleStatus').textContent='Only a future saved draft can be removed; provide a reason of at least 3 characters.';return;}if(!globalThis.confirm('Archive this audited future draft for '+environment+'? Payroll is not changed.'))return;return write('owner_save_usd_salary_schedule_draft_v2',{p_scope:scope,p_expected:d.revision,p_cadence:null,p_requested_enabled:false,p_remove:true,p_reason:reason,p_starts_at:null,p_time_zone:null,p_host_target_units:null,p_host_salary_minor:null});};
 q('usdSchedulePreview').onclick=async()=>{try{const scope=q('usdScheduleScope').value.trim().toUpperCase(),country=q('usdSchedulePreviewCountry').value.trim().toUpperCase(),asOf=q('usdScheduleStarts').value?instantFromZone(q('usdScheduleStarts').value,q('usdScheduleZone').value.trim()):new Date().toISOString();if(!/^(\*|[A-Z]{2})$/.test(scope)||!(/^[A-Z]{2}$/.test(country)))throw Error('Use a valid two-letter preview country code.');const result=await rpc('owner_preview_usd_salary_schedule_v2',{p_country:country,p_as_of:asOf});if(result?.activates_payroll!==false)throw Error('Preview response cannot be verified as draft-only.');q('usdScheduleStatus').textContent='Draft preview only: '+JSON.stringify(result);}catch(e){q('usdScheduleStatus').textContent='Preview unavailable: '+e.message;}};
 
 const scheduleRoleLabels={host:'Host',agency_owner:'Agency',bd:'BD',bdm:'BDM',cs:'CS',cs_leader:'CS Leader',event_manager:'Event Manager'};
 const scopeOf=()=>q('usdScheduleScope').value.trim().toUpperCase();
 const scopeOK=v=>/^(\*|[A-Z]{2})$/.test(v);
 const roleLabel=document.createElement('label'),roleSelect=document.createElement('select');
 roleSelect.id='usdScheduleRole';roleLabel.append('Role ',roleSelect);q('usdScheduleScope').closest('label').before(roleLabel);
 for(const [value,label] of Object.entries(scheduleRoleLabels)){const o=document.createElement('option');o.value=value;o.textContent=label;roleSelect.append(o);}
 for(const [value,label] of [['calendar_daily','Calendar daily (local midnight)']]){const o=document.createElement('option');o.value=value;o.textContent=label;q('usdScheduleCadence').append(o);}
 const purposeNode=document.createElement('select'),purposeState=document.createElement('p'),restoreNode=document.createElement('button'),purposeLabel=document.createElement('label');
 purposeNode.id='usdSchedulePurpose';purposeLabel.append('Draft purpose ',purposeNode);
 for(const [value,label] of [['release_only','Release timing only'],['earning_window','Earning window only']]){const o=document.createElement('option');o.value=value;o.textContent=label;purposeNode.append(o);}
 purposeState.id='usdSchedulePurposeReadback';purposeState.setAttribute('role','status');
 restoreNode.id='usdSchedulePurposeRestore';restoreNode.type='button';restoreNode.textContent='Restore archived draft';
 let purposeData=null,purposeRead=0,purposeBusy=false,purposeUnavailable=false;
 const exactRev=v=>typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n;
 const exactPurpose=(x,role,scope)=>x?.schemaVersion===6&&x.actorId===actorId&&x.lane===environment.toLowerCase()&&x.role===role&&x.scope===scope&&x.activatesPayroll===false&&x.schedulesSettlement===false;
 const validState=(s)=>s&&exactRev(s.revision)&&typeof s.archived==='boolean'&&(s.revision==='0'?s.draft===null&&!s.archived:exactRev(s.sourceRevision)&&s.draft?.revision===s.sourceRevision&&s.draft.archived===false&&typeof s.draft.requestedEnabled==='boolean'&&typeof s.draft.cadence==='string'&&Number.isFinite(Date.parse(s.draft.startsAt))&&typeof s.draft.timeZone==='string');
 const repaintPurpose=(fill=false)=>{
  const state=purposeData?.purposes?.[purposeNode.value],d=state?.draft;
  const ready=!!state&&!purposeBusy&&!purposeUnavailable&&!busy&&!uncertain&&live();
  if(fill){
   q('usdScheduleCadence').value=d?.cadence||(purposeNode.value==='earning_window'?'calendar_daily':'instant');
   q('usdScheduleEnabled').checked=Boolean(d?.requestedEnabled);
   q('usdScheduleZone').value=d?.timeZone||'';
   q('usdScheduleStarts').value=d?.startsAt?localAtZone(d.startsAt,d.timeZone):'';
   q('usdScheduleReason').value='';
   q('usdScheduleTarget').value=purposeNode.value==='earning_window'?(d?.hostTargetUnits||''):'';
   q('usdScheduleSalary').value=purposeNode.value==='earning_window'?(d?.hostSalaryMinor||''):'';
  }
  q('usdScheduleSave').disabled=!ready;
  q('usdScheduleRemove').disabled=!ready||!d||state.archived;
  restoreNode.disabled=!ready||!state.archived||Date.parse(d?.startsAt)<=Date.now();
  q('usdScheduleTarget').disabled=!ready||roleSelect.value!=='host'||purposeNode.value!=='earning_window';
  q('usdScheduleSalary').disabled=q('usdScheduleTarget').disabled;
  q('usdSchedulePreview').disabled=true;
 };
 const gateScheduleWidgets=()=>repaintPurpose();
 const loadPurpose=async()=>{
  const seq=++purposeRead,role=roleSelect.value,scope=scopeOf();purposeData=null;purposeUnavailable=false;
  repaintPurpose();
  if(!scopeOK(scope)||!Object.hasOwn(scheduleRoleLabels,role)){purposeState.textContent='Enter a two-letter country code, or explicitly enter * for the global draft.';return;}
  purposeState.textContent='Reading separate future drafts…';
  try{
   const x=await rpc('owner_read_role_country_cadence_purposes_v6',{p_role:role,p_scope:scope});
   if(!live()||seq!==purposeRead||role!==roleSelect.value||scope!==scopeOf())return;
   if(!exactPurpose(x,role,scope)||!exactRev(x.v4Revision)||!validState(x.purposes?.release_only)||!validState(x.purposes?.earning_window))throw Error('Unverified draft readback');
   purposeData=x;purposeState.textContent='Drafts only. Global Instant and existing payment schedules are unchanged.';
   repaintPurpose(true);
  }catch{if(live()&&seq===purposeRead){purposeUnavailable=true;purposeState.textContent='Separate drafts unavailable. No payroll changed.';repaintPurpose();}}
 };
 const editPurpose=async(action)=>{
  const x=purposeData,purpose=purposeNode.value,s=x?.purposes?.[purpose],role=roleSelect.value,scope=scopeOf(),stamp=purposeRead;
  if(!s||!exactPurpose(x,role,scope)||purposeBusy||!live())return;
  const reason=q('usdScheduleReason').value.trim();
  if(reason.length<8||reason.length>250){purposeState.textContent='Enter an audit reason of 8–250 characters.';return;}
  const base={p_role:role,p_scope:scope,p_purpose:purpose,p_expected:s.revision,p_reason:reason};
  let fn,args;
  try{
   if(action==='capture'){
    const zone=q('usdScheduleZone').value.trim(),cadence=q('usdScheduleCadence').value,wall=q('usdScheduleStarts').value,stored=s.draft;
    const at=stored&&stored.timeZone===zone&&localAtZone(stored.startsAt,zone)===wall?stored.startsAt:instantFromZone(wall,zone);
    const readAmount=id=>{const v=q(id).value.trim();if(!/^[1-9][0-9]{0,14}$/.test(v)||BigInt(v)>900000000000000n)throw Error('Use exact whole target and cents.');return v;};
    const amounts=purpose==='earning_window'&&role==='host'&&Boolean(q('usdScheduleTarget').value.trim()||q('usdScheduleSalary').value.trim());
    args={...base,p_expected_v4:x.v4Revision,p_cadence:cadence,p_requested_enabled:q('usdScheduleEnabled').checked,
      p_starts_at:at,p_time_zone:zone,p_host_target_units:amounts?readAmount('usdScheduleTarget'):null,p_host_salary_minor:amounts?readAmount('usdScheduleSalary'):null};
    fn='owner_save_role_country_cadence_purpose_v6';
   }else{
    args={...base,p_action:action,p_v4_revision:null};fn='owner_write_role_country_cadence_purpose_v6';
   }
  }catch(e){purposeState.textContent=e.message;return;}
  if(!globalThis.confirm((action==='capture'?'Save':action==='archive'?'Archive':'Restore')+' '+scheduleRoleLabels[role]+' / '+(scope==='*'?'Global (*)':scope)+' / '+(purpose==='release_only'?'release timing':'earning window')+(action==='capture'?' starting '+args.p_starts_at+' ('+args.p_time_zone+')':'')+'? Payroll will not change.'))return;
  purposeBusy=true;repaintPurpose();
  try{
   const reply=await rpc(fn,args);
   if(!live()||stamp!==purposeRead)return;
   if(!exactPurpose(reply,role,scope)||reply.purpose!==purpose||reply.action!==action||reply.revision!==(BigInt(s.revision)+1n).toString()||
      reply.sourceRevision!==(action==='capture'?(BigInt(x.v4Revision)+1n).toString():s.sourceRevision))throw Error('Unverified draft receipt');
   await loadPurpose();
  }catch{if(live()&&stamp===purposeRead){purposeData=null;purposeState.textContent='Draft result unverified. Refresh before retrying.';}}
  finally{purposeBusy=false;if(live())repaintPurpose();}
 };
 purposeNode.onchange=()=>repaintPurpose(true);
 restoreNode.onclick=()=>editPurpose('restore');

 q('usdScheduleScope').closest('label').before(purposeLabel);
 q('usdScheduleRemove').after(restoreNode,purposeState);
 q('usdScheduleSave').textContent='Save to selected purpose';
 q('usdScheduleRemove').textContent='Archive selected purpose';
 q('usdSchedulePreview').hidden=true;
 q('usdSchedulePreviewCountry').closest('label').hidden=true;
 q('usdScheduleStatus').textContent='Separate prospective drafts. No release or earning switch takes effect here.';
 q('usdScheduleSave').onclick=()=>editPurpose('capture');
 q('usdScheduleRemove').onclick=()=>editPurpose('archive');
 roleSelect.onchange=loadPurpose;
 q('usdScheduleScope').oninput=()=>{++purposeRead;purposeData=null;repaintPurpose();};
 q('usdScheduleScope').onchange=loadPurpose;
 const syncUsdSchedule=()=>{void loadPurpose();};

 q('salaryCatalogueSave').onclick=()=>{try{const draft=JSON.parse(q('salaryCatalogueDraft').value),reason=q('salaryCatalogueReason').value.trim();if(!draft||typeof draft!=='object'||Array.isArray(draft)||JSON.stringify(draft).length>24000||reason.length<8||reason.length>500)throw Error('Provide a JSON object and an 8–500 character reason.');return write('owner_save_salary_catalogue_draft_v1',{p_expected_revision:catalogueData.revision,p_draft:draft,p_reason:reason});}catch(e){q('salaryCatalogueStatus').textContent=e.message;}};
 q('usdInstantToggle').onclick=()=>{const reason=q('usdInstantReason').value.trim();if(q('usdInstantEnabled').checked&&!instantHostControls(instantGateData).allowOn){q('usdInstantStatus').textContent='ON requires backend admission. Refresh the server gate.';return;}if(!instantGateReady||reason.length<5||reason.length>250){q('usdInstantStatus').textContent='Refresh the server gate and provide a 5–250 character audit reason.';return;}return write('owner_set_usd_instant_salary_gate_v1',{p_enabled:q('usdInstantEnabled').checked,p_reason:reason});};q('usdPeriodToggle').onclick=()=>{const reason=q('usdPeriodReason').value.trim();if(!periodGateReady||reason.length<5||reason.length>250){q('usdPeriodStatus').textContent='Refresh the server gate and provide a 5–250 character audit reason.';return;}return write('owner_set_usd_period_release_gate_v1',{p_enabled:q('usdPeriodEnabled').checked,p_reason:reason});};q('salaryAuto').onclick=null;
 q('salaryPause').onclick=()=>write('owner_host_agency_salary_policy_v1',{p_enabled:!ops.enabled});
 const programReviewFlags=x=>x?.schema==='fr.salary-program-review.v2'&&x.actorId===actorId&&x.lane===environment.toLowerCase()&&x.projectRef===origin.slice(8,origin.indexOf('.supabase.co'))&&x.reviewOnly===true&&x.activatesPayroll===false&&x.schedulesSettlement===false&&x.moneyChanged===false&&x.executionAdmitted===false;
 const programReviewHash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const programReviewSort=x=>x&&typeof x==='object'?(Array.isArray(x)?x.map(programReviewSort):Object.fromEntries(Object.keys(x).sort().map(k=>[k,programReviewSort(x[k])]))):x;
 const programReviewSame=(a,b)=>JSON.stringify(programReviewSort(a))===JSON.stringify(programReviewSort(b));
 const programReviewInputPolicy=p=>Object.fromEntries(Object.entries(p||{}).filter(([k])=>!['timezone','tracked_from','minimum_hosts_enabled'].includes(k)));
 const readProgramReview=async r=>{const latest=await rpc('owner_load_salary_catalogue_draft_v1');if(!live()||String(latest?.revision)!==r.catalogueRevision||latest?.draft?.requestId!==r.requestId||latest?.draft?.sourceDigest!==r.sourceDigest||latest?.draft?.reviewState!==r.reviewState||!programReviewFlags(latest.draft)||!programReviewSame(latest.draft.proposal,r.proposal))throw Error('Review receipt unverified');catalogueData=latest;q('salaryCatalogueDraft').value=JSON.stringify(latest.draft,null,2);q('salaryProgramReviewStatus').textContent=r.reviewState==='approved_review_only'?'Review approved only; no payroll activation.':'Future review saved; existing salary program unchanged.';};
 const saveProgramReview=async args=>{if(!live()||busy||uncertain)return;const reason=q('salaryProgramReviewReason').value.trim();if(reason.length<8||reason.length>250){status.textContent='Enter an 8–250 character future policy review reason.';return;}busy=true;disable();try{const p=await rpc('owner_preview_salary_program_review_v2',args);if(!programReviewFlags(p)||!programReviewHash(p.sourceDigest)||p.proposal?.scope!==args.p_country||p.proposal?.cycle!==args.p_cycle||p.proposal?.effectiveDate!==args.p_effective_date||p.proposal?.timezone!==args.p_timezone||p.proposal?.active!==args.p_active||!programReviewSame(programReviewInputPolicy(p.proposal?.policy),programReviewInputPolicy(args.p_policy))||String(catalogueData?.revision)!==p.catalogueRevision)throw Error('Salary review source or revision changed; refresh');const request=crypto.randomUUID();const r=await rpc('owner_save_salary_program_review_v2',{...args,p_expected_revision:p.catalogueRevision,p_expected_source_digest:p.sourceDigest,p_request_id:request,p_reason:reason});if(!programReviewFlags(r)||r.requestId!==request||r.reviewState!=='saved_review_only'||r.sourceDigest!==p.sourceDigest||r.priorRevision!==p.catalogueRevision||BigInt(r.catalogueRevision)!==BigInt(p.catalogueRevision)+1n||r.reason!==reason||!programReviewSame(r.proposal,p.proposal))throw Error();await readProgramReview(r);q('salaryProgramReviewReason').value='';}catch{if(live()){uncertain=true;q('salaryProgramReviewStatus').textContent='Review unconfirmed. Refresh; no active schedule was requested.';}}finally{busy=false;if(live())disable();}};
 q('salaryProgramApprove').onclick=async()=>{const p=catalogueData?.draft,reason=q('salaryProgramApprovalReason').value.trim();if(!live()||busy||uncertain||!programReviewFlags(p)||p.reviewState!=='saved_review_only'||String(catalogueData.revision)!==p.catalogueRevision||!programReviewHash(p.sourceDigest)||reason.length<8||reason.length>250)return;busy=true;disable();try{const request=crypto.randomUUID(),r=await rpc('owner_approve_salary_program_review_v2',{p_expected_revision:p.catalogueRevision,p_expected_source_digest:p.sourceDigest,p_request_id:request,p_reason:reason});if(!programReviewFlags(r)||r.requestId!==request||r.reviewState!=='approved_review_only'||r.sourceProposalRevision!==p.catalogueRevision||BigInt(r.catalogueRevision)!==BigInt(p.catalogueRevision)+1n||r.sourceDigest!==p.sourceDigest||r.reason!==reason||!programReviewSame(r.proposal,p.proposal))throw Error();await readProgramReview(r);q('salaryProgramApprovalReason').value='';}catch{if(live()){uncertain=true;q('salaryProgramReviewStatus').textContent='Approval unconfirmed. Refresh; no activation requested.';}}finally{busy=false;if(live())disable();}};
 q('salarySave').onclick=()=>{try{
  const country=q('salaryCountry').value.trim().toUpperCase(),cycle=q('salaryCycle').value,zone=q('salaryZone').value.trim(),date=q('salaryDate').value,policy=JSON.parse(q('salaryJson').value),luckyPercent=Number(q('salaryLuckyPercent').value);
  if(!Number.isFinite(luckyPercent)||luckyPercent<0||luckyPercent>100||Math.round(luckyPercent*100)!==luckyPercent*100)throw Error('Lucky percentage must be 0–100 with at most two decimals.');policy.normal_percent=100;policy.lucky_percent=luckyPercent;
  if(!/^(\*|[A-Z]{2})$/.test(country)||!['daily','weekly','monthly'].includes(cycle)||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!zone||!policy||Array.isArray(policy)||!Array.isArray(policy.tiers))throw Error('Check country, cycle, future date, timezone and policy.');
  const last=policy.tiers.at(-1);if(!last)throw Error('Salary tiers required');policy.extension_step=last.target;policy.extension_host_usd=last.host_usd;policy.extension_agent_usd=last.agent_usd;
  const timeEnabled=q('salaryTimeEnabled').checked,mode=q('salaryTimeMode').value,minDays=Number(q('salaryMinDays').value),minDayMinutes=Number(q('salaryMinDayMinutes').value),minTotalMinutes=Number(q('salaryMinTotalMinutes').value),cycleDays=cycle==='daily'?1:cycle==='weekly'?7:31;
  if(timeEnabled){if(!salaryAttendanceDraftSelectorsValid(mode,q('salaryRoomScope').value,q('salaryMuteScope').value)||!Number.isInteger(minDays)||minDays<1||minDays>cycleDays||!Number.isInteger(minDayMinutes)||minDayMinutes<1||minDayMinutes>1440||!Number.isInteger(minTotalMinutes)||minTotalMinutes<0||minTotalMinutes>44640||(mode==='total_minutes'&&minTotalMinutes<1))throw Error('Choose the supported room and mute policy, timing mode, and qualifying days/minutes explicitly. Days must fit the salary cycle (1 daily, 7 weekly, 31 monthly).');policy.time_requirement_enabled=true;policy.valid_day_minutes=minDayMinutes;policy.attendance_rule={version:1,mode,period_days:cycleDays,minimum_qualifying_days:minDays,minimum_minutes_per_day:minDayMinutes,minimum_total_minutes:minTotalMinutes,room_scope:q('salaryRoomScope').value,mute_scope:q('salaryMuteScope').value};}else{policy.time_requirement_enabled=false;}
  const args={p_country:country,p_cycle:cycle,p_effective_date:date,p_timezone:zone,p_policy:policy,p_active:country==='*'||q('salaryActive').value==='true'};if(!instantGateData){status.textContent='Refresh verified Global Instant authority before saving.';return;}if(instantGateData.admitted||instantGateData.panel_enabled)return saveProgramReview(args);return write('owner_salary_programs_v1',args);
 }catch(e){status.textContent=e.message;}};
 const syncBd=()=>{if(!bdData)return;const month=q('bdMonth').value;if(!month)return;const date=month+'-01',selected=bdData.versions.find(v=>v.effective_month===date),cfg=selected?.policy||bdData.template;bdSelectedVersion=Number(selected?.version||0);q('bdRate').value=String(cfg.rate_percent??5);q('bdMinimum').value=String(cfg.minimum_usd??300);q('bdMinimumBasis').value=['agency_commission','bd_commission'].includes(cfg.minimum_basis)?cfg.minimum_basis:'bd_commission';q('bdSource').value=['agency_payout','earned_before_minimum'].includes(cfg.commission_source)?cfg.commission_source:'earned_before_minimum';q('bdEnabled').checked=Boolean(cfg.enabled);q('bdStatus').textContent=selected?`Loaded saved version ${selected.version} for ${month}.`:`No BD rule saved for ${month}; owner template loaded.`;};
 q('bdMonth').onchange=syncBd;q('bdSave').onclick=()=>{try{const month=q('bdMonth').value,rate=Number(q('bdRate').value),minimum=Number(q('bdMinimum').value);if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)||!Number.isFinite(rate)||rate<0||rate>100||!Number.isInteger(Math.round(rate*10000))||!Number.isFinite(minimum)||minimum<0||Math.round(minimum*100)!==minimum*100)throw Error('Check BD month, percentage and USD minimum.');return write('owner_bd_commission_policy_v1',{p_month:month+'-01',p_policy:{rate_percent:rate,minimum_usd:minimum,minimum_basis:q('bdMinimumBasis').value,commission_source:q('bdSource').value,enabled:q('bdEnabled').checked},p_expected_version:bdSelectedVersion});}catch(e){q('bdStatus').textContent=e.message;}};
 q('salaryRemove').onclick=()=>{const p=programs.find(x=>x.id===q('salaryTemplate').value);if(!p||Date.parse(p.effective_at)<=Date.now()){status.textContent='Only future programs can be removed. Current and historical records are retained.';return;}return write('owner_remove_future_salary_program_v1',{p_program:p.id});};
 const productionCutover=origin==='https://zspcgyhchaqpiyujyxqp.supabase.co';
 let cutoverState=null,cutoverArm=null,cutoverUncertain=false;
 const cutoverGate=()=>cutoverState?.bd.enabled===true&&cutoverState.bd.version==='1'&&cutoverState.instant.admitted===false&&cutoverState.instant.panel_enabled===false;
 const bdRevision=v=>Number.isSafeInteger(v)&&v>=0?String(v):(typeof v==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(v)&&BigInt(v)<=9223372036854775807n?v:null);
 function syncCutover(){if(!productionCutover)return;const locked=busy||uncertain||cutoverUncertain||!cutoverGate();for(const k of ['prodInstantCutoverReason','prodInstantCutoverConfirm'])q(k).disabled=locked;q('prodInstantCutoverSubmit').disabled=locked||!cutoverArm||!q('prodInstantCutoverConfirm').checked;}
 function clearCutover(){cutoverArm=null;q('prodInstantCutoverConfirm').checked=false;syncCutover();}
 const readCutover=async()=>{
  const [bd,i]=await Promise.all([rpc('owner_bd_salary_release_v1',{p_enabled:null,p_expected_version:null}),rpc('owner_usd_instant_salary_gate_v1')]);const version=bdRevision(bd?.version);
  if(typeof bd?.enabled!=='boolean'||version===null||i?.worker!=='usd-instant-host-v1'||typeof i.admitted!=='boolean'||typeof i.panel_enabled!=='boolean'||!live())throw Error('Could not verify BD Auto / Instant state');
  return {bd:{enabled:bd.enabled,version},instant:i};
 };
 function showCutover(s){cutoverState=s;clearCutover();q('prodInstantCutoverStatus').textContent='BD Auto '+(s.bd.enabled?'ON':'OFF')+' • BD revision '+s.bd.version+' • Instant Host admission '+(s.instant.admitted?'YES':'NO')+' • Panel '+(s.instant.panel_enabled?'ON':'OFF');}
 const loadCutover=async()=>{if(!productionCutover)return;cutoverState=null;clearCutover();try{const s=await readCutover();if(live()){showCutover(s);}}catch{if(live())q('prodInstantCutoverStatus').textContent='Cannot verify both server states. No change can be made here.';}};
 if(productionCutover){
  q('usdInstantToggle').closest('fieldset').insertAdjacentHTML('beforeend','<section id="prodInstantCutover"><h4>Production Global Instant Host cutover</h4><p id="prodInstantCutoverStatus" role="status">Checking both server states…</p><p>This single audited change turns BD Auto OFF and Global Instant Host ON together. Existing receipts are kept.</p><label>Cutover audit reason <input id="prodInstantCutoverReason" maxlength="180"></label><label><input type="checkbox" id="prodInstantCutoverConfirm" disabled> Confirm BD Auto OFF and Global Instant Host ON together</label><button type="button" id="prodInstantCutoverSubmit" disabled>Apply both changes</button><p id="prodInstantCutoverResult" role="status"></p></section>');
  q('prodInstantCutoverReason').oninput=clearCutover;
  q('prodInstantCutoverConfirm').onchange=()=>{const raw=q('prodInstantCutoverReason').value.trim();cutoverArm=q('prodInstantCutoverConfirm').checked&&cutoverGate()&&raw.length>=5&&raw.length<=180?{reason:raw,version:cutoverState.bd.version}:null;if(!cutoverArm)q('prodInstantCutoverConfirm').checked=false;syncCutover();};
  q('prodInstantCutoverSubmit').onclick=async()=>{
   const armed=cutoverArm,result=q('prodInstantCutoverResult');if(!live()||busy||uncertain||cutoverUncertain||!armed||!cutoverGate()||!q('prodInstantCutoverConfirm').checked||q('prodInstantCutoverReason').value.trim()!==armed.reason||cutoverState.bd.version!==armed.version)return;
   busy=true;clearCutover();disable();
   const final=s=>s?.bd.enabled===false&&s.bd.version==='2'&&s.instant.admitted===true&&s.instant.panel_enabled===true;
   const refreshInstant=s=>{if(!s)return;instantGateData=s.instant;const h=instantHostControls(s.instant);instantGateReady=h.editable;q('usdInstantEnabled').checked=h.checked;q('usdInstantStatus').textContent=h.message;};
   try{
    const x=await rpc('owner_cutover_global_instant_host_prod_v1',{p_expected_bd_version:Number(armed.version),p_confirmation:'BD_AUTO_OFF_GLOBAL_INSTANT_HOST_ON',p_reason:armed.reason});
    const s=await readCutover();if(!live())return;showCutover(s);refreshInstant(s);
    if(x?.status!=='active'||x.bd_auto!==false||bdRevision(x.bd_version)!=='2'||x.instant_admitted!==true||x.instant_panel_enabled!==true||bdRevision(x.revision)!=='1'||typeof x.effective_from!=='string'||!Number.isFinite(Date.parse(x.effective_from))||!final(s))throw Error('Cutover not confirmed');
    q('prodInstantCutoverReason').value='';result.textContent='Verified together: BD Auto OFF and Global Instant Host ON. Cutover revision '+String(x.revision)+' • '+new Date(x.effective_from).toISOString()+'.';
   }catch{if(live()){cutoverUncertain=true;cutoverState=null;try{const s=await readCutover();if(live()){showCutover(s);refreshInstant(s);}}catch{if(live())q('prodInstantCutoverStatus').textContent='Both state readbacks could not be verified.';}if(live())result.textContent='Cutover receipt unconfirmed. Review the server state shown; this attempt is locked. Do not retry from this screen.';}}
   finally{busy=false;if(live())disable();}
  };
 }
 let syncStaffButtons=()=>{},readStaff=async()=>{};
 if(origin==='https://zspcgyhchaqpiyujyxqp.supabase.co'){
 const staffKeys=[['cs','CS'],['cs_leader','CS Head'],['event_manager','Event Manager']];
 let staffState=null,staffPreview=null,staffHold=false,staffGateArm=null,admissionReview=null;
 const gateSpecs={previewAdmission:['Confirm Production admission (leave OFF)','owner_admit_staff_payroll_production_v1','p_admitted',true,true,false],enable:['Turn Production payroll ON','owner_set_staff_payroll_enabled_v1','p_enabled',true,true,true],disable:['Turn Production payroll OFF','owner_set_staff_payroll_enabled_v1','p_enabled',false,true,false],revokeAdmission:['Revoke Production payroll admission','owner_admit_staff_payroll_production_v1','p_admitted',false,false,false]};
 const staffInteger=(n,max)=>typeof n==='string'&&/^(0|[1-9][0-9]{0,18})$/.test(n)&&BigInt(n)<=max;
 const staffMonth=d=>typeof d==='string'&&/^20[0-9]{2}-(0[1-9]|1[0-2])-01$/.test(d);
 const validStaffRow=t=>staffKeys.some(([key])=>key===t?.role)&&staffMonth(t.effectiveMonth)&&staffInteger(t.revision,9223372036854775807n)&&t.revision!=='0'&&staffInteger(t.usdMinor,100000000000n)&&t.usdMinor!=='0'&&t.payable===false&&['COIN','USD','DIAMOND'].includes(t.currency)&&(t.currency==='USD'?t.rate===null:staffInteger(t.rate,900000000000000n)&&t.rate!=='0');
 const validStaffState=s=>s?.actor_id===actorId&&typeof s.enabled==='boolean'&&typeof s.admitted==='boolean'&&(!s.enabled||s.admitted)&&Array.isArray(s.availableActions)&&new Set(s.availableActions).size===s.availableActions.length&&s.availableActions.every(a=>a==='publish'||Object.hasOwn(gateSpecs,a))&&s.availableActions.includes('publish')&&s.availableActions.includes('enable')===(s.admitted&&!s.enabled)&&s.availableActions.includes('disable')===s.enabled&&s.availableActions.includes('revokeAdmission')===s.admitted&&(!s.availableActions.includes('previewAdmission')||!s.admitted)&&s.assetAvailability?.COIN==='available'&&s.assetAvailability?.DIAMOND==='draft_only'&&s.assetAvailability?.USD==='draft_only'&&staffInteger(s.stateRevision,9223372036854775807n)&&Array.isArray(s.availableCurrencies)&&s.availableCurrencies.length===1&&s.availableCurrencies[0]==='COIN'&&staffInteger(s.coinRate,900000000000000n)&&s.coinRate!=='0'&&Array.isArray(s.terms)&&s.terms.length<=3&&s.terms.every(t=>validStaffRow(t)&&typeof t.published==='boolean')&&new Set(s.terms.map(t=>t.role)).size===s.terms.length;
 const staffAnchor=q('salaryCatalogueSave').closest('fieldset');
 staffAnchor.insertAdjacentHTML('afterend','<fieldset class="salary-attendance" id="staffPayrollWorkspace" hidden><legend>Fixed monthly staff salary</legend><p id="staffPayrollState" role="status">Reading verified staff terms…</p><ul id="staffPayrollTerms"></ul><label>Position <select id="staffPayrollRole">'+staffKeys.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label><label>Future Saudi month <input type="month" id="staffPayrollMonth"></label><label>Monthly USD reference <input id="staffPayrollUsd" inputmode="decimal"></label><label>Settlement asset <select id="staffPayrollAsset" disabled><option value="COIN">Coin</option><option value="DIAMOND" disabled>Diamond</option><option value="USD" disabled>USD</option></select></label><label id="staffPayrollRateRow" hidden>Direct Diamonds per USD <input id="staffPayrollDirectRate" inputmode="numeric" disabled></label><p id="staffTypedStatus" role="status"></p><p>Published terms (separate from prepared terms)</p><ul id="staffPublishedTerms"></ul><label>Audit reason <input id="staffPayrollReason" maxlength="500"></label><button type="button" id="staffPayrollPreview" disabled>Preview terms</button><p id="staffPayrollQuote" role="status"></p><label><input type="checkbox" id="staffPayrollConfirm" disabled> Confirm prepare only; no payment</label><button type="button" id="staffPayrollSave" disabled>Prepare future terms</button><section id="staffPayrollPublishSection" hidden><h4>Publish prepared terms</h4><p id="staffPayrollPublishSelection"></p><label>Publish audit reason <input id="staffPayrollPublishReason" maxlength="500"></label><label><input type="checkbox" id="staffPayrollPublishConfirm"> Confirm publication only; payroll stays OFF</label><button type="button" id="staffPayrollPublish" disabled>Publish selected terms</button><p id="staffPayrollPublishStatus" role="status"></p></section><section id="staffGateControls" hidden><h4>Production payroll gate</h4><p id="staffGateStatus" role="status"></p><label>Action <select id="staffGateAction"></select></label><button type="button" id="staffGateReview" hidden>Review Production admission</button><p id="staffAdmissionReview" role="status"></p><label>Separate gate audit reason <input id="staffGateReason" maxlength="500"></label><label><input type="checkbox" id="staffGateConfirm"> Confirm this action at the displayed revision</label><button type="button" id="staffGateSubmit" disabled>Apply selected gate action</button></section></fieldset>');
 const staffInputs=['staffPayrollRole','staffPayrollMonth','staffPayrollUsd','staffPayrollReason'];
 const staffPublishRow=()=>staffState?.availableActions.includes('publish')&&staffState.terms.find(t=>t.role===q('staffPayrollRole').value&&!t.published&&typedPublishAllowed(t.currency)&&(t.currency!=='COIN'||t.rate===staffState.coinRate));
 syncStaffButtons=()=>{syncAppointment();const locked=busy||staffHold||!staffState;syncPay();syncTyped();for(const id of [...staffInputs,'staffPayrollPreview'])q(id).disabled=locked;q('staffPayrollConfirm').disabled=locked||!staffPreview;q('staffPayrollSave').disabled=locked||!staffPreview||!q('staffPayrollConfirm').checked;const row=staffPublishRow();q('staffPayrollPublishSection').hidden=!row;q('staffPayrollPublishSelection').textContent=row?'Revision '+row.revision+' • '+row.effectiveMonth+' • USD '+minorToUsd(row.usdMinor):'';q('staffPayrollPublish').disabled=locked||!row||!q('staffPayrollPublishConfirm').checked;q('staffGateSubmit').disabled=locked||!staffGateArm||!q('staffGateConfirm').checked;q('staffGateReview').disabled=locked||q('staffGateAction').value!=='previewAdmission';q('staffGateReview').hidden=q('staffGateAction').value!=='previewAdmission';};
 const invalidateStaffPreview=()=>{staffPreview=null;q('staffPayrollQuote').textContent='';q('staffPayrollConfirm').checked=false;q('staffPayrollPublishConfirm').checked=false;syncStaffButtons();};
 const clearGateArm=()=>{staffGateArm=null;q('staffGateConfirm').checked=false;syncStaffButtons();};
 const renderGate=s=>{const select=q('staffGateAction');select.replaceChildren();for(const a of s.availableActions.filter(x=>Object.hasOwn(gateSpecs,x))){const opt=document.createElement('option');opt.value=a;opt.textContent=gateSpecs[a][0];select.append(opt);}q('staffGateControls').hidden=select.options.length===0;admissionReview=null;q('staffAdmissionReview').textContent='';clearGateArm();q('staffGateStatus').textContent='Admission '+(s.admitted?'YES':'NO')+' • Payroll '+(s.enabled?'ON':'OFF')+' • State revision '+s.stateRevision+'. No payment is sent from this screen.';};
 const renderStaff=s=>{q('staffPayrollWorkspace').hidden=false;staffState=s;staffHold=false;invalidateStaffPreview();const list=q('staffPayrollTerms');list.replaceChildren();
  for(const [key,label] of staffKeys){const row=s.terms.find(t=>t.role===key),item=document.createElement('li');item.textContent=row?label+' • USD '+minorToUsd(row.usdMinor)+' • '+row.currency+' • from '+row.effectiveMonth+' • revision '+row.revision+(row.published?' • published':' • prepared'):label+' • No prepared terms';list.append(item);}
  renderGate(s);selectPayRevision();void refreshTyped(s);q('staffPayrollState').textContent='Payroll '+(s.enabled?'ON':'OFF')+'. This screen prepares future terms. The separately verified asset capability controls whether Coin, Diamond or USD may be published; publication does not pay anyone.';};
 readStaff=async()=>{if(q('staffAppointmentScope'))clearAppointment();staffState=null;typedCap=null;typedSerial++;admissionReview=null;q('staffPayrollWorkspace').hidden=true;clearGateArm();q('staffGateControls').hidden=true;invalidateStaffPreview();try{const s=await rpc('owner_read_staff_payroll_terms_v1');if(!validStaffState(s)||!live())throw Error();renderStaff(s);}catch{if(live()){q('staffPayrollTerms').replaceChildren();q('staffPayrollState').textContent='Staff payroll settings unavailable or unverified on this server. No changes were made.';}}};
 const staffArguments=()=>{const role=q('staffPayrollRole').value, month=q('staffPayrollMonth').value+'-01', reason=q('staffPayrollReason').value.trim(),amount=parseUsdMinorInput(q('staffPayrollUsd').value),existing=staffState?.terms.find(t=>t.role===role);
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(!staffState||!staffKeys.some(([k])=>k===role)||!staffMonth(month)||month<=today||(existing&&month<=existing.effectiveMonth)||amount===null||!staffInteger(amount,100000000000n)||reason.length<8||reason.length>500)throw Error('Choose a later Saudi month, valid monthly USD amount and audit reason (8–500 characters).');
  const asset=q('staffPayrollAsset').value,rate=asset==='USD'?null:asset==='COIN'?staffState.coinRate:q('staffPayrollDirectRate').value;
  if(!typedPublishAllowed(asset)||asset==='DIAMOND'&&(!staffInteger(rate,900000000000000n)||rate==='0'||(BigInt(amount)*BigInt(rate))%100n!==0n||(BigInt(amount)*BigInt(rate))/100n>900000000000000n))throw Error('An explicit direct whole-Diamond rate is required. No rate is assumed.');
  return {p_role:role,p_expected:existing?.revision??'0',p_effective_month:month,p_usd_minor:amount,p_currency:asset,p_rate:rate,p_reason:reason};};
 q('staffPayrollAsset').onchange=()=>{q('staffPayrollDirectRate').value='';invalidateStaffPreview();};q('staffPayrollDirectRate').oninput=invalidateStaffPreview;
 for(const id of staffInputs){q(id).oninput=invalidateStaffPreview;q(id).onchange=invalidateStaffPreview;}
 q('staffPayrollConfirm').onchange=syncStaffButtons;
 q('staffPayrollPublishConfirm').onchange=syncStaffButtons;
 q('staffPayrollPublishReason').oninput=()=>{q('staffPayrollPublishConfirm').checked=false;syncStaffButtons();};
 q('staffPayrollPublish').onclick=async()=>{
  const row=staffPublishRow();if(!live()||busy||staffHold||!row||!q('staffPayrollPublishConfirm').checked)return;
  const reason=q('staffPayrollPublishReason').value.trim(),p=q('staffPayrollPublishStatus'),expected=staffState.stateRevision,beforeEnabled=staffState.enabled,beforeAdmitted=staffState.admitted;
  if(reason.length<8||reason.length>500){p.textContent='Enter a separate publication audit reason (8–500 characters).';return;}
  busy=true;invalidateStaffPreview();disable();
  const verify=s=>validStaffState(s)&&s.stateRevision===(BigInt(expected)+1n).toString()&&s.enabled===beforeEnabled&&s.admitted===beforeAdmitted&&s.terms.some(t=>t.published&&t.role===row.role&&t.revision===row.revision&&t.effectiveMonth===row.effectiveMonth&&t.usdMinor===row.usdMinor&&t.rate===row.rate&&t.currency===row.currency);
  try{const received=await rpc(row.currency==='COIN'?'owner_publish_staff_payroll_terms_v1':'owner_publish_staff_typed_terms_v2',{p_role:row.role,p_revision:row.revision,p_expected_state:expected,p_reason:reason});const observed=await rpc('owner_read_staff_payroll_terms_v1');if(!verify(received)||!verify(observed)||!live())throw Error();renderStaff(observed);q('staffPayrollPublishReason').value='';q('staffPayrollState').textContent='Publication verified. Payroll '+(observed.enabled?'remains ON':'stays OFF')+'; no balance changed.';}
  catch{if(live()){staffHold=true;p.textContent='Publication unconfirmed. Refresh and verify before retrying.';q('staffPayrollState').textContent='Publication unconfirmed. Refresh and verify before retrying.';}}
  finally{busy=false;if(live())disable();}
 };
 q('staffPayrollPreview').onclick=()=>{if(!live()||busy||staffHold||!staffState)return;invalidateStaffPreview();try{const args=staffArguments(),units=args.p_currency==='USD'?BigInt(args.p_usd_minor):(BigInt(args.p_usd_minor)*BigInt(args.p_rate))/100n;staffPreview=args;q('staffPayrollQuote').textContent='Terms estimate: '+unitText(units,args.p_currency)+'. No eligibility, activation, or payment.';}catch(e){q('staffPayrollQuote').textContent=e.message;}syncStaffButtons();};
 const pt=() => admissionReview&&admissionReview.revision===staffState?.stateRevision&&performance.now()<admissionReview.deadline;
 q('staffGateAction').onchange=()=>{admissionReview=null;q('staffAdmissionReview').textContent='';clearGateArm();};
 q('staffGateReview').onclick=async()=>{
  if(!live()||busy||staffHold||!staffState?.availableActions.includes('previewAdmission')||q('staffGateAction').value!=='previewAdmission')return;
  const revision=staffState.stateRevision;admissionReview=null;clearGateArm();busy=true;disable();
  try{const x=await rpc('owner_preview_staff_payroll_admission_v1',{p_expected_state:revision});const counts=['roleAssignments','activeAssignments','publishedRoles','receipts','existingUnconsumedDisbursementPreviews'];
   if(!live()||x?.actor_id!==actorId||x.stateRevision!==revision||x.payable!==false||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x.previewId??'')||!/^[a-f0-9]{32}$/.test(x.fingerprint??'')||!counts.every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)||x.activeAssignments>x.roleAssignments||x.publishedRoles!==3||x.existingUnconsumedDisbursementPreviews!==0)throw Error();
   admissionReview={revision,id:x.previewId,fingerprint:x.fingerprint,deadline:performance.now()+270000};
   q('staffAdmissionReview').textContent='Reviewed '+x.roleAssignments+' role assignments ('+x.activeAssignments+' active), '+x.publishedRoles+' published roles, '+x.receipts+' existing receipts, and no open payment previews. Review '+x.fingerprint+'. Confirm admission before it expires. Payroll stays OFF.';
  }catch{if(live())q('staffAdmissionReview').textContent='Production review could not be verified. No admission was made.';}
  finally{busy=false;if(live())disable();}
 };
 q('staffGateReason').oninput=clearGateArm;
 q('staffGateConfirm').onchange=()=>{const a=q('staffGateAction').value,reason=q('staffGateReason').value.trim();staffGateArm=q('staffGateConfirm').checked&&staffState?.availableActions.includes(a)&&Object.hasOwn(gateSpecs,a)&&(a!=='previewAdmission'||pt())&&reason.length>=8&&reason.length<=500?{a,revision:staffState.stateRevision,reason}:null;if(!staffGateArm)q('staffGateConfirm').checked=false;syncStaffButtons();};
 q('staffGateSubmit').onclick=async()=>{
  const arm=staffGateArm;if(!live()||busy||staffHold||!arm||!q('staffGateConfirm').checked||staffState?.stateRevision!==arm.revision||q('staffGateAction').value!==arm.a||q('staffGateReason').value.trim()!==arm.reason||!staffState.availableActions.includes(arm.a)||(arm.a==='previewAdmission'&&!pt()))return;
  const [label,name,key,value,admitted,enabled]=gateSpecs[arm.a];busy=true;clearGateArm();disable();
  const verify=s=>validStaffState(s)&&s.stateRevision===(BigInt(arm.revision)+1n).toString()&&s.admitted===admitted&&s.enabled===enabled;
  try{const payload={[key]:value,p_expected_state:arm.revision,p_reason:arm.reason};if(arm.a==='previewAdmission'){payload.p_preview=admissionReview.id;payload.p_fingerprint=admissionReview.fingerprint;admissionReview=null;}else if(arm.a==='revokeAdmission'){payload.p_preview=null;payload.p_fingerprint=null;}const receipt=await rpc(name,payload);const observed=await rpc('owner_read_staff_payroll_terms_v1');if(!verify(receipt)||!verify(observed)||!live())throw Error();renderStaff(observed);q('staffGateReason').value='';q('staffGateStatus').textContent=label+' verified • Admission '+(observed.admitted?'YES':'NO')+' • Payroll '+(observed.enabled?'ON':'OFF')+' • Revision '+observed.stateRevision+'. No payout was sent.';}
  catch{if(live()){staffHold=true;q('staffGateStatus').textContent='Gate result unconfirmed. Refresh and verify before trying again.';}}
  finally{busy=false;if(live())disable();}
 };
 q('staffPayrollSave').onclick=async()=>{if(!live()||busy||staffHold||!staffPreview||!q('staffPayrollConfirm').checked)return;let args;try{args=staffArguments();if(JSON.stringify(args)!==JSON.stringify(staffPreview))throw Error('Terms changed. Preview again.');}catch(e){invalidateStaffPreview();q('staffPayrollQuote').textContent=e.message;return;}
  busy=true;invalidateStaffPreview();disable();
  const verify=t=>validStaffRow(t)&&t.role===args.p_role&&t.revision===(BigInt(args.p_expected)+1n).toString()&&t.effectiveMonth===args.p_effective_month&&t.usdMinor===args.p_usd_minor&&t.currency===args.p_currency&&t.rate===args.p_rate;
  try{const receipt=await rpc('owner_prepare_staff_payroll_terms_v1',args),observed=await rpc('owner_read_staff_payroll_terms_v1');if(!verify(receipt)||!validStaffState(observed)||!observed.terms.some(verify)||!live())throw Error();renderStaff(observed);q('staffPayrollQuote').textContent='Future terms prepared and verified. Payroll '+(observed.enabled?'remains ON':'remains OFF')+'; no balance changed.';}
  catch{if(live()){staffHold=true;q('staffPayrollQuote').textContent='Prepare outcome unconfirmed. Refresh and verify before retrying.';}}
  finally{busy=false;if(live())disable();}
 };


 const labelsAppointment={trial_only:'Trial only · not payable',paid_permanent:'Paid permanent appointment',paid_fixed_term:'Paid fixed-term appointment'};
 const endpointAppointmentRead='owner_read_staff_payroll_appointment_v1',endpointAppointmentSave='owner_confirm_staff_payroll_appointment_designation_v1';
 let appointmentQuote=null,appointmentSerial=0,appointmentBusy=false;
 function syncAppointment(){
  if(!q('staffAppointmentScope'))return;
  const locked=!staffState||staffHold||busy||appointmentBusy||!live();
  for(const id of ['staffAppointmentId','staffAppointmentRole','staffAppointmentRead'])q(id).disabled=locked;
  for(const id of ['staffAppointmentMode','staffAppointmentReason','staffAppointmentConfirm'])q(id).disabled=locked||!appointmentQuote;
  q('staffAppointmentSave').disabled=locked||!appointmentQuote||!q('staffAppointmentConfirm').checked;
 }
 const appointmentScope=()=>{const id=q('staffAppointmentId').value,role=q('staffAppointmentRole').value;
  return staffInteger(id,9223372036854775807n)&&id!=='0'&&staffKeys.some(([k])=>k===role)?{id,role}:null;
 };
 const validAppointment=(x,scope)=>x?.schemaVersion===1&&x.actor_id===actorId&&x.lane===environment.toLowerCase()&&x.publicId===scope.id&&x.role===scope.role&&
  x.activatesPayroll===false&&x.timeZone==='Asia/Riyadh'&&staffMonth(x.effectiveMonth)&&['available','not_available','later_designation_exists'].includes(x.status)&&
  x.options&&typeof x.options==='object'&&!Array.isArray(x.options)&&Object.keys(x.options).every(k=>Object.hasOwn(labelsAppointment,k)&&typeof x.options[k]==='string'&&/^[a-f0-9]{64}$/.test(x.options[k]))&&
  !Object.hasOwn(x,'assignmentId')&&!Object.hasOwn(x,'recipientId')&&(x.status!=='available'||(staffInteger(x.revision,9223372036854775807n)&&typeof x.coversFullMonth==='boolean'&&(!Object.hasOwn(x.options,'paid_fixed_term')||Number.isFinite(Date.parse(x.fixedUntil)))&&Number.isFinite(Date.parse(x.periodStart))&&Date.parse(x.periodEnd)>Date.parse(x.periodStart)));
 const clearAppointment=()=>{appointmentSerial++;appointmentQuote=null;q('staffAppointmentConfirm').checked=false;q('staffAppointmentPreview').textContent='';q('staffAppointmentMode').replaceChildren();syncAppointment();};
 const renderAppointment=()=>{
  const mode=q('staffAppointmentMode').value,quote=appointmentQuote;
  q('staffAppointmentConfirm').checked=false;
  const end=quote?.fixedUntil?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(quote.fixedUntil)):'';
  if(quote&&Object.hasOwn(quote.options,mode))q('staffAppointmentPreview').textContent=
    labelsAppointment[mode]+'. Effective '+quote.effectiveMonth+' (Saudi month). '+(mode==='paid_fixed_term'?'Paid term ends '+end+' Saudi time. ':'')+
    'Appointment only; no salary is paid now.';
  syncAppointment();
 };
 const mountAppointment=()=>{
  const anchor=q('staffPayrollTerms').parentElement;
  if(!anchor||q('staffAppointmentScope'))return;
  anchor.insertAdjacentHTML('beforeend','<section id="staffAppointmentScope"><h4>Staff appointment</h4><label>Public ID <input id="staffAppointmentId" inputmode="numeric" maxlength="19"></label><label>Position <select id="staffAppointmentRole"></select></label><button type="button" id="staffAppointmentRead">Check appointment</button><p id="staffAppointmentStatus" role="status">No appointment selected.</p><label>Designation <select id="staffAppointmentMode" disabled></select></label><p id="staffAppointmentPreview"></p><label>Audit reason <input id="staffAppointmentReason" maxlength="500" disabled></label><label><input type="checkbox" id="staffAppointmentConfirm" disabled> Review this exact future designation</label><button type="button" id="staffAppointmentSave" disabled>Save designation</button></section>');
  for(const [value,label] of staffKeys){const o=document.createElement('option');o.value=value;o.textContent=label;q('staffAppointmentRole').append(o);}
  for(const id of ['staffAppointmentId','staffAppointmentRole'])q(id).oninput=()=>{clearAppointment();q('staffAppointmentReason').value='';q('staffAppointmentStatus').textContent='Check the selected appointment before changing it.';};
  q('staffAppointmentMode').onchange=renderAppointment;
  q('staffAppointmentReason').oninput=()=>{q('staffAppointmentConfirm').checked=false;syncAppointment();};
  q('staffAppointmentConfirm').onchange=syncAppointment;
  const read=(scope)=>rpc(endpointAppointmentRead,{p_public_id:scope.id,p_role:scope.role});
  const exact=scope=>{const current=appointmentScope();return live()&&scope?.id===current?.id&&scope?.role===current?.role;};
  q('staffAppointmentRead').onclick=async()=>{
   if(!live()||!staffState||staffHold||busy||appointmentBusy)return;
   clearAppointment();const stamp=appointmentSerial,scope=appointmentScope();
   if(!scope){q('staffAppointmentStatus').textContent='Enter an exact staff Public ID and role.';return;}
   appointmentBusy=true;syncAppointment();
   try{
    const x=await read(scope);
    if(!exact(scope)||stamp!==appointmentSerial)return;
    if(!validAppointment(x,scope))throw Error('Appointment response could not be verified.');
    if(x.status!=='available'){
     q('staffAppointmentStatus').textContent=x.status==='later_designation_exists'?'A later appointment designation is already saved.':'No single eligible appointment found for this Public ID and role.';return;
    }
    appointmentQuote=x;
    q('staffAppointmentStatus').textContent='Current: '+(labelsAppointment[x.currentDesignation]||'Not designated')+'. Latest revision '+x.revision+'. Next review month: '+x.effectiveMonth+'.';
    const blank=document.createElement('option');blank.value='';blank.textContent='Choose designation';q('staffAppointmentMode').append(blank);
    for(const key of Object.keys(x.options)){const o=document.createElement('option');o.value=key;o.textContent=labelsAppointment[key];q('staffAppointmentMode').append(o);}
   }catch(e){if(exact(scope)&&stamp===appointmentSerial)q('staffAppointmentStatus').textContent='Appointment controls could not be verified. Nothing changed.';}
   finally{appointmentBusy=false;if(live())syncAppointment();}
  };
  q('staffAppointmentSave').onclick=async()=>{
   const scope=appointmentScope(),x=appointmentQuote,mode=q('staffAppointmentMode').value,reason=q('staffAppointmentReason').value.trim(),stamp=appointmentSerial;
   if(!scope||!exact(scope)||!x||!validAppointment(x,scope)||!Object.hasOwn(x.options,mode)||!q('staffAppointmentConfirm').checked||
    !staffState||staffHold||busy||appointmentBusy||reason.length<8||reason.length>500)return;
   appointmentBusy=true;syncAppointment();
   try{
    const p=await rpc(endpointAppointmentSave,{p_public_id:scope.id,p_role:scope.role,p_designation:mode,p_effective_month:x.effectiveMonth,
      p_expected_revision:x.revision,p_material_proof:x.options[mode],p_reason:reason});
    if(!exact(scope)||stamp!==appointmentSerial)return;
    const rev=(BigInt(x.revision)+1n).toString();
    if(p?.schemaVersion!==1||p.role!==scope.role||p.publicId!==scope.id||p.designation!==mode||p.effectiveMonth!==x.effectiveMonth||p.revision!==rev||p.posted!==false||p.activatesPayroll!==false)
     throw Error('Appointment save was not verified.');
    const observed=await read(scope);
    if(!exact(scope)||stamp!==appointmentSerial)return;
    if(!validAppointment(observed,scope)||observed.revision!==rev||observed.latestDesignation!==mode||observed.latestEffectiveMonth!==x.effectiveMonth)
     throw Error('Appointment readback did not match.');
    clearAppointment();q('staffAppointmentReason').value='';
    q('staffAppointmentStatus').textContent='Designation saved and verified. No payout or balance change.';
   }catch(e){if(exact(scope)&&stamp===appointmentSerial){clearAppointment();q('staffAppointmentStatus').textContent='Save not confirmed. Check the appointment again before retrying.';}}
   finally{appointmentBusy=false;if(live())syncAppointment();}
  };
  syncAppointment();
 };

 const payout=()=>{
  const anchor=q('staffPayrollTerms').parentElement;if(!anchor)return;
  anchor.insertAdjacentHTML('beforeend','<section id="staffPayoutScope" hidden><h4>Closed-month staff payout</h4><p>Look up one exact Public ID for one completed Saudi month. Preview does not credit Coins. Only confirm after checking the exact result.</p><label>Recipient Public ID <input id="staffPayoutId" inputmode="numeric" maxlength="19" autocomplete="off"></label><label>Position <select id="staffPayoutRole">'+staffKeys.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>Payout asset <select id="staffPayoutAsset"><option value="COIN">Coin</option><option value="DIAMOND" disabled>Diamond</option><option value="USD" disabled>USD</option></select></label><label>Closed Saudi month <input id="staffPayoutMonth" type="month"></label><label>Published terms revision <input id="staffPayoutRevision" inputmode="numeric" maxlength="19"></label><button type="button" id="staffPayoutPreview">Verify closed-month preview</button><p id="staffPayoutResult" role="status"></p><label>Payout audit reason <input id="staffPayoutReason" maxlength="500"></label><label><input type="checkbox" id="staffPayoutConfirm"> Confirm one exact asset and amount</label><button type="button" id="staffPayoutCommit" disabled>Post verified staff payout</button></section>');
 };
 payout();
 mountAppointment();
 let payProof=null,payHold=false;
 let typedCap=null,typedSerial=0;
 const typedAllowed=asset=>(asset==='USD'||asset==='DIAMOND')&&typedCap&&staffState&&typedCap.stateRevision===staffState.stateRevision&&typedCap.assets[asset].mayPublishFuture===true;
 const typedPublishAllowed=asset=>asset==='COIN'||typedAllowed(asset);
 const unitText=(units,asset)=>asset==='USD'?'USD '+minorToUsd(units):BigInt(units).toLocaleString('en-US')+(asset==='DIAMOND'?' Diamonds':' Coins');
 const validTypedCap=(x,state)=>x?.schemaVersion===2&&x.actor_id===actorId&&x.stateRevision===state.stateRevision&&x.enabled===state.enabled&&x.admitted===state.admitted&&Array.isArray(x.latestRevisionByRole)&&x.latestRevisionByRole.length===state.terms.length&&x.latestRevisionByRole.every(t=>validStaffRow(t)&&state.terms.some(r=>r.role===t.role&&r.revision===t.revision&&r.effectiveMonth===t.effectiveMonth&&r.published===t.published&&r.currency===t.currency&&r.usdMinor===t.usdMinor&&r.rate===t.rate))&&Array.isArray(x.legacyActions)&&x.legacyActions.join(',')===state.availableActions.join(',')&&Array.isArray(x.publishedTerms)&&x.publishedTerms.every(t=>validStaffRow({...t,revision:t.approvalRevision,payable:false})&&typeof t.effectiveToday==='boolean')&&x.assets?.COIN?.publication==='v1'&&x.assets.COIN.rate===state.coinRate&&x.assets.COIN.rateMode==='coin_per_usd'&&x.assets.COIN.payoutUnit==='coins'&&x.assets?.USD?.publication==='v2'&&x.assets.USD.rateMode==='none'&&x.assets.USD.payoutUnit==='usd_cents'&&typeof x.assets.USD.mayPublishFuture==='boolean'&&x.assets?.DIAMOND?.publication==='v2'&&x.assets.DIAMOND.rateMode==='explicit_diamonds_per_usd'&&x.assets.DIAMOND.payoutUnit==='diamonds'&&typeof x.assets.DIAMOND.mayPublishFuture==='boolean';
 const syncTyped=()=>{const active=!!typedCap&&typedCap.stateRevision===staffState?.stateRevision;const select=q('staffPayrollAsset'),pay=q('staffPayoutAsset');
  for(const s of [select,pay])for(const option of Array.from(s.options||[]))if(option.value!=='COIN')option.disabled=s===select?!typedAllowed(option.value):!active;
  if(select.selectedOptions?.[0]?.disabled){select.value='COIN';q('staffPayrollDirectRate').value='';invalidateStaffPreview();}
  if(pay.selectedOptions?.[0]?.disabled){pay.value='COIN';clearPay();}
  select.disabled=!active||busy||staffHold;
  pay.disabled=!active||busy||staffHold||payHold;
  const diamond=select.value==='DIAMOND'&&typedAllowed('DIAMOND');q('staffPayrollRateRow').hidden=!diamond;q('staffPayrollDirectRate').disabled=!diamond||busy||staffHold;
 };
 const typedTerms=()=>{const ul=q('staffPublishedTerms');ul.replaceChildren();if(!typedCap)return;for(const t of typedCap.publishedTerms){const x=document.createElement('li');x.textContent=staffKeys.find(([k])=>k===t.role)[1]+' • '+t.currency+' • '+t.effectiveMonth+' • revision '+t.approvalRevision+' • '+(t.effectiveToday?'effective now':'published, not current');ul.append(x);}};
 const refreshTyped=async state=>{
  const seq=++typedSerial;typedCap=null;typedTerms();syncTyped();
  const status=q('staffTypedStatus');status.textContent='Checking future asset capability…';
  try{const x=await rpc('owner_read_staff_payroll_capabilities_v2');if(!validTypedCap(x,state))throw Error();if(!live()||seq!==typedSerial||state!==staffState)return;typedCap=x;status.textContent='Verified future asset capability. Preparing a term does not publish it or pay anyone.';typedTerms();syncStaffButtons();}
  catch(e){if(!live()||seq!==typedSerial||state!==staffState)return;const missing=['PGRST202','42883'].includes(e?.code)&&String(e?.message).includes('owner_read_staff_payroll_capabilities_v2');status.textContent=missing?'Future asset controls are not installed. Only the original Coin lane is available.':'Future asset capability could not be verified. USD and Diamond controls are unavailable.';syncStaffButtons();}
 };

 const payFields=['staffPayoutId','staffPayoutRole','staffPayoutMonth','staffPayoutRevision','staffPayoutAsset'];
 const payUuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
 const syncPay=()=>{const panel=q('staffPayoutScope');if(!panel)return;panel.hidden=!staffState?.enabled||!staffState.admitted;q('staffPayoutPreview').disabled=busy||staffHold||payHold||panel.hidden;q('staffPayoutCommit').disabled=busy||staffHold||payHold||panel.hidden||!payProof||!q('staffPayoutConfirm').checked;};
 const clearPay=()=>{payProof=null;q('staffPayoutConfirm').checked=false;syncPay();};
 const payoutScope=()=>{
  const id=q('staffPayoutId').value,role=q('staffPayoutRole').value,period=q('staffPayoutMonth').value+'-01',rev=q('staffPayoutRevision').value,asset=q('staffPayoutAsset').value;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).format(new Date())+'-01';
  if(!staffInteger(id,9223372036854775807n)||id==='0'||!staffInteger(rev,9223372036854775807n)||rev==='0'||!staffKeys.some(([k])=>k===role)||!staffMonth(period)||period>=today)throw Error('Enter an exact Public ID, position, closed Saudi month and published revision.');
  const expected=asset==='COIN'?null:typedCap?.publishedTerms.find(t=>t.role===role&&t.currency===asset&&t.approvalRevision===rev&&t.effectiveMonth<=period);
  if(asset!=='COIN'&&!expected)throw Error('Verify one published revision for the selected asset and period.');
  return {asset,expected,args:{p_public_id:id,p_role:role,p_period:period,p_revision:rev}};
 };
 const selectPayRevision=()=>{const role=q('staffPayoutRole').value,asset=q('staffPayoutAsset').value,row=staffState?.terms.find(x=>x.role===role&&x.published&&x.currency===asset);q('staffPayoutRevision').value=asset==='COIN'?row?.revision??'':typedCap?.publishedTerms.find(x=>x.role===role&&x.currency===asset)?.approvalRevision??'';clearPay();};
 for(const id of payFields){q(id).oninput=clearPay;q(id).onchange=['staffPayoutRole','staffPayoutAsset'].includes(id)?selectPayRevision:clearPay;}
 q('staffPayoutReason').oninput=()=>{q('staffPayoutConfirm').checked=false;syncPay();};
 q('staffPayoutConfirm').onchange=syncPay;
 q('staffPayoutPreview').onclick=async()=>{
  if(!live()||busy||staffHold||payHold||!staffState?.enabled||!staffState.admitted)return;
  const label=q('staffPayoutResult');let scope;try{scope=payoutScope();}catch(e){label.textContent=e.message;return;}
  busy=true;clearPay();disable();const revision=staffState.stateRevision;
  try{const x=await rpc(scope.asset==='COIN'?'owner_preview_staff_payroll_public_id_v1':'owner_preview_staff_typed_public_id_v2',scope.args);
   if(!live()||x?.actor_id!==actorId||x.recipientPublicId!==scope.args.p_public_id||x.role!==scope.args.p_role||x.periodMonth!==scope.args.p_period||x.revision!==scope.args.p_revision||x.stateRevision!==revision||x.posted!==false||x.confirmable!==true||!payUuid(x.previewId)||x.currency!==scope.asset||!staffInteger(x.units,9223372036854775807n)||x.units==='0'||!staffInteger(x.usdMinor,100000000000n)||x.usdMinor==='0'||(scope.asset==='COIN'?x.rate!==staffState.coinRate:x.rate!==scope.expected.rate||x.usdMinor!==scope.expected.usdMinor||x.units!==(x.currency==='USD'?BigInt(x.usdMinor):BigInt(x.usdMinor)*BigInt(x.rate)/100n).toString()))throw Error();
   payProof={scope,preview:x,deadline:performance.now()+240000};label.textContent='Verified preview: Public ID '+x.recipientPublicId+' · '+staffKeys.find(([k])=>k===x.role)[1]+' · '+x.periodMonth+' · revision '+x.revision+' · '+unitText(x.units,x.currency)+'. Nothing credited yet.';
  }catch{if(live())label.textContent='No verified payable preview for this exact scope. Nothing was credited.';}
  finally{busy=false;if(live())disable();}
 };
 q('staffPayoutCommit').onclick=async()=>{
  const proof=payProof,label=q('staffPayoutResult');if(!live()||busy||staffHold||payHold||!proof||!q('staffPayoutConfirm').checked||!staffState?.enabled||!staffState.admitted)return;
  const audit=q('staffPayoutReason').value.trim();let now;try{now=payoutScope();}catch{clearPay();return;}
  if(JSON.stringify(now)!==JSON.stringify(proof.scope)||performance.now()>=proof.deadline||staffState.stateRevision!==proof.preview.stateRevision||audit.length<8||audit.length>500){clearPay();label.textContent='Preview expired or changed. Recheck the exact scope and enter an audit reason (8–500 characters).';return;}
  busy=true;clearPay();disable();
  try{const x=await rpc(proof.scope.asset==='COIN'?'owner_confirm_staff_payroll_month_v1':'owner_confirm_staff_typed_month_v2',{p_preview:proof.preview.previewId,p_expected_state:proof.preview.stateRevision,p_reason:audit});
   if(!live()||x?.actor_id!==actorId||!payUuid(x.receipt)||x.role!==proof.preview.role||x.periodMonth!==proof.preview.periodMonth||x.currency!==proof.preview.currency||x.units!==proof.preview.units||typeof x.replayed!=='boolean')throw Error();
   label.textContent=(x.replayed?'Existing receipt verified; no repeat credit.':'Verified '+(x.currency==='COIN'?'Coin':x.currency==='DIAMOND'?'Diamond':'USD')+' credit.')+' Receipt '+x.receipt;q('staffPayoutReason').value='';
  }catch{if(live()){payHold=true;label.textContent='Payout receipt unconfirmed. No retry from this screen; reconcile the server receipt first.';}}
  finally{busy=false;if(live())disable();}
 };

 }
 // Agency/BD commission controls are lane-neutral; the fixed staff workspace remains Production-only.
 firstCommission=mountFirstCommissionControls({anchor:q('staffPayrollTerms')?.closest('fieldset')||q('salaryCatalogueSave').closest('fieldset'),rpc,live,environment:environment.toLowerCase(),isPageBusy:()=>busy||uncertain});
 await load();
}

const commissionModeOptions=Object.freeze([
 ['ordinary','Ordinary minimum (no carry)'],['first_waiver','First-month minimum waiver'],
 ['first_carry','Carry first-month earnings once'],['recurring_carry','Carry below-minimum earnings every month']
]);
const commissionModeGet='owner_read_commission_mode_draft_v1';
const commissionModeSave='owner_save_commission_mode_draft_v1';
export function mountCommissionModeDrafts({section,rpc,live,environment,isPageBusy}){
 const anchor=section.querySelector('#firstCommissionProof');
 anchor.insertAdjacentHTML('afterend','<p data-commission-modes-status role="status">Checking draft mode controls…</p>');
 const proof=section.querySelector('[data-commission-modes-status]');
 const modeRoles=[...firstCommissionRoles,['bd_leader','BDM (draft only)']];
 section.insertAdjacentHTML('beforeend','<section data-modedraft-role="bd_leader"><h5>BDM • draft only</h5><p>No payable engine. Drafting a mode for BDM does not enable an amount or payout.</p><p data-bdm-mode-anchor></p></section>');
 const target=key=> key==='bd_leader'?section.querySelector('[data-modedraft-role="bd_leader"]'):section.querySelector('[data-first-commission-role="'+key+'"]');
 const el=(key,k)=>target(key).querySelector('[data-modedraft-'+k+']');
 for(const [key,label] of modeRoles){
  target(key).querySelector(key==='bd_leader'?'[data-bdm-mode-anchor]':'[data-result]').insertAdjacentHTML('beforebegin',
   '<section data-modedraft-controls><h5>Minimum rule • draft for '+label+'</h5><p data-modedraft-state role="status"></p>'
   +'<label>Draft mode <select data-modedraft-choice disabled><option value="">Select a draft mode</option>'
   +commissionModeOptions.map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</select></label>'
   +'<p>First-month carry: if the following Saudi month also misses the minimum, the amount stays held for a separate decision. Saving a draft does not apply it.</p>'
   +'<label>Audit reason <input data-modedraft-reason minlength="8" maxlength="200" disabled></label>'
   +'<label><input type="checkbox" data-modedraft-confirm disabled> Confirm draft only (no policy change or payout)</label>'
   +'<button class="mini" type="button" data-modedraft-submit disabled>Save mode draft</button><p data-modedraft-result role="status"></p></section>');
 }
 let state=null,busy=false,held=false;
 const modeAuthority=mountCommissionModeAuthority({section,rpc,live,environment,isPageBusy:()=>busy||isPageBusy(),getDraft:()=>state});
 const modeOK=k=>commissionModeOptions.some(([x])=>x===k);
 const validate=s=>s?.environment===environment&&s.draft_only===true&&s.payable===false&&s.policy_activated===false
  &&s.scheduler_changed===false&&s.bd_leader_supported===false&&s.bd_leader_draft_only===true&&s.first_only_remaining_balance==='held_for_separate_decision'
  &&Object.keys(s.roles||{}).length===3&&modeRoles.every(([k])=>{
   const v=s.roles[k],n=commissionRevision(v?.revision);
   return n!==null&&(n==='0'?v.mode===null&&v.draft_at===null:modeOK(v.mode)&&!!commissionTime(v.draft_at));
  });
 function sync(){
  if(!live())return;
  for(const [key] of modeRoles){
   const locked=busy||held||isPageBusy()||!state;
   const choice=el(key,'choice'),reason=el(key,'reason'),confirm=el(key,'confirm');
   choice.disabled=locked;reason.disabled=locked||!modeOK(choice.value);
   confirm.disabled=reason.disabled||reason.value.trim().length<8||reason.value.trim().length>200;
   el(key,'submit').disabled=confirm.disabled||!confirm.checked;
  }
  modeAuthority.sync();
 }
 async function read(){
  const payload=await rpc(commissionModeGet);
  if(!live()||!validate(payload))throw Error('Unverified option draft');
  return payload;
 }
 function render(s){
  state=s;held=false;
  proof.textContent='Draft choices only. Current rules and Scheduler are unchanged.';
  for(const [key] of modeRoles){
   const v=s.roles[key],mode=commissionModeOptions.find(([k])=>k===v.mode);
   el(key,'state').textContent=mode?'Saved draft: '+mode[1]+' • revision '+v.revision+'. Not active.':'No draft saved for this role.';
   el(key,'choice').value=v.mode||'';el(key,'reason').value='';el(key,'confirm').checked=false;
  }
  sync();
 }
 async function refresh(){
  if(busy||!live())return;
  busy=true;state=null;sync();
  try{render(await read());}catch{if(live()){
   held=true;proof.textContent='Draft mode controls unavailable or unverified. No live mode was changed.';
  }}finally{busy=false;sync();}
 }
 async function save(key){
  if(busy||held||isPageBusy()||!live())return;
  sync();if(el(key,'submit').disabled)return;
  const old=commissionRevision(state.roles[key].revision),mode=el(key,'choice').value,reason=el(key,'reason').value.trim();
  busy=true;sync();
  try{
   const written=await rpc(commissionModeSave,{a_role:key,a_mode:mode,a_expected:old,a_reason:reason});
   const observed=await read();
   if(!validate(written)||written.roles[key].mode!==mode||observed.roles[key].mode!==mode
    ||observed.roles[key].revision!==written.roles[key].revision||BigInt(observed.roles[key].revision)<=BigInt(old))throw Error('Unconfirmed draft');
   render(observed);el(key,'result').textContent='Draft saved and verified. Current action and payments unchanged.';
  }catch{if(live()){held=true;proof.textContent='Draft save unconfirmed. Refresh before trying again.';}}
  finally{busy=false;sync();}
 }
 for(const [key] of modeRoles){
  const changed=()=>{el(key,'confirm').checked=false;sync();};
  el(key,'choice').onchange=changed;el(key,'reason').oninput=changed;el(key,'confirm').onchange=sync;
  el(key,'submit').onclick=()=>save(key);
 }
 sync();
 return {refresh:()=>Promise.all([refresh(),modeAuthority.refresh()]),sync:()=>{sync();modeAuthority.sync();}};
}

const commissionAuthorityGet='owner_get_commission_mode_authority_v1';
const commissionAuthorityReview='owner_review_commission_mode_change_v1';
const commissionAuthorityConfirm='owner_confirm_commission_mode_change_v1';
const commissionAuthorityCancel='owner_cancel_future_commission_mode_v1';
export function mountCommissionModeAuthority({section,rpc,live,environment,isPageBusy,getDraft}){
 const names={ordinary:'Ordinary minimum',first_waiver:'First-month waiver',first_carry:'Carry first month once',recurring_carry:'Carry below minimum each month',paused:'Paused',existing_controls:'Existing controls'};
 const title=m=>Object.hasOwn(names,m)?names[m]:null;
 const rev=commissionRevision;
 const isToken=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
 const proof=section.querySelector('[data-commission-modes-status]');
 proof.insertAdjacentHTML('afterend','<p data-authority-meta role="status">Reading active and future role authority…</p>');
 const meta=section.querySelector('[data-authority-meta]');
 const el=(k,x)=>section.querySelector('[data-first-commission-role="'+k+'"] [data-modeauth-'+x+']');
 for(const [k,label] of firstCommissionRoles){
  section.querySelector('[data-first-commission-role="'+k+'"] [data-modedraft-controls]').insertAdjacentHTML('afterend',
   '<section data-modeauth-slot><h5>'+label+' • Active and future authority</h5><p data-modeauth-active role="status"></p><p data-modeauth-future role="status"></p><p data-modeauth-held role="status"></p>'
   +'<label>Future action <select data-modeauth-action disabled><option value="">Select an action</option><option value="draft">Review the saved mode</option><option value="pause">Review pause from next Saudi month</option><option value="cancel">Cancel the existing future decision</option></select></label>'
   +'<label><input type="checkbox" data-modeauth-preserve disabled> Preserve all unallocated held amounts for a separate decision</label>'
   +'<label>Owner audit reason <input data-modeauth-reason minlength="8" maxlength="200" disabled></label>'
   +'<button type="button" class="mini" data-modeauth-review disabled>Review future decision</button>'
   +'<p data-modeauth-summary role="status"></p><label><input type="checkbox" data-modeauth-confirm disabled> Confirm the specific role, mode, date and held treatment shown</label>'
   +'<button type="button" class="mini" data-modeauth-submit disabled>Confirm future decision</button><p data-modeauth-result role="status"></p></section>');
 }
 let state=null,busy=false,held=false;
 const scheduler=mountCommissionEpochScheduler({section,rpc,live,environment,isPageBusy:()=>busy||isPageBusy(),getAuthority:()=>state});
 const reviews=new Map();
 const valid=s=>s?.environment===environment&&s.posted===false&&s.scheduler_changed===false&&s.bd_leader_supported===false
  &&Object.keys(s.roles||{}).length===2&&firstCommissionRoles.every(([k])=>{
   const r=s.roles[k];
   return title(r?.current_mode)&&rev(r?.current_epoch)!==null&&rev(r?.latest_revision)!==null
    &&(r.current_mode==='existing_controls'?r.current_effective===null:typeof r.current_effective==='boolean')
    &&(r.future_mode===null?r.future_epoch===null&&r.future_from===null:!!title(r.future_mode)&&rev(r.future_epoch,{positive:true})!==null&&commissionSaudiMonthBoundary(r.future_from))
    &&Number.isSafeInteger(r.unallocated?.count)&&r.unallocated.count>=0&&rev(r.unallocated?.amount)!==null;
  });
 function draft(k){const r=getDraft()?.roles?.[k];return title(r?.mode)&&rev(r?.revision,{positive:true})!==null?r:null;}
 function clear(k){reviews.delete(k);el(k,'confirm').checked=false;el(k,'summary').textContent='';}
 const reason=k=>el(k,'reason').value.trim();
 const action=k=>el(k,'action').value;
 function sync(){
  if(!live())return;
  for(const [k] of firstCommissionRoles){
   const r=state?.roles[k],s=el(k,'action'),selected=action(k),locked=busy||held||isPageBusy()||!r,rv=reviews.get(k);
   const d=draft(k), h=r?.unallocated?.count||0, n=reason(k).length;
   const allowed=!locked&&(selected==='draft'&&!!d&&r.future_mode===null||selected==='pause'&&r.future_mode===null||selected==='cancel'&&r.future_mode!==null);
   s.querySelector('[value="draft"]').disabled=locked||!d||r?.future_mode!==null;
   s.querySelector('[value="pause"]').disabled=locked||r?.future_mode!==null;
   s.querySelector('[value="cancel"]').disabled=locked||r?.future_mode===null;
   s.disabled=locked;
   el(k,'preserve').disabled=!allowed||h<=0||selected==='cancel';
   el(k,'reason').disabled=!allowed;
   el(k,'review').disabled=!allowed||n<8||n>200||(h>0&&selected!=='cancel'&&!el(k,'preserve').checked);
   el(k,'confirm').disabled=!allowed||!rv||rv.expected!==r.latest_revision||rv.reason!==reason(k)||rv.action!==selected
     ||(rv.preview&&Date.parse(rv.preview.expires_at)<=Date.now());
   el(k,'submit').disabled=el(k,'confirm').disabled||!el(k,'confirm').checked;
  }
  scheduler.sync();
 }
 const read=async()=>{
  const s=await rpc(commissionAuthorityGet);
  if(!live()||!valid(s))throw Error('Unverified future authority state');
  return s;
 };
 function render(s){
  state=s;held=false;
  meta.textContent='Existing active rules stay in force until the confirmed Saudi-month boundary. No Scheduler or payout is controlled here.';
  for(const [k] of firstCommissionRoles){
   const r=s.roles[k];clear(k);
   el(k,'action').value='';el(k,'reason').value='';el(k,'preserve').checked=false;
   el(k,'active').textContent='Current: '+title(r.current_mode)+(r.current_effective===null?' (read existing waiver and ordinary controls above).':r.current_effective?' (effective).':' (held or paused).');
   el(k,'future').textContent=r.future_mode?'Confirmed future: '+title(r.future_mode)+' from '+commissionRiyadh(r.future_from)+'.':'No confirmed future decision.';
   const minor=BigInt(r.unallocated.amount);
   el(k,'held').textContent='Unallocated custody: '+r.unallocated.count+' fact(s), USD '+(minor/100n).toString()+'.'+String(minor%100n).padStart(2,'0')+'. Not a spendable wallet balance.';
  }
  sync();
 }
 async function refresh(){
  if(busy||!live())return;
  busy=true;state=null;sync();
  try{render(await read());}catch{if(live()){held=true;meta.textContent='Future decision controls are unavailable or unverified. Nothing changed.';}}
  finally{busy=false;sync();}
 }
 async function review(k){
  if(!live()||busy||held||isPageBusy())return;
  sync();if(el(k,'review').disabled)return;
  clear(k);
  const selected=action(k), r=state.roles[k], why=reason(k), expected=r.latest_revision;
  const data={action:selected,reason:why,expected};
  if(selected==='cancel'){
   if(r.future_epoch===null)return;
   data.cancel=r.future_epoch;reviews.set(k,data);
   el(k,'summary').textContent='Cancel only the confirmed '+title(r.future_mode)+' decision for '+commissionRiyadh(r.future_from)+'. Current rules and held amounts will stay unchanged.';sync();return;
  }
  const d=draft(k),mode=selected==='draft'?d?.mode:'paused';
  if(!title(mode))return;
  const disposition=r.unallocated.count>0?'preserve_for_review':'no_held_facts';
  busy=true;sync();
  try{
   const result=await rpc(commissionAuthorityReview,{a_role:k,a_enable:selected==='draft',a_draft:selected==='draft'?d.revision:null,
      a_expected_epoch:expected,a_disposition:disposition,a_reason:why});
   if(!live()||result?.environment!==environment||result.role!==k||result.mode!==mode||result.expected_epoch!==expected
    ||result.draft_revision!==(selected==='draft'?d.revision:null)||!isToken(result.review_token)||result.applied!==false||result.posted!==false
    ||!commissionSaudiMonthBoundary(result.effective_from)||!commissionTime(result.expires_at)||Date.parse(result.expires_at)<=Date.now()
    ||result.held_count!==r.unallocated.count||result.held_minor!==r.unallocated.amount||result.held_disposition!==disposition)throw Error('Invalid scope');
   data.preview=result;reviews.set(k,data);
   el(k,'summary').textContent='Review only: '+title(mode)+' from '+commissionRiyadh(result.effective_from)
     +'. '+(result.held_count?'Existing held amounts stay sealed for review; no automatic transfer.':'No held amounts reported.')+' Current rules unchanged.';
  }catch{if(live())el(k,'summary').textContent='Review not verified. Nothing was applied. Refresh if the role assumptions changed.';}
  finally{busy=false;sync();}
 }
 async function submit(k){
  if(!live()||busy||held||isPageBusy())return;
  sync();if(el(k,'submit').disabled)return;
  const prepared=reviews.get(k), before=state.roles[k];
  busy=true;sync();
  try{
   const r=prepared.cancel?await rpc(commissionAuthorityCancel,{a_role:k,a_expected_epoch:prepared.cancel,a_reason:prepared.reason}):
     await rpc(commissionAuthorityConfirm,{a_token:prepared.preview.review_token,a_confirm:true});
   const observed=await read(), v=observed.roles[k];
   if(!valid(r)||v.current_epoch!==before.current_epoch||v.current_mode!==before.current_mode
      ||v.unallocated.count!==before.unallocated.count||v.unallocated.amount!==before.unallocated.amount)throw Error('Current or custody discrepancy');
   if(prepared.cancel){
    if(r.canceled!==true||r.epoch!==prepared.cancel||v.future_epoch!==null||r.roles[k].future_epoch!==null)throw Error('Unverified cancel');
   }else if(r.applied!==true||r.roles[k].future_epoch!==r.epoch||v.future_epoch!==r.epoch||v.future_mode!==prepared.preview.mode
    ||commissionTime(v.future_from)!==commissionTime(prepared.preview.effective_from))throw Error('Unverified future choice');
   render(observed);el(k,'result').textContent='Verified. Current authority, held history and Scheduler were not changed.';
  }catch{if(live()){held=true;meta.textContent='Future decision outcome unconfirmed. Refresh before trying again.';}}
  finally{busy=false;sync();}
 }
 for(const [k] of firstCommissionRoles){
  const changed=()=>{clear(k);sync();};
  el(k,'action').onchange=changed;el(k,'reason').oninput=changed;el(k,'preserve').onchange=changed;
  el(k,'confirm').onchange=sync;el(k,'review').onclick=()=>review(k);el(k,'submit').onclick=()=>submit(k);
 }
 sync();return{sync:()=>{sync();scheduler.sync();},refresh:()=>Promise.all([refresh(),scheduler.refresh()])};
}

const epochSchedulerGet='owner_get_commission_scheduler_v1';
const epochSchedulerSet='owner_set_commission_scheduler_v1';
const epochSchedulerAdmissionGet='owner_get_commission_scheduler_admission_v2';
const epochSchedulerAdmit='owner_admit_and_arm_commission_epoch_v2';
export function mountCommissionEpochScheduler({section,rpc,live,environment,isPageBusy,getAuthority}){
 const labels={ordinary:'Ordinary minimum',first_waiver:'First-month waiver',first_carry:'First-month carry',recurring_carry:'Recurring carry'};
 const named=m=>Object.hasOwn(labels,m)?labels[m]:null;
 const at=(key,tag)=>section.querySelector('[data-first-commission-role="'+key+'"] [data-epochcron-'+tag+']');
 const entry=section.querySelector('[data-authority-meta]');
 entry.insertAdjacentHTML('afterend','<p data-epochcron-proof role="status">Reading the separately authorized, mode-bound runner…</p>');
 const proof=section.querySelector('[data-epochcron-proof]');
 for(const [key,label] of firstCommissionRoles){
  section.querySelector('[data-first-commission-role="'+key+'"] [data-modeauth-slot]').insertAdjacentHTML('afterend',
   '<section data-epochcron-area><h5>'+label+' • Automatic closed-month runner</h5>'
   +'<p data-epochcron-state role="status"></p><p data-epochcron-epoch role="status"></p>'
   +'<label>Runner action <select data-epochcron-action disabled><option value="">Select an action</option><option value="admit">Admit existing inactive timer and arm exact mode</option><option value="arm">Arm exactly the confirmed mode</option><option value="off">Pause the armed runner now</option></select></label>'
   +'<label>Audit reason <input data-epochcron-reason minlength="8" maxlength="200" disabled></label>'
   +'<label><input type="checkbox" data-epochcron-confirm disabled> Confirm this action and exact mode revision</label><button type="button" class="mini" data-epochcron-submit disabled>Save runner setting</button><p data-epochcron-result role="status"></p></section>');
 }
 let state=null,admission=null,busy=false,held=false;
 const rev=commissionRevision;
 const valid=s=>s?.environment===environment&&s.posted===false&&typeof s.explicit_mode_selected==='boolean'
  &&typeof s.verified_cron==='boolean'&&typeof s.backend_ready==='boolean'
  &&Object.keys(s.roles||{}).length===2&&firstCommissionRoles.every(([key])=>{
   const r=s.roles[key];
   return typeof r?.requested_on==='boolean'&&typeof r.effective_on==='boolean'&&typeof r.armed_for_future==='boolean'
    &&rev(r.revision)!==null&&!(r.effective_on&&r.armed_for_future)
    &&(r.effective_on||r.armed_for_future? r.requested_on&&s.verified_cron&&s.backend_ready&&s.explicit_mode_selected:true)
    &&(r.armed_epoch===null?r.armed_mode===null&&!r.requested_on:rev(r.armed_epoch,{positive:true})!==null&&!!named(r.armed_mode)&&!!commissionTime(r.authorized_at))
    &&(r.choice_epoch===null?r.choice_mode===null&&r.choice_from===null:rev(r.choice_epoch,{positive:true})!==null&&!!named(r.choice_mode)&&commissionSaudiMonthBoundary(r.choice_from));
  });
 function sync(){
  if(!live())return;
  const p=getAuthority();
  for(const [k] of firstCommissionRoles){
   const r=state?.roles[k], a=p?.roles[k], field=at(k,'action'), selection=field.value, locked=busy||held||isPageBusy()||!r;
   const choiceMatches=!!r&&!!a&&(r.choice_epoch===a.future_epoch||r.choice_epoch===a.current_epoch);
   const canArm=!!r&&choiceMatches&&r.choice_epoch!==null&&state.backend_ready&&state.verified_cron&&state.explicit_mode_selected
      &&(!r.requested_on||r.armed_epoch!==r.choice_epoch||(!r.effective_on&&!r.armed_for_future));
   const canAdmit=!!r&&choiceMatches&&r.choice_epoch!==null&&state.backend_ready&&!state.verified_cron&&state.explicit_mode_selected
      &&r.revision==='0'&&admission?.inactive_verified===true&&admission.roles[k]?.available===true
      &&admission.roles[k]?.choice_epoch===r.choice_epoch;
   const canOff=r?.requested_on===true;
   field.querySelector('[value="admit"]').disabled=!canAdmit;
   field.querySelector('[value="arm"]').disabled=!canArm;field.querySelector('[value="off"]').disabled=!canOff;
   field.disabled=locked||!canArm&&!canAdmit&&!canOff;
   at(k,'reason').disabled=locked||!(selection==='arm'&&canArm||selection==='admit'&&canAdmit||selection==='off'&&canOff);
   const n=at(k,'reason').value.trim().length;
   at(k,'confirm').disabled=at(k,'reason').disabled||n<8||n>200;
   at(k,'submit').disabled=at(k,'confirm').disabled||!at(k,'confirm').checked;
  }
 }
 const goodAdmission=a=>a?.environment===environment&&a.posted===false&&typeof a.inactive_verified==='boolean'
   &&typeof a.verified_cron==='boolean'&&typeof a.choice_required==='boolean'&&Object.keys(a.roles||{}).length===2
   &&firstCommissionRoles.every(([k])=>typeof a.roles[k]?.available==='boolean'
      &&(a.roles[k].choice_epoch===null||rev(a.roles[k].choice_epoch,{positive:true})!==null));
 async function readAdmission(){
   try{const a=await rpc(epochSchedulerAdmissionGet);return live()&&goodAdmission(a)?a:null;}catch{return null;}
 }
 function render(s,a){
  state=s;admission=a?.verified_cron===s.verified_cron?a:null;held=false;
  proof.textContent=s.explicit_mode_selected?(s.verified_cron?'Exact dedicated runner verified.':admission?.inactive_verified?'Exact inactive timer verified.':'Exact dedicated runner not yet verified.')+' Nothing runs for a role until its confirmed epoch is separately armed.':'No eligible confirmed mode yet; no commission runner can be prepared or armed.';
  for(const [k] of firstCommissionRoles){
   const r=s.roles[k];at(k,'confirm').checked=false;at(k,'reason').value='';at(k,'action').value='';
   at(k,'state').textContent='Requested '+(r.requested_on?'ON':'OFF')+' • '+(r.effective_on?'Effective ON':r.armed_for_future?'Armed for future boundary':'Effective OFF')+' • scheduler revision '+r.revision+'.';
   at(k,'epoch').textContent=r.choice_epoch?'Eligible choice: '+named(r.choice_mode)+' #'+r.choice_epoch+' from '+commissionRiyadh(r.choice_from)+'.'+(r.armed_epoch?' Armed reference #'+r.armed_epoch+'.':''):
    r.armed_epoch?'Previous arm #'+r.armed_epoch+' has no currently eligible mode. It can still be paused.':'No eligible confirmed epoch for this role.';
  }
  sync();
 }
 async function read(){
  const s=await rpc(epochSchedulerGet);if(!live()||!valid(s))throw Error('Unverified cron state');return s;
 }
 async function refresh(){
  if(busy||!live())return;
  busy=true;state=null;admission=null;sync();
  try{render(...await Promise.all([read(),readAdmission()]));}catch{if(live()){
   held=true;proof.textContent='Automatic runner controls unavailable or unverified. Nothing changed.';
  }}finally{busy=false;sync();}
 }
 async function save(k){
  if(busy||held||!live()||isPageBusy())return;
  sync();if(at(k,'submit').disabled)return;
  const before=state.roles[k],kind=at(k,'action').value,on=kind!=='off',expected=before.revision,e=on?before.choice_epoch:before.armed_epoch;
  const reason=at(k,'reason').value.trim();busy=true;sync();
  try{
   const receipt=kind==='admit'
    ? await rpc(epochSchedulerAdmit,{a_role:k,a_epoch:e,a_expected_scheduler_revision:expected,a_explicit_confirm:true,a_reason:reason})
    : await rpc(epochSchedulerSet,{a_role:k,a_enabled:on,a_expected:expected,a_epoch:e,a_reason:reason});
   const [observed,a]=await Promise.all([read(),readAdmission()]),current=observed.roles[k],r=receipt?.roles?.[k];
   if(kind==='admit'&&(receipt?.admitted_and_armed!==true||!observed.verified_cron))throw Error('Unverified first admission');
   if(!valid(receipt)||r.revision!==current.revision||current.requested_on!==on||r.requested_on!==on
    ||current.armed_epoch!==e||r.armed_epoch!==e||current.effective_on!==r.effective_on||current.armed_for_future!==r.armed_for_future
    ||(!on&&current.effective_on)||BigInt(current.revision)<=BigInt(expected))throw Error('Unverified switch');
   render(observed,a);at(k,'result').textContent='Verified runner setting. No mode changed and no payment was posted by this control.';
  }catch{if(live()){held=true;proof.textContent='Runner setting unconfirmed. Refresh before changing it again.';}}
  finally{busy=false;sync();}
 }
 for(const [k] of firstCommissionRoles){
  const changed=()=>{at(k,'confirm').checked=false;sync();};
  at(k,'action').onchange=changed;at(k,'reason').oninput=changed;at(k,'confirm').onchange=sync;
  at(k,'submit').onclick=()=>save(k);
 }
 sync();return{sync,refresh};
}
