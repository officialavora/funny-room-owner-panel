import{stagingRecoveryDestination}from'./staging-recovery-route.mjs?v=20261214-recovery1';
const stageRecoveryRoute=stagingRecoveryDestination(location.href);if(stageRecoveryRoute)location.replace(stageRecoveryRoute);
import{createClient}from'https://esm.sh/@supabase/supabase-js@2';import{createRememberStorage,setupLoginControls}from'./login-preferences.js?v=20261212-stage-isolation';import{readPanelData}from'./panel-read.js?v=20261219-ban-history';
const panelTarget=ownerPanelTarget(stageRecoveryRoute?'?environment=staging':location.search||''),loginPreferences=panelTarget.stage?createRememberStorage(globalThis,'funny-room-owner-staging-remember'):createRememberStorage(),hideLoginPassword=setupLoginControls(loginPreferences);const supabase=createClient(panelTarget.url,panelTarget.key,{auth:{storage:loginPreferences.storage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:!panelTarget.stage,...(panelTarget.stage?{storageKey:'funny-room-owner-staging-auth-v1'}:{})}});

function ownerPanelTarget(search=''){
 const live={stage:false,url:'https://zspcgyhchaqpiyujyxqp.supabase.co',key:'sb_publishable_eUygC1Ff8vNqZHcZIOUrPw_rZb6fjQZ'};
 if(!search)return live;
 const values=new URLSearchParams(search).getAll('environment');if(!values.length)return live;
 if(values.length!==1||values[0]!=='staging')throw Error('Invalid panel environment. Open the official Live or Staging link.');
 return {stage:true,url:'https://supaxsiylqysvzutwjrw.supabase.co',key:'sb_publishable_Zp8KxIYoDB4UAE84dWnHEw_A_ZOpP16'};
}
function taskStageEnabled(){return typeof panelTarget!=='undefined'&&panelTarget.stage===true;}
function validateStagePanelSession(session){
 if(!taskStageEnabled())return;
 try{const raw=session.access_token.split('.')[1];const data=JSON.parse(atob(raw.replace(/-/g,'+').replace(/_/g,'/')));if(data.iss!==panelTarget.url+'/auth/v1'||data.sub!==session.user?.id)throw Error();}
 catch{throw Error('A separate Staging account session is required.');}
}
const $=s=>document.querySelector(s),esc=v=>String(v??'—').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])),fmt=v=>{if(v==null||v==='')return '—';if(typeof v==='number'&&!Number.isSafeInteger(v))return 'Unavailable';const t=String(v);return /^-?\d+$/.test(t)?BigInt(t).toLocaleString():'Unavailable'},uuid=()=>crypto.randomUUID();
let ownerDeviceLookup=null;
function closeOwnerDeviceLookup(){const view=ownerDeviceLookup;ownerDeviceLookup=null;view?.unmount();}
let authority={},access={},page=taskStageEnabled()?'tasks':'overview',cache={},navigationRevision=0,bootRevision=0,dialogRevision=0,actionInFlight=false,activeSessionUser=null;
function renderPage(token,html){if(token!==navigationRevision)return false;$('#content').innerHTML=html;return true}
function exactInteger(v,label){const t=String(v).trim();if(!/^-?\d+$/.test(t)||!Number.isSafeInteger(Number(t)))throw new Error(label+' must be a supported whole number');return Number(t)}
const NAV=[['CORE'],['overview','◈','Overview'],['hierarchy','⌘','Authority tree'],['users','◎','Users & identity'],['rooms','◉','Rooms'],['organizations','◇','Agency & family'],['CONTROL'],['moderation','⚑','Moderation'],['finance','◫','Finance & wallets'],['withdrawal','＄','Withdrawal center'],['commerce','◆','Recharge & payments'],['premium','✦','VIP / SVIP'],['recovery','↺','Reset & restore'],['GOVERNANCE'],['audit','≣','Audit & evidence'],['settings','⚙','Policies & settings']];
NAV.splice(NAV.findIndex(x=>x[0]==='commerce')+1,0,['gifts','🎁','Gift catalogue']);
NAV.splice(NAV.findIndex(x=>x[0]==='recovery'),0,['props','◇','My Props catalogue']);
NAV.splice(NAV.findIndex(x=>x[0]==='finance')+1,0,['greedyLionWallet','◈','Greedy Lion Wallet']);
if(taskStageEnabled())NAV.splice(NAV.findIndex(x=>x[0]==='greedyLionWallet')+1,0,['greedyLionOne','◈','Greedy Lion 1'],['gameFunding','◫','Game Wallets']);
const titles=Object.assign({gifts:'Gift catalogue'},Object.fromEntries(NAV.filter(x=>x.length>1).map(x=>[x[0],x[2]])));
const toast=(m,bad=false)=>{let t=$('#toast');t.textContent=m;t.style.borderColor=bad?'#ff5577':'#8b5cf6';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3600)};
async function rpc(name,args={}){let{data,error}=await supabase.rpc(name,args);if(error)throw error;return data}
const pageRead=(name,args={})=>{const navigation=navigationRevision,session=bootRevision;return readPanelData(supabase,name,args,{isCurrent:()=>navigation===navigationRevision&&session===bootRevision})};
const card=(title,value,sub='')=>`<div class="card metric"><small>${esc(title)}</small><b>${esc(value)}</b><small>${esc(sub)}</small></div>`;
const table=(cols,rows)=>`<div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${cols.map(c=>`<td>${typeof c[1]==='function'?c[1](r):esc(r[c[1]])}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length}" class="empty">No scoped records found</td></tr>`}</tbody></table></div>`;
const moderationTarget=r=>esc(['account','room'].includes(r.target_type)?(r.target_display||'Protected target'):'Protected '+String(r.target_type||'target'));
const restrictionState=(r,now=Date.now())=>r.revoked_at?'Restored / unbanned':r.expires_at&&Date.parse(r.expires_at)<=now?'Expired':r.active?'Active':'Inactive';
const restrictionHistory=async()=>{try{return {rows:await pageRead('owner_ban_history_v1',{p_limit:300})||[]}}catch(e){return {error:String(e?.message||'Unavailable')}}};
const historySection=h=>`<div class="section card"><div class="section-head"><h3>Ban &amp; unban history</h3></div><p class="muted">Latest 300 restrictions within your permitted scope.</p>${h.error?`<div class="empty">History unavailable: ${esc(h.error)}</div>`:table([['Type','target_type'],['Target',moderationTarget],['State',r=>esc(restrictionState(r))],['Reason','reason'],['Banned','created_at'],['Banned by','created_by_public_id'],['Expires','expires_at'],['Restored','revoked_at'],['Restored by','revoked_by_public_id']],h.rows)}</div>`;
const hero=(k,t,s)=>`<div class="hero"><p class="kicker">${k}</p><h3>${t}</h3><p class="muted">${s}</p></div>`;
const perms=()=>new Set(authority.permissions||[]),has=(...p)=>authority.is_founder||p.some(x=>perms().has(x));
function renderNav(){ $('#nav').innerHTML=NAV.filter(x=>!['ownerRelationships','usdFinance','salaryPolicy','withdrawal','gifts','roleApplications','greedyLionWallet','greedyLionOne','gameFunding','tasks','taskGifts','backendInventory','voiceProviders','privateMp3','sharedMusic','dramaMetadata'].includes(x[0])||authority.is_founder).map(x=>x.length===1?`<div class="nav-group">${x[0]}</div>`:`<button class="nav-btn ${page===x[0]?'active':''}" data-page="${x[0]}"><span>${x[1]}</span>${x[2]}</button>`).join('');document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page))}
async function boot(){const token=++bootRevision;let{data:{session}}=await supabase.auth.getSession();if(token!==bootRevision)return;if(!session)return showLogin();activeSessionUser=session.user.id;try{validateStagePanelSession(session);const [nextAccess,nextAuthority]=await Promise.all([pageRead('current_staff_access'),pageRead('current_authority_contexts')]);if(token!==bootRevision)return;access=nextAccess;authority=nextAuthority;if(!access?.is_staff)throw new Error('Protected staff role required');$('#login').classList.add('hidden');$('#app').classList.remove('hidden');$('#who').innerHTML=`<b>${esc(authority.primary_role||access.role)}</b><small style="display:block">${esc(session.user.email)}</small>`;$('#context').textContent=(authority.is_founder?'ROOT FOUNDER':String(authority.primary_role||'staff').replaceAll('_',' ').toUpperCase())+' • SCOPED AUTHORITY';renderNav();await go(page)}catch(e){if(token!==bootRevision)return;toast(e.message,true);await supabase.auth.signOut({scope:'local'});showLogin()}}
function showLogin(){closeOwnerDeviceLookup();document.querySelectorAll('[data-scoped-inspection]').forEach(dialog=>dialog.close());++bootRevision;++navigationRevision;++dialogRevision;authority={};access={};cache={};activeSessionUser=null;$('#content').innerHTML='';$('#who').textContent='';$('#context').textContent='';$('#actionDialog').close();$('#app').classList.add('hidden');$('#login').classList.remove('hidden')}
async function go(next,videoDraft=null){if(next==='usdFinance')next='withdrawal';if(!PAGES[next])return;closeOwnerDeviceLookup();document.querySelectorAll('[data-scoped-inspection]').forEach(dialog=>dialog.close());++dialogRevision;$('#actionDialog').close();const token=++navigationRevision;page=next;renderNav();$('#pageTitle').textContent=titles[page];$('#content').innerHTML='<div class="empty">Loading secure data…</div>';$('.sidebar').classList.remove('open');try{await PAGES[next](token,videoDraft)}catch(e){if(token!==navigationRevision)return;renderPage(token,hero('ACCESS CHECK','Unable to load',esc(e.message)));toast(e.message,true)}}
titles.roomRewardAppearance='Room Reward appearance';
NAV.push(['roomRewardAppearance','◈','Room Reward appearance']);
titles.contact='Contact Official';
NAV.push(['contact','◈','Contact Official']);
titles.roomRecommendations='Recommended rooms';
NAV.splice(NAV.findIndex(x=>x[0]==='rooms')+1,0,['roomRecommendations','◉','Recommended rooms']);
titles.salaryPolicy='Salary center';
titles.countryCurrency='Country / Currency rates';
titles.usdFinance='Withdrawal center';
NAV.splice(NAV.findIndex(x=>x[0]==='finance')+1,0,['salaryPolicy','◫','Salary center']);
titles.banners='Banners & rewards';
titles.ownerRewardsIndex='Rewards controls';
titles.giftRankEvents='Gift ranking events';
NAV.push(['giftRankEvents','✦','Gift ranking events']);
NAV.push(['banners','▧','Banners & rewards']);
titles.emoji='Room Emoji';
NAV.splice(NAV.findIndex(x=>x[0]==='props')+1,0,['emoji','☺','Room Emoji']);
titles.roleApplications='Role applications';
titles.ownerRelationships='Relationship controls';
NAV.splice(NAV.findIndex(x=>x[0]==='organizations')+1,0,['ownerRelationships','◇','Relationship controls']);
NAV.splice(NAV.findIndex(x=>x[0]==='hierarchy')+1,0,['roleApplications','≣','Role applications']);
titles.tasks='Tasks & activities';NAV.push(['tasks','◇','Tasks & activities']);
titles.taskGifts='Free Task gifts';NAV.push(['taskGifts','◇','Free Task gifts']);
titles.backendInventory='Server features';NAV.push(['backendInventory','≣','Server features']);
titles.voiceProviders='Room voice provider';NAV.push(['voiceProviders','◉','Room voice provider']);
if(taskStageEnabled()){titles.privateMp3='Private room MP3';NAV.push(['privateMp3','♫','Private room MP3']);}
titles.sharedMusic='Shared room music';NAV.push(['sharedMusic','♫','Shared room music']);
titles.dramaMetadata='Video & Drama';NAV.push(['dramaMetadata','▷','Video & Drama']);
function createVoicePageRequest(current){return async(name,args)=>{
 if(!current()||!panelTarget.stage||!authority.is_founder||args?.p_environment!=='staging'||!['owner_load_voice_provider_prepare_v1','owner_save_voice_provider_prepare_v1','owner_load_voice_activation_v1','owner_set_voice_activation_v1','owner_load_stage_voice_backend_v1','owner_preflight_voice_switch_v1'].includes(name))throw Error('Voice control unavailable');
 const keys=Object.keys(args||{}).sort().join(',');
 if(name==='owner_load_stage_voice_backend_v1'&&keys!=='p_environment')throw Error('Invalid voice evidence scope');
 if(name==='owner_preflight_voice_switch_v1'&&(keys!=='p_environment,p_prepared_revision,p_provider,p_runtime_revision'||!['agora','cloudflare','tencent','zegocloud'].includes(args.p_provider)||!Number.isSafeInteger(args.p_prepared_revision)||args.p_prepared_revision<1||!Number.isSafeInteger(args.p_runtime_revision)||args.p_runtime_revision<1))throw Error('Invalid voice handoff scope');
 let timer,expired=false;try{return await Promise.race([(async()=>{const before=await supabase.auth.getSession(),session=before.data?.session,actor=session?.user?.id;if(before.error||!actor||actor!==activeSessionUser||!current()||expired)throw Error('Account changed');const response=await supabase.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token);const after=await supabase.auth.getSession();if(!current()||expired||after.error||after.data?.session?.user?.id!==actor)throw Error('Account changed');if(response.error)throw response.error;return response.data;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('Voice request outcome unverified'));},15000);})]);}finally{clearTimeout(timer);}
};}
function createPrivateMp3PageRequest(current){return async(name,args={})=>{
 if(!current()||!panelTarget.stage||!authority.is_founder||!['owner_stage_mp3_status_v1','owner_set_stage_mp3_mode_v1'].includes(name))throw Error('Private MP3 control unavailable');
 const keys=Object.keys(args).sort().join(',');
 if(name==='owner_stage_mp3_status_v1'?keys!=='':keys!=='p_enabled,p_expected_revision'||typeof args.p_enabled!=='boolean'||!Number.isSafeInteger(args.p_expected_revision)||args.p_expected_revision<1)throw Error('Invalid private MP3 request');
 let timer,expired=false;
 try{return await Promise.race([(async()=>{
  const before=await supabase.auth.getSession(),session=before.data?.session,actor=session?.user?.id;
  if(before.error||!actor||actor!==activeSessionUser||!current()||expired)throw Error('Account changed');
  validateStagePanelSession(session);
  const response=await supabase.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token);
  const after=await supabase.auth.getSession();
  if(!current()||expired||after.error||after.data?.session?.user?.id!==actor)throw Error('Account changed');
  validateStagePanelSession(after.data.session);
  if(response.error)throw response.error;return response.data;
 })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('MP3 request outcome unverified'));},15000);})]);}finally{clearTimeout(timer);}
};}
function createBdmAssignedTeamPageRequest(current,actor,environment){
 const routes={
 owner_bdm_public_team_status_v1:'p_agency_owner_public_id,p_environment',
 owner_bdm_public_team_preview_v1:'p_action,p_agency_owner_public_id,p_bd_public_id,p_bdm_public_id,p_effective_at,p_environment,p_expected_revision,p_reason',
 owner_bdm_public_team_confirm_v1:'p_environment,p_preview_token',
 owner_bdm_salary_review_status_v1:'p_bdm_public_id,p_environment,p_period_date'};
 const validSession=session=>{
  if(!session||session.user?.id!==actor||typeof session.access_token!=='string')return false;
  try{const part=session.access_token.split('.')[1];const claims=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));
   return claims.iss===panelTarget.url+'/auth/v1'&&claims.sub===actor&&claims.role==='authenticated'&&claims.is_anonymous!==true;
  }catch{return false;}
 };
 return async(name,args)=>{
  if(!current()||authority.is_founder!==true||!actor||environment!==(panelTarget.stage?'staging':'production')||
    args?.p_environment!==environment||!Object.hasOwn(routes,name)||Object.keys(args).sort().join(',')!==routes[name])throw Error('BDM team editor unavailable');
  let timer,expired=false;
  const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await supabase.auth.getSession(),session=before.data?.session;
   if(before.error||!validSession(session)||!current()||expired)throw Error('Account or panel changed');
   let query=supabase.rpc(name,args).setHeader('Authorization','Bearer '+session.access_token);
   if(typeof query.abortSignal==='function')query=query.abortSignal(abort.signal);
   const result=await query,after=await supabase.auth.getSession();
   if(after.error||!validSession(after.data?.session)||!current()||expired)throw Error('Account or panel changed; check the current team before retrying');
   if(result.error)throw result.error;return result.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Team request outcome unverified; check current status before retrying'));},15000);})]);}
  finally{clearTimeout(timer);}
 };
}
const PAGES={
 dramaMetadata:async(token)=>{if(authority.is_founder!==true)throw Error('Founder permission required');const actor=activeSessionUser,session=bootRevision,origin=panelTarget.url,lane=panelTarget.stage?'staging':'production';if(!renderPage(token,hero('VIDEO & DRAMA','Licensed catalogue drafts','Organise original or licensed titles, languages and episode pricing. Drafts do not publish content or charge coins.')+'<section class="section card" id="owner-drama-metadata-root"></section>'))return;const root=$('#owner-drama-metadata-root'),current=()=>Boolean(root?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='dramaMetadata'&&panelTarget.url===origin&&(panelTarget.stage?'staging':'production')===lane);try{const [{attachDramaMetadataDraft,createDramaOwnerApi},{verifyCountryChoiceList,ISO_COUNTRY_CATALOG_ID},{WORLD_LANGUAGE_ROWS}]=await Promise.all([import('./owner-drama-metadata-draft.mjs?v=20261230-drama-draft-7586fdea550e'),import('./owner-country-finance-typed-draft.mjs?v=20261229-country-finance-monthly-approval-42120e9ec021'),import('./drama-world-language-options.mjs?v=20261230-drama-world-5e4504ef9cfa')]);if(!current())return;const api=createDramaOwnerApi({client:supabase,actor,lane,origin,isCurrent:current});if(!api)throw Error('Invalid scope');const choices=await api('owner_country_finance_typed_options_v1');if(!current())return;const project=origin.replace('https://','').split('.')[0];if(choices?.schema!=='fr.country-finance-options.held.v1'||choices.actorId!==actor||choices.projectRef!==project||choices.environment!==lane||choices.executionAdmitted!==false||choices.countryCatalog!==ISO_COUNTRY_CATALOG_ID||choices.countryCatalogCount!==249||!verifyCountryChoiceList(choices))throw Error('Country catalog unavailable');await attachDramaMetadataDraft({root,api,actor,lane,isCurrent:current,countries:choices.countries.map(x=>x.code),worldLanguages:WORLD_LANGUAGE_ROWS});}catch{if(current())root.textContent='Video & Drama drafts unavailable in this lane. No media, price, entitlement or payment activated.';}},
 countryCurrency:async(token)=>{if(authority.is_founder!==true)throw Error('Founder permission required');const actor=activeSessionUser,session=bootRevision,origin=panelTarget.url,lane=panelTarget.stage?'staging':'production';if(!renderPage(token,hero('COUNTRY / CURRENCY','Country / Currency rates','Existing 15-country display conversion. Actual recharge, rewards and settlement terms remain the approved global or explicitly scoped policy; these rates never authorize money movement.')+'<section class="section card" id="finance-country-currency-root"></section><section class="section card" id="finance-country-typed-draft-root"></section><section class="section card" id="finance-country-recharge-execution-root"></section><section class="section card" id="finance-country-additional-fx-root"></section><section class="section card" id="finance-country-fx-approval-root"></section>'))return;const root=$('#finance-country-currency-root'),current=()=>Boolean(root?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='countryCurrency'&&panelTarget.url===origin&&(panelTarget.stage?'staging':'production')===lane);try{const {attachCountryCurrency}=await import('./owner-country-currency.mjs?v=20261224-v1');if(current())await attachCountryCurrency({root,client:supabase,actor,lane,isCurrent:current});}catch{if(current())root.textContent='Country / Currency controls unavailable. No financial setting changed.';}const typedRoot=$('#finance-country-typed-draft-root');try{const {attachCountryFinanceTypedDraft}=await import('./owner-country-finance-typed-draft.mjs?v=20261229-country-finance-monthly-approval-42120e9ec021');if(current()&&typedRoot?.isConnected)await attachCountryFinanceTypedDraft({root:typedRoot,client:supabase,actor,origin,lane,isCurrent:()=>current()&&typedRoot.isConnected});}catch{if(current()&&typedRoot?.isConnected)typedRoot.textContent='Country terms draft controls unavailable. Existing finance unchanged.';}const execRoot=$('#finance-country-recharge-execution-root');try{const {attachCountryRechargeLimitControl}=await import('./owner-country-recharge-limit-control.mjs?v=20261229-country-recharge-control-5c3d8ff35b23');if(current()&&execRoot?.isConnected)await attachCountryRechargeLimitControl({root:execRoot,client:supabase,actor,origin,lane,isCurrent:()=>current()&&execRoot.isConnected});}catch{if(current()&&execRoot?.isConnected)execRoot.textContent='Country recharge execution controls unavailable. Existing finance unchanged.';}const fxRoot=$('#finance-country-additional-fx-root');try{const {attachAdditionalCountryFxDraft}=await import('./owner-country-fx-additional-draft.mjs?v=20261229-country-fx-additional-c26d30a835d5');if(current()&&fxRoot?.isConnected)await attachAdditionalCountryFxDraft({root:fxRoot,client:supabase,actor,origin,lane,isCurrent:()=>current()&&fxRoot.isConnected});}catch{if(current()&&fxRoot?.isConnected)fxRoot.textContent='Additional FX drafts unavailable. Existing calculator unchanged.';}const approvalRoot=$('#finance-country-fx-approval-root');try{const {attachAdditionalFxApproval}=await import('./owner-country-fx-approval.mjs?v=20261229-fx-reference-approval-845e822ab8c9');if(current()&&approvalRoot?.isConnected)await attachAdditionalFxApproval({root:approvalRoot,client:supabase,actor,origin,lane,isCurrent:()=>current()&&approvalRoot.isConnected});}catch{if(current()&&approvalRoot?.isConnected)approvalRoot.textContent='Reference approval unavailable. Existing calculator unchanged.';}},
 usdFinance:async(token)=>PAGES.withdrawal(token), // old readiness deep link preserved
 withdrawal:async(token)=>{if(!authority.is_founder)throw Error('Founder permission required');const actor=activeSessionUser,session=bootRevision,current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true;if(!renderPage(token,hero('WITHDRAWALS','Merchant & Company','Select the original asset and the actual processing route. Separate ledgers stay protected.')+'<div id="withdrawal-route-readiness-root"></div><section class="section card" id="merchant-external-salary-policy-root"></section><section class="section card" id="withdrawal-destination-route-root"></section><div id="withdrawal-pin-root"></div><div id="merchant-resolution-root"></div><div id="usd-withdrawal-root"></div><div id="agency-transfer-policy-root"></div><div class="section card"><h3>Country / Currency rates</h3><p>Existing country display conversion; Company and Merchant processing remain the approved separate routes.</p><button class="mini" id="withdrawal-country-currency">Open secure control</button></div><div class="section card"><h3>Legacy Company request review</h3><button class="mini" id="legacy-company-review">Open protected review</button></div>'))return;$('#legacy-company-review').onclick=()=>openAdvancedWorkspace('settlement');$('#withdrawal-country-currency').onclick=()=>{if(current()&&page==='withdrawal')return go('countryCurrency');};const environment=panelTarget.stage?'staging':'production',destinationOrigin=panelTarget.url;
 if(panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'&&current()){const cr=$('#content').ownerDocument.createElement('div');cr.id='company-two-window-preview';$('#usd-withdrawal-root').after(cr);const co=panelTarget.url,cc=()=>cr.isConnected&&current()&&panelTarget.stage===true&&panelTarget.url===co;import('./owner-company-window-preview.mjs?v=20261225-held-7aea6a0257d6').then(({mountCompanyWindowPreview,createCompanyWindowRead})=>{if(cc())mountCompanyWindowPreview(cr,{environment:'staging',read:createCompanyWindowRead({client:supabase,actorId:actor,origin:co,environment:'staging',isCurrent:cc}),isCurrent:cc});}).catch(()=>{if(cc())cr.textContent='Official two-window local preview unavailable. No schedule changed.';});const dr=$('#content').ownerDocument.createElement('div');dr.id='company-recurring-window-draft';cr.after(dr);const dc=()=>dr.isConnected&&cc();import('./owner-company-recurring-window-draft.mjs?v=20261229-dynamic-term-receipt-888c89843cea').then(({mountRecurringCompanyDraft,createRecurringDraftApi})=>{if(dc())mountRecurringCompanyDraft(dr,{environment:'staging',api:createRecurringDraftApi({client:supabase,actorId:actor,origin:co,environment:'staging',isCurrent:dc}),isCurrent:dc});}).catch(()=>{if(dc())dr.textContent='Recurring draft controls unavailable. Existing withdrawal rule unchanged.';});}
 if(panelTarget.stage===false&&panelTarget.url==='https://zspcgyhchaqpiyujyxqp.supabase.co'&&current()){const dr=$('#content').ownerDocument.createElement('div');dr.id='company-recurring-window-draft';$('#usd-withdrawal-root').after(dr);const co=panelTarget.url,dc=()=>dr.isConnected&&current()&&panelTarget.stage===false&&panelTarget.url===co;import('./owner-company-recurring-window-draft.mjs?v=20261229-dynamic-term-receipt-888c89843cea').then(({mountRecurringCompanyDraft,createRecurringDraftApi})=>{if(dc())mountRecurringCompanyDraft(dr,{environment:'production',api:createRecurringDraftApi({client:supabase,actorId:actor,origin:co,environment:'production',isCurrent:dc}),isCurrent:dc});}).catch(()=>{if(dc())dr.textContent='Production recurring draft controls unavailable. Existing withdrawal rule unchanged.';});}
 const optionalWithdrawalViews=[
  import('./owner-merchant-external-salary-policy.mjs?v=20261230-production-opening-promo-884a51b0e8af').then(({mountExternalMerchantBusinessPolicy,createExternalMerchantBusinessPolicyApi})=>{const root=$('#merchant-external-salary-policy-root'),here=()=>Boolean(root?.isConnected&&current()&&page==='withdrawal'&&panelTarget.url===destinationOrigin&&(panelTarget.stage?'staging':'production')===environment);if(here())return mountExternalMerchantBusinessPolicy(root,{api:createExternalMerchantBusinessPolicyApi({client:supabase,actorId:actor,origin:destinationOrigin,environment,isCurrent:here}),isCurrent:here});}).catch(()=>{const root=$('#merchant-external-salary-policy-root');if(current()&&page==='withdrawal'&&panelTarget.url===destinationOrigin&&root?.isConnected)root.textContent='External Merchant business policy unavailable. Existing withdrawal unchanged.';}),
  import('./owner-agency-transfer-policy.mjs?v=20261228-production-agency-transfer-draft-ee7df95c1af1').then(({mountAgencyTransferPolicy,createAgencyPolicyApi})=>{if(current()){const el=$('#agency-transfer-policy-root'),origin=panelTarget.url,here=()=>el.isConnected&&current()&&panelTarget.url===origin;mountAgencyTransferPolicy(el,{api:createAgencyPolicyApi({client:supabase,actorId:actor,origin,environment,isCurrent:here}),isCurrent:here});}}).catch(()=>{if(current())$('#agency-transfer-policy-root').textContent='Agency Transfer draft unavailable. Reload to retry.';}),
  import('./withdrawal-pin-reset.mjs?v=20261222-withdrawal-pin-557c6e43bd21').then(({showWithdrawalPinReset})=>{if(current())showWithdrawalPinReset({root:$('#withdrawal-pin-root'),client:supabase,actorId:actor,origin:panelTarget.url,isCurrent:current});})
   .catch(()=>{if(current())$('#withdrawal-pin-root').textContent='PIN reset controls unavailable. Reopen Withdrawal to retry.';}),
  import('./owner-withdrawal-route-readiness.mjs?v=20261230-company-country-options-92403435fd7c').then(({mountWithdrawalRouteReadiness,createWithdrawalReadinessPanelRpc})=>{if(current())mountWithdrawalRouteReadiness($('#withdrawal-route-readiness-root'),{rpc:createWithdrawalReadinessPanelRpc({client:supabase,actorId:actor,origin:panelTarget.url,environment,isCurrent:current}),environment,isCurrent:current,actorId:actor});})
   .catch(()=>{if(current())$('#withdrawal-route-readiness-root').textContent='Route readiness unavailable. Existing withdrawal controls remain separate.';}),
  import('./owner-withdrawal-destination-route-control.mjs?v=20261229-destination-route-602654e1a266').then(({attachWithdrawalDestinationRouteControl})=>{const root=$('#withdrawal-destination-route-root'),here=()=>Boolean(root?.isConnected&&current()&&page==='withdrawal'&&panelTarget.url===destinationOrigin&&(panelTarget.stage?'staging':'production')===environment);if(here())return attachWithdrawalDestinationRouteControl({root,client:supabase,actor,origin:destinationOrigin,lane:environment,isCurrent:here});}).catch(()=>{const root=$('#withdrawal-destination-route-root');if(current()&&page==='withdrawal'&&panelTarget.url===destinationOrigin&&root?.isConnected)root.textContent='Destination route evidence unavailable. Existing withdrawal unchanged.';})
 ];
 const [{showUsdFinance},{showMerchantResolution}]=await Promise.all([import('./usd-finance.js?v=20261230-country-company-draft-64f7b1e294a9'),import('./merchant-resolution.mjs?v=20261225-pending-attestation-47d2c9d38820')]);if(!current())return;const results=await Promise.allSettled([showMerchantResolution({root:$('#merchant-resolution-root'),rpc,client:supabase,actorId:actor,origin:panelTarget.url,environment,isCurrent:current}),showUsdFinance({root:$('#usd-withdrawal-root'),rpc,client:supabase,actorId:actor,origin:panelTarget.url,isCurrent:current,sections:'withdrawal'})]);if(current())results.forEach((r,i)=>{if(r.status==='rejected')$(i===0?'#merchant-resolution-root':'#usd-withdrawal-root').textContent='Withdrawal controls unavailable. Reload to verify.';});await Promise.allSettled(optionalWithdrawalViews);},
 sharedMusic:async(token)=>{
  if(!authority.is_founder)throw Error('Founder access required');
  const boot=bootRevision,actor=activeSessionUser,origin=panelTarget.url,{showSharedRoomMusic}=await import('./shared-room-music.mjs?v=20270101-exact-receipt-session');
  const current=()=>token===navigationRevision&&boot===bootRevision&&activeSessionUser===actor&&panelTarget.url===origin&&authority.is_founder===true;
  if(!current()||!actor)return;
  await showSharedRoomMusic({root:$('#content'),client:supabase,isCurrent:current,environment:panelTarget.stage?'Staging':'Production',actorId:actor});
  if(panelTarget.stage&&current()){const {mountSharedMusicStageTest}=await import('./shared-room-music-test.mjs?v=20261219');if(current())mountSharedMusicStageTest({root:$('#content'),client:supabase,publicKey:panelTarget.key,isCurrent:current,validateSession:validateStagePanelSession});}
 },
 privateMp3:async(token)=>{
  if(!panelTarget.stage||!authority.is_founder)throw Error('Staging Founder access required');
  const boot=bootRevision,{showPrivateMp3Page}=await import('./owner-private-mp3.mjs?v=20261213');
  if(token!==navigationRevision||boot!==bootRevision)return;
  const current=()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true;
  await showPrivateMp3Page({root:$('#content'),rpc:createPrivateMp3PageRequest(current),isCurrent:current,environment:'staging',toast});
  if(!current())return;
  const clockRoot=$('#content'),clockActor=activeSessionUser,clockCurrent=()=>clockRoot.isConnected&&current()&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'&&activeSessionUser===clockActor&&!!clockActor;
  if(clockCurrent())try{const [{verifyOwnStageMp3},{mountStage173PrivateProof}]=await Promise.all([import('./owner-private-mp3-test.mjs?v=20261218-stage150'),import('./owner-stage173-generated-proof.mjs?v=20261227-stage173-a613ffff8029')]);if(clockCurrent())mountStage173PrivateProof({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession,publicKey:panelTarget.key,verifyMp3:verifyOwnStageMp3});}catch{/* Existing private MP3 controls remain unchanged. */}
  if(clockCurrent())try{const {mountStage173CompactRegistration}=await import('./owner-stage173-native-clock-mount.mjs?v=20261227-stage173-f6a078564826');if(clockCurrent())mountStage173CompactRegistration({root:clockRoot,client:supabase,origin:panelTarget.url,actor:clockActor,isCurrent:clockCurrent,validateSession:validateStagePanelSession});}catch{/* Existing private MP3 controls remain unchanged. */}
 },
 backendInventory:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const boot=bootRevision;const [{showBackendInventory},response]=await Promise.all([import('./backend-inventory.mjs?v=20270101-work-center-catalogue'),fetch('./backend-contracts.json?v=20270101-work-center-catalogue')]);if(token!==navigationRevision||boot!==bootRevision)return;if(!response.ok)throw Error('Contract inventory unavailable');const contracts=await response.json();if(token!==navigationRevision||boot!==bootRevision)return;await showBackendInventory({root:$('#content'),client:supabase,environment:panelTarget.stage?'Staging':'Production',contracts,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true});if(token!==navigationRevision||boot!==bootRevision||!authority.is_founder)return;const {showOperationalReadiness}=await import('./operational-readiness.mjs?v=20261220-combined-task-usd-final1');if(token!==navigationRevision||boot!==bootRevision)return;await showOperationalReadiness({root:$('#content'),client:supabase,environment:panelTarget.stage?'Staging':'Production',isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true,navigate:name=>go(name)});},
 voiceProviders:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');if(!panelTarget.stage){const boot=bootRevision,actor=activeSessionUser,current=()=>token===navigationRevision&&boot===bootRevision&&activeSessionUser===actor&&authority.is_founder===true;const {showProductionVoiceCapability,createProductionVoiceRpc,createProductionZegoMappingRpc}=await import('./owner-production-voice-capability.mjs?v=20261223-zego-draft');if(current()&&actor)await showProductionVoiceCapability({root:$('#content'),isCurrent:current,environment:'production',rpc:createProductionVoiceRpc({client:supabase,actor,origin:panelTarget.url,isCurrent:current}),mappingRpc:createProductionZegoMappingRpc({client:supabase,actor,origin:panelTarget.url,isCurrent:current})});return;}const boot=bootRevision,{showOwnerVoiceProviderPage,createStageVoiceV2Rpc}=await import('./owner-voice-provider-page.mjs?v=20261231-voice-sync-18da93e00783');if(token!==navigationRevision||boot!==bootRevision)return;const current=()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true;const actor=activeSessionUser,origin=panelTarget.url,v2Current=()=>current()&&activeSessionUser===actor&&panelTarget.stage&&panelTarget.url===origin;let mountScopeReadiness=()=>{};if(v2Current()&&origin==='https://supaxsiylqysvzutwjrw.supabase.co'&&actor)try{const {mountStageScopeReadiness}=await import('./owner-stage-scope-readiness.mjs?v=20270101-diagnostic-categories-1919e6361981');mountScopeReadiness=()=>{if(v2Current())mountStageScopeReadiness({root:$('#content'),client:supabase,actor,origin,isCurrent:v2Current,validateSession:validateStagePanelSession});};}catch{/* Preserve existing Voice controls; readiness remains unavailable. */}if(!v2Current())return;await showOwnerVoiceProviderPage({root:$('#content'),client:supabase,environment:'staging',isCurrent:current,toast,rpc:createVoicePageRequest(current),v2Rpc:createStageVoiceV2Rpc({client:supabase,actor,origin,isCurrent:v2Current}),mountScopeReadiness});},
 gameFunding:async(token)=>{if(!panelTarget.stage||!authority.is_founder)throw Error('Staging Founder access required');const {showGameFunding}=await import('./game-funding.js?v=20261212-dual-wallet');if(token!==navigationRevision)return;const boot=bootRevision;await showGameFunding({root:$('#content'),client:supabase,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true,toast});},
 taskGifts:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showTaskGiftControl}=await import('./task-gift-control.mjs?v=c550af664b5b');if(token!==navigationRevision)return;const boot=bootRevision;await showTaskGiftControl({root:$('#content'),rpc,client:supabase,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true,toast});},
 tasks:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showTasksControl}=await import('./tasks-control.mjs?v=20261224-cashback-root-02e06bb889ce');if(token!==navigationRevision)return;const boot=bootRevision;await showTasksControl({root:$('#content'),client:supabase,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true,toast});},
 greedyLionOne:async(token)=>{if(!panelTarget.stage||!authority.is_founder)throw Error('Staging Founder access required');const {showGreedyLionOne}=await import('./greedy-lion-one.js?v=20261212-wallet-2');if(token!==navigationRevision)return;const boot=bootRevision;await showGreedyLionOne({root:$('#content'),client:supabase,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true,toast});},
 greedyLionWallet:async(token)=>{if(!authority.is_founder)throw Error('Founder permission required');if(taskStageEnabled())return PAGES.gameFunding(token);const {showGreedyLionWalletMode}=await import('./greedy-lion-wallet.js?v=20261210-demo');if(token===navigationRevision)await showGreedyLionWalletMode({root:$('#content'),rpc,isCurrent:()=>token===navigationRevision&&authority.is_founder===true,toast});},
 ownerRelationships:async(token)=>{
  if(authority.is_founder!==true||!activeSessionUser)throw Error('Founder access required');
  const session=bootRevision,actor=activeSessionUser,origin=panelTarget.url;
  const current=()=>token===navigationRevision&&session===bootRevision&&page==='ownerRelationships'&&authority.is_founder===true&&activeSessionUser===actor&&panelTarget.url===origin;
  const {showOwnerRelationships}=await import('./owner-relationships.mjs?v=20261224-effective-8822ac1abb9e');
  if(!current()||!renderPage(token,'<div id="owner-relationship-controls"></div><div id="owner-device-lookup"></div>'))return;
  const relationshipRoot=$('#owner-relationship-controls'),deviceRoot=$('#owner-device-lookup');
  await showOwnerRelationships({root:relationshipRoot,client:supabase,isCurrent:current,toast});
  if(!current()||!deviceRoot.isConnected)return;
  try{
   const {mountOwnerDeviceLookup}=await import('./owner-device-controls.mjs?v=20261224-held-b959787216de');
   if(!current()||!deviceRoot.isConnected)return;
   ownerDeviceLookup=mountOwnerDeviceLookup(deviceRoot,{getContext:()=>current()?{founderVerified:true,actorKey:actor,sessionRevision:String(session),environment:panelTarget.stage?'staging':'production'}:null});
  }catch{if(current()&&deviceRoot.isConnected)deviceRoot.textContent='Device Lookup unavailable. No lookup or reset was sent.';}
 },
 roleApplications:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showRoleApplications}=await import('./role-applications.js?v=20261117-review');if(token!==navigationRevision)return;const roleRoot=$('#content'),session=bootRevision,actor=activeSessionUser,current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true;await showRoleApplications({root:roleRoot,client:supabase,isFounder:authority.is_founder,isCurrent:current,toast});if(!current())return;try{const {attachHostAgencyConsentPreview}=await import('./owner-host-agency-consent-preview.mjs?v=054e84fd18a2');if(current())await attachHostAgencyConsentPreview({root:roleRoot,client:supabase,actor,isCurrent:current});}catch{/* Do not interrupt official role application review if this capability is unavailable. */}try{const {attachTeamConsentPreview}=await import('./owner-team-consent-preview.mjs?v=97c82912d20c');if(current())await attachTeamConsentPreview({root:roleRoot,client:supabase,actor,isCurrent:current});}catch{/* Keep established application and Host consent history usable. */}try{const {attachRegionRecruitmentReview}=await import('./owner-region-recruitment-review.mjs?v=20261225-held-02610b3cc764');if(current())await attachRegionRecruitmentReview({root:roleRoot,client:supabase,actor,environment:panelTarget.stage?'staging':'production',origin:panelTarget.url,isCurrent:current});}catch{/* Recruitment remains unavailable; established roles stay usable. */}},
 giftRankEvents:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showGiftRankEvents}=await import('./gift-rank-events.js?v=20261230-official-top10-draft-5e6e29fa0959');if(token!==navigationRevision)return;const gr=$('#content'),gift=gr.ownerDocument.createElement('div');gr.replaceChildren(gift);await showGiftRankEvents({root:gift,rpc,isCurrent:()=>token===navigationRevision,toast});const da=activeSessionUser,db=bootRevision,di=panelTarget.url,dl=()=>gr.isConnected&&token===navigationRevision&&db===bootRevision&&da===activeSessionUser&&authority.is_founder===true&&panelTarget.url===di;if(dl()){const held=gr.ownerDocument.createElement('button');held.type='button';held.className='btn';held.textContent='BD / PK held reward proposals';held.onclick=()=>{if(dl())void go('banners');};gr.prepend(held);}if(dl()&&((panelTarget.stage===true&&di==='https://supaxsiylqysvzutwjrw.supabase.co')||(panelTarget.stage===false&&di==='https://zspcgyhchaqpiyujyxqp.supabase.co'))){const agency=gr.ownerDocument.createElement('button');agency.type='button';agency.className='btn';agency.textContent='Agency · flat held reward plan';agency.onclick=()=>{if(dl())void go('banners',{focusAgencyFlat:true});};gr.prepend(agency);}if(dl()&&panelTarget.stage===false&&di==='https://zspcgyhchaqpiyujyxqp.supabase.co'){const agency=gr.ownerDocument.createElement('button');agency.type='button';agency.className='btn';agency.textContent='Agency · next-week Top10';agency.onclick=async()=>{if(!dl())return;try{const {showAgencyTop10Admission}=await import('./agency-top10-admission-control.mjs?v=20261224-next-week-6920e67a76d1');if(dl())await showAgencyTop10Admission({client:supabase,document:gr.ownerDocument,origin:di,actor:da,isCurrent:dl});}catch{if(dl())toast('Agency next-week admission unavailable. Reload to verify.');}};gr.prepend(agency);}if(dl()){const star=gr.ownerDocument.createElement('button');star.type='button';star.className='btn';star.textContent='Weekly Star · Per-gift plan';star.onclick=async()=>{if(!dl())return;try{const {showWeeklyStarThresholdDraft}=await import('./weekly-star-threshold-draft.mjs?v=20261230-current-held-0ae6c3fd3c2d');if(dl())await showWeeklyStarThresholdDraft({client:supabase,document:gr.ownerDocument,origin:di,actor:da,isCurrent:dl});}catch{if(dl())toast('Weekly Star plan unavailable. Reload to verify.');}};gr.prepend(star);}if(dl()){const festival=gr.ownerDocument.createElement('button');festival.type='button';festival.className='btn';festival.textContent='User Festival · submitted timing';festival.onclick=async()=>{if(!dl())return;try{const {showUserFestivalTiming}=await import('./owner-user-festival-timing.mjs?v=20261230-submitted-only-247b194439f0');if(dl())await showUserFestivalTiming({client:supabase,document:gr.ownerDocument,origin:di,actor:da,isCurrent:dl});}catch{if(dl())toast('Submitted Festival timing unavailable. Reload to verify.');}};gr.prepend(festival);}if(dl()&&panelTarget.stage===true&&di==='https://supaxsiylqysvzutwjrw.supabase.co'&&page==='giftRankEvents'){const ws=gr.ownerDocument.createElement('div');gr.append(ws);const wc=()=>ws.isConnected&&dl()&&panelTarget.stage===true&&page==='giftRankEvents';import('./owner-weekly-star-reservation-held.mjs?v=20261225-score-held-53e79802731c').then(({mountWeeklyStarReservation})=>{if(wc())mountWeeklyStarReservation({root:ws,client:supabase,actor:da,origin:di,isCurrent:wc});}).catch(()=>{if(wc())ws.textContent='Weekly Star held reservation unavailable. No activation or payout.';});}if(dl()&&panelTarget.stage===false&&di==='https://zspcgyhchaqpiyujyxqp.supabase.co'&&page==='giftRankEvents'){const ps=gr.ownerDocument.createElement('div');gr.append(ps);const pc=()=>ps.isConnected&&dl()&&panelTarget.stage===false&&page==='giftRankEvents';import('./owner-weekly-star-production-held.mjs?v=20261226-score-only-37b20c597772').then(({mountProductionWeeklyStar})=>{if(pc())mountProductionWeeklyStar({root:ps,client:supabase,actor:da,origin:di,isCurrent:pc});}).catch(()=>{if(pc())ps.textContent='Production score-only tracking unavailable. No payout or activation.';});}if(dl()&&((panelTarget.stage===true&&di==='https://supaxsiylqysvzutwjrw.supabase.co')||(panelTarget.stage===false&&di==='https://zspcgyhchaqpiyujyxqp.supabase.co'))&&page==='giftRankEvents'){const eventRoot=gr.ownerDocument.createElement('div');eventRoot.id='weekly-event-reward-held-preview';gr.append(eventRoot);const eventStage=panelTarget.stage,eventCurrent=()=>eventRoot.isConnected&&dl()&&panelTarget.stage===eventStage&&page==='giftRankEvents';try{const {attachEventRewardPreview}=await import('./owner-weekly-event-reward-preview.mjs?v=20261225-prod-held-8d3ccbc2243a');if(eventCurrent())await attachEventRewardPreview({root:eventRoot,client:supabase,actor:da,origin:di,isCurrent:eventCurrent});}catch{if(eventCurrent())eventRoot.textContent='Held weekly Event Reward preview unavailable. Existing gift rank events unchanged.';}}},
 banners:async(token,focus)=>{if(!authority.is_founder)throw Error('Founder access required');const {showBannerWorkspace}=await import('./banner-workspace.js?v=20261225-home-activity-drafts1');if(token!==navigationRevision)return;const outer=$('#content');const reward=document.createElement('div'),timing=document.createElement('div'),invite=document.createElement('div'),banner=document.createElement('div'),presentation=document.createElement('div');outer.replaceChildren(reward,timing,invite,banner,presentation);const isCurrent=()=>token===navigationRevision;const ta=activeSessionUser,tb=bootRevision,to=panelTarget.url,tc=()=>timing.isConnected&&isCurrent()&&tb===bootRevision&&ta===activeSessionUser&&authority.is_founder===true&&panelTarget.url===to;const stageHeld=panelTarget.stage===true&&to==='https://supaxsiylqysvzutwjrw.supabase.co',prodExisting=panelTarget.stage===false&&to==='https://zspcgyhchaqpiyujyxqp.supabase.co';if(stageHeld||prodExisting)void import(stageHeld?'./campaign-timing-controls.mjs?v=20261225-family-stage-score-e81aee8ae685':'./production-existing-campaign-timing-controls.mjs?v=20261230-agency-family-pk-held-b34a8b06015f').then(({showCampaignTimingControls})=>{if(tc())return showCampaignTimingControls({root:timing,client:supabase,actor:ta,origin:to,isCurrent:tc,focusProgram:(stageHeld||prodExisting)&&focus?.focusAgencyFlat===true?'agency_weekly':null});}).catch(()=>{if(tc())timing.textContent='Verified campaign timing controls unavailable.';});void import('./monthly-recharge-fixed-draft.mjs?v=85b283b3cac0').then(({showMonthlyRechargeFixedDraft})=>{if(isCurrent())return showMonthlyRechargeFixedDraft({root:reward,client:supabase,lane:panelTarget.stage?'staging':'production',isCurrent});}).catch(()=>{if(isCurrent())reward.textContent='Monthly Recharge Reward draft controls are unavailable.';});const iq=()=>invite.isConnected&&isCurrent()&&tb===bootRevision&&ta===activeSessionUser&&authority.is_founder===true&&panelTarget.url===to;if(stageHeld||prodExisting)void import(stageHeld?'./invite-qualification-draft.mjs?v=20261229-invite-source-review-1768d98b28e9':'./production-existing-invite-qualification-draft.mjs?v=20261229-invite-source-review-7450a6925c81').then(({showInviteQualificationDraft})=>{if(iq())return showInviteQualificationDraft({root:invite,client:supabase,actor:ta,origin:to,isCurrent:iq});}).catch(()=>{if(iq())invite.textContent='Invite qualification draft unavailable.';});const pc=()=>presentation.isConnected&&isCurrent()&&tb===bootRevision&&ta===activeSessionUser&&authority.is_founder===true&&panelTarget.url===to;const callPresentation=async(name,args={})=>{if(!["owner_banner_workspace_list_v1","owner_list_reward_presentation_categories_v2","owner_load_props_v169","owner_load_reward_presentation_fields_v1","owner_publish_reward_presentation_field_v2","owner_publish_reward_presentation_order_v2","owner_publish_reward_presentation_slot_v2","owner_save_reward_presentation_field_v1","owner_save_reward_presentation_slot_v2"].includes(name))throw Error('Unsupported reward presentation action');if(!pc())throw Error('Owner view changed');const before=await supabase.auth.getSession();if(before.error||before.data?.session?.user?.id!==ta||!pc())throw Error('Owner session changed');const result=await supabase.rpc(name,args);const after=await supabase.auth.getSession();if(!pc()||after.error||after.data?.session?.user?.id!==ta||result.error)throw result.error||Error('Owner session changed');return result.data;};void import('./rewardPresentationOwnerV2.mjs?v=20261223-independent-fields-v2').then(({renderRewardPresentationOwnerV2})=>{if(pc())return renderRewardPresentationOwnerV2({root:presentation,call:callPresentation,actor:ta,lane:panelTarget.stage?'staging':'production',isCurrent:pc,canAct:pc,lock:busy=>presentation.setAttribute('aria-busy',String(busy)),requestId:()=>crypto.randomUUID()});}).catch(()=>{if(pc())presentation.textContent='Independent reward presentation controls unavailable.';});await showBannerWorkspace({root:banner,client:supabase,isCurrent,toast});},
 emoji:async(token)=>{const session=bootRevision,actor=activeSessionUser,origin=panelTarget.url,environment=panelTarget.stage?'staging':'production',current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&panelTarget.url===origin;const {showEmojiControl}=await import('./emoji-control.js?v=20261229-archive-receipt');if(!current())return;const outer=$('#content'),catalogue=document.createElement('div'),cues=document.createElement('div'),manual=document.createElement('div');const founderCurrent=()=>current()&&authority.is_founder===true;if(founderCurrent()){outer.replaceChildren(cues,manual,catalogue);const original=showEmojiControl({root:catalogue,client:supabase,isCurrent:current,isMediaCurrent:founderCurrent,toast});try{const {showRoomPresenceCueControl}=await import('./room-presence-cues.mjs?v=20261230-room-cues-v1');if(founderCurrent())await showRoomPresenceCueControl({root:cues,client:supabase,isCurrent:founderCurrent,actor,environment,toast});}catch(e){if(founderCurrent())cues.textContent='Automatic room cue policy unavailable. Existing Room Emoji catalogue remains available.';}try{const {mountReviewedManualCues,createReviewedCueApi}=await import('./reviewed-manual-room-cues.mjs?v=20261230-review-manual-cues-13211381220f');const manualCurrent=()=>founderCurrent()&&manual.isConnected&&(panelTarget.stage?'staging':'production')===environment;if(manualCurrent()){const api=createReviewedCueApi({client:supabase,actor,lane:environment,origin,isCurrent:manualCurrent});if(!api)throw Error('Invalid lane');await mountReviewedManualCues({root:manual,api,isCurrent:manualCurrent});}}catch{if(founderCurrent()&&manual.isConnected)manual.textContent='Reviewed manual cue batch unavailable; existing catalogue and automatic policy unchanged.';}await original;}else await showEmojiControl({root:outer,client:supabase,isCurrent:current,isMediaCurrent:founderCurrent,toast});},
 salaryPolicy:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const actor=activeSessionUser,session=bootRevision,current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true;if(!renderPage(token,hero('SALARY','Salary center','Host salary uses USD; fixed monthly staff salary uses Coins. Salary Recharge and Advance have separate conversion terms.')+'<div id="salary-policies-root"></div><div id="salary-advance-root"></div><section class="section card" id="bdm-commission-draft-root"></section>'))return;const [{showSalaryPolicy},{showUsdFinance}]=await Promise.all([import('./salary-policy.js?v=20270101-production-shared-music-exact-receipt-463dc3541df8'),import('./usd-finance.js?v=20261230-country-company-draft-64f7b1e294a9')]);if(!current())return;const policyRoot=$('#salary-policies-root');const results=await Promise.allSettled([showSalaryPolicy({root:policyRoot,client:supabase,isCurrent:current,toast}),showUsdFinance({root:$('#salary-advance-root'),rpc,client:supabase,actorId:actor,origin:panelTarget.url,isCurrent:current,sections:'salary'})]);if(!current())return;const duplicated=policyRoot.querySelector('#usdMerchantEnabled')?.closest('fieldset');if(duplicated)duplicated.style.display='none';results.forEach((result,index)=>{if(result.status==='rejected'){const r=index===0?policyRoot:$('#salary-advance-root');r.textContent='This salary section could not load. Reload to verify.';}});const bdmRoot=$('#bdm-commission-draft-root');try{const {mountBdmCommissionDraft}=await import('./owner-bdm-commission-draft.mjs?v=20261225-stage-session-a1e5ed836d4c');if(current()&&bdmRoot?.isConnected)await mountBdmCommissionDraft(bdmRoot,{client:supabase,actor,environment:panelTarget.stage?'staging':'production',isCurrent:current});}catch(error){if(current()&&bdmRoot?.isConnected)bdmRoot.textContent='BDM commission proposal unavailable. Reopen Salary Center to retry.';}},
 roomRecommendations:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showRoomRecommendations}=await import('./room-recommendations.js');if(token!==navigationRevision)return;await showRoomRecommendations({root:$('#content'),client:supabase,isCurrent:()=>token===navigationRevision,toast});},
 roomRewardAppearance:async(token)=>{if(!authority.is_founder&&access.role!=='co_owner')throw Error('Owner access required');const {showRoomRewardAppearance}=await import('./room-reward-appearance.js?v=20261027-upload');if(token!==navigationRevision)return;await showRoomRewardAppearance({root:$('#content'),client:supabase,rpc,isCurrent:()=>token===navigationRevision,toast});},
 contact:async(token)=>{if(!authority.is_founder)throw Error('Founder access required');const {showOfficialContact}=await import('./official-contact.js?v=20261224-production-optional-contact-v1-c59d9104b492');if(token!==navigationRevision)return;await showOfficialContact({root:$('#content'),client:supabase,rpc,isCurrent:()=>token===navigationRevision,toast});if(token!==navigationRevision||!authority.is_founder)return;const boot=bootRevision,actor=activeSessionUser,origin=panelTarget.url,environment=panelTarget.stage?'staging':'production',inboxRoot=document.createElement('div');inboxRoot.id='official-inbox-targets';$('#content').append(inboxRoot);const here=()=>inboxRoot.isConnected&&token===navigationRevision&&boot===bootRevision&&authority.is_founder===true&&activeSessionUser===actor&&panelTarget.url===origin;try{const {mountOfficialInboxTargets,createInboxTargetsApi}=await import('./official-inbox-targets.mjs?v=20261229-production-official-inbox-targets-862d4e2429b4');if(here())mountOfficialInboxTargets(inboxRoot,{api:createInboxTargetsApi({client:supabase,actorId:actor,origin,environment,isCurrent:here}),isCurrent:here});}catch{if(here())inboxRoot.textContent='Inbox contacts unavailable. External contacts remain unchanged.';}if(!here())return;const b=document.createElement('button');b.textContent='Manage country official contacts';b.onclick=async()=>{const {showCountryContactControls}=await import('./country-contact-controls.mjs?v=20261229-official-support-98c49f6fc8df');if(token===navigationRevision&&boot===bootRevision&&authority.is_founder)await showCountryContactControls({client:supabase,document,isCurrent:()=>token===navigationRevision&&boot===bootRevision&&authority.is_founder===true});};$('#content').append(b);},
 gifts:async(token,videoDraft)=>{if(!authority.is_founder)throw Error("Founder permission required");const session=bootRevision,actor=activeSessionUser,current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true;const {showGiftControl}=await import("./gift-control.js?v=20261229-archive-receipt");if(!current())return;await showGiftControl({root:$("#content"),rpc,client:supabase,isCurrent:current,isMediaCurrent:current,toast,videoDraft,reuseAsEntry:draft=>go('props',draft)})},
 props:async(token,videoDraft)=>{
 const session=bootRevision,actor=activeSessionUser,isCurrent=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor;
 const [{showPropsControl},{showStoreLock}]=await Promise.all([import('./props-control.js?v=20261229-chair-mode'),import('./store-owner-toggle.js?v=20261230-four-chair-exception-90ee531acca5')]);
 if(!isCurrent())return;
 const root=$('#content'),lockRoot=document.createElement('div'),catalogRoot=document.createElement('div');
 root.replaceChildren(lockRoot,catalogRoot);
 await Promise.all([showStoreLock({root:lockRoot,rpc,isCurrent,toast}),showPropsControl({root:catalogRoot,rpc,client:supabase,isCurrent,isMediaCurrent:()=>isCurrent()&&authority.is_founder===true,toast,videoDraft,isFounder:authority.is_founder===true,environment:panelTarget.stage?'staging':'production',grantStorage:globalThis.localStorage,reuseAsGift:authority.is_founder?draft=>go('gifts',draft):null})]);
 if(isCurrent()&&panelTarget.stage&&authority.is_founder===true){const recoverRoot=document.createElement('section'),open=document.createElement('button');open.type='button';open.className='mini';open.textContent='CP approved private artwork recovery';recoverRoot.append(open);root.append(recoverRoot);const origin=panelTarget.url,alive=()=>recoverRoot.isConnected&&isCurrent()&&panelTarget.stage&&panelTarget.url===origin&&authority.is_founder===true;open.onclick=async()=>{if(!alive())return;open.disabled=true;try{const {showCPMissingOnlyRecovery}=await import('./cp-missing-private-media-recovery.mjs?v=6e57fcfd43a8');if(alive())await showCPMissingOnlyRecovery({root:recoverRoot,client:supabase,actor,isCurrent:alive,isFounder:()=>authority.is_founder===true,toast});}catch(err){if(alive()){open.disabled=false;toast('CP recovery unavailable; catalogue unchanged.');}}};}
 },
 overview:async(token)=>{let d=await pageRead('staff_dashboard_counts');cache.counts=d;if(!renderPage(token,hero('REAL-TIME OPERATIONS','Everything important, one command surface','Live backend totals are permission-scoped. Every control below re-checks authority on the server.')+`<div class="grid">${card('Users',fmt(d.users))}${card('Rooms',fmt(d.rooms))}${card('Live rooms',fmt(d.live_rooms))}${card('Open reports',fmt(d.open_reports))}${card('Families',fmt(d.families))}${card('Agencies',fmt(d.agencies))}${card('Support',fmt(d.open_support))}${card('Staff scope',authority.roles?.length||0,authority.primary_role)}</div>`))return;},
 hierarchy:async(token)=>{let[tree,roles]=await Promise.all([pageRead('panel_staff_tree'),pageRead('owner_role_summary')]);if(!renderPage(token,hero('PANEL INSIDE PANEL','Authority & descendant tree','Parents see their own descendants. Children cannot inspect parents or protected sibling branches.')+`<div class="grid">${(roles||[]).map(r=>card(r.display_name,fmt(r.member_count),`active assignments · ${(tree||[]).filter(t=>t.role_key===r.role_key).length} visible`)).join('')}</div><div class="section card"><div class="section-head"><h3>My visible staff branch</h3><div class="actions"><button class="mini" data-action="createStaff">Create staff login</button>${authority.is_founder===true?'':'<button class="mini" data-action="assignRole">Assign scoped role</button>'}</div></div><div class="tree">${(tree||[]).map(r=>`<div class="tree-node"><div class="tree-title"><b>${esc(r.display_name||r.role_key)}</b><span class="badge">${esc(r.role_key)}</span> <span class="badge">${esc(r.status||"unknown")}</span></div><small>ID ${esc(r.public_id)} · ${esc(r.context_type)}:${esc(r.context_id)}</small></div>`).join('')||'<div class="empty">No descendants assigned yet</div>'}</div></div>`+(authority.is_founder===true?'<section class="section card" id="owner-scoped-role-root" aria-label="Founder scoped roles"></section><section class="section card" id="bdm-assigned-team-root" aria-label="Founder BDM team assignment"></section>':'') ))return;wire();const root=$('#bdm-assigned-team-root');if(!root||authority.is_founder!==true)return;
  const actor=activeSessionUser,session=bootRevision,environment=panelTarget.stage?'staging':'production';
  const current=()=>root.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true;
  const roleRoot=$('#owner-scoped-role-root');
  try{const {mountScopedRoleControl}=await import('./owner-scoped-role-control.mjs?v=a573c1cec44c');if(current()&&roleRoot?.isConnected)mountScopedRoleControl(roleRoot,{client:supabase,actor,isCurrent:current});}
  catch{if(current()&&roleRoot)roleRoot.textContent='Scoped roles unavailable. Reopen Authority tree to retry.';}
  if(!current())return;
  try{const {mountBdmAssignedTeamPanel}=await import('./owner-bdm-assigned-team.mjs?v=20261222-bdm-team-43541ecbe983');if(current())mountBdmAssignedTeamPanel(root,{rpc:createBdmAssignedTeamPageRequest(current,actor,environment),environment,isFounder:true});}
  catch{if(current())root.textContent='BDM team controls unavailable. Reopen Authority tree to retry.';}
  if(!current())return;
  const heldRoot=document.createElement('section');heldRoot.id='bdm-salary-held-review';heldRoot.setAttribute('aria-label','Founder BDM salary draft review');root.append(heldRoot);
  try{const {mountBdmSalaryHeldPreview}=await import('./owner-bdm-salary-held-preview.mjs?v=20261222-bdm-held-ab3998e0b78a');if(current()&&heldRoot.isConnected)mountBdmSalaryHeldPreview(heldRoot,{rpc:createBdmAssignedTeamPageRequest(current,actor,environment),environment,isFounder:true});}
  catch{if(current()&&heldRoot.isConnected)heldRoot.textContent='BDM salary draft review unavailable. Reopen Authority tree to retry.';}
 },
 users:async(token)=>{let rows=await pageRead('staff_list_users_v2',{p_search:'',p_limit:100});if(!renderPage(token,hero('IDENTITY CONTROL','Users, login & profiles','Searchable scoped users with safe, audited actions.')+table([['ID','public_id'],['Name','display_name'],['Country','country_code'],['Status',r=>`<span class="badge">${esc(r.status)}</span>`],['Online',r=>r.is_online?'● Live':'Offline'],['Actions',r=>`<div class="actions"><button class="mini" data-action="inspectUser" data-id="${r.public_id}">Inspect</button><button class="mini" data-action="editProfile" data-id="${r.public_id}">Edit</button><button class="mini danger" data-action="ban" data-id="${r.public_id}">Restrict</button></div>`]],rows||[])))return;wire()},
 rooms:async(token)=>{let rows=await pageRead('staff_list_rooms',{p_live_only:false,p_search:'',p_limit:100});if(!renderPage(token,hero('ROOM COMMAND','Rooms, seats, access & audio','Inspect and control only rooms inside the active authority scope.')+(authority.is_founder?'<section class="section card" id="owner-baby-room-guide"></section>':'')+table([['Room ID','public_id'],['Room','name'],['Owner','owner_name'],['Live',r=>r.is_live?'🔴 LIVE':'Offline'],['Members','member_count'],['Actions',r=>`<div class="actions"><button class="mini" data-action="inspectRoom" data-id="${r.public_id}">Inspect</button><button class="mini danger" data-action="roomAction" data-id="${r.public_id}">Control</button>${authority.is_founder?`<button class="mini" data-action="roomEvents" data-id="${r.public_id}">Official events</button><button class="mini" data-action="roomDiscovery" data-id="${r.public_id}">Discovery</button>`:''}</div>`]],rows||[])))return;wire();const guideRoot=$('#owner-baby-room-guide'),actor=activeSessionUser,session=bootRevision;
 const current=()=>token===navigationRevision&&session===bootRevision&&activeSessionUser===actor&&authority.is_founder===true&&guideRoot?.isConnected===true;
 if(current()){try{const {mountBabyGuide,createBabyGuidePanelRpc}=await import('./owner-baby-room-guide.mjs?v=20261222-guide-34b403a95a0d');
 if(current())mountBabyGuide({root:guideRoot,rpc:createBabyGuidePanelRpc({client:supabase,origin:panelTarget.url,actor,isCurrent:current}),isCurrent:current});}
 catch{if(current())guideRoot.textContent='BABY room guide unavailable.';}}
 if(current())try{const {mountBabyDiagnostic}=await import('./owner-baby-room-diagnostic.mjs?v=25558583e0a3');if(current())mountBabyDiagnostic({root:$('#content'),client:supabase,origin:panelTarget.url,lane:panelTarget.stage?'staging':'production',actor,rows,isCurrent:current});}catch{/* Existing BABY guide and room controls unchanged. */}
 if(current()&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'&&page==='rooms'){const nativeRoot=document.createElement('section');nativeRoot.className='section card';nativeRoot.id='owner-stage-native-baby-permit';$('#content').append(nativeRoot);const here=()=>current()&&nativeRoot.isConnected&&page==='rooms'&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co';try{const {mountOwnerStageNativePermit}=await import('./owner-stage-native-panel.HELD.mjs?v=0d3cb917da22');if(here())mountOwnerStageNativePermit({root:nativeRoot,client:supabase,origin:panelTarget.url,lane:'staging',actor,isCurrent:here,isFounder:()=>authority.is_founder===true,validateSession:validateStagePanelSession});}catch{if(here())nativeRoot.textContent='Private Stage native test permit unavailable. Nothing approved.';}}
 },
 organizations:async(token)=>{let[a,f]=await Promise.all([pageRead('staff_list_organizations',{p_kind:'agency',p_search:'',p_limit:100}),pageRead('staff_list_organizations',{p_kind:'family',p_search:'',p_limit:100})]);let rows=[...(a||[]).map(x=>({...x,kind:'Agency'})),...(f||[]).map(x=>({...x,kind:'Family'}))];if(!renderPage(token,hero('ORGANIZATION TREE','Agency, family, BD & LD','Ownership and member data stays inside the parent authority branch.')+(authority.is_founder?module('◇','Create my Agency + Host','Founder only. Create an Agency for this signed-in account, without changing its Founder role.','myAgencyHost'):'')+table([['Type','kind'],['Name','name'],['Owner','owner_name'],['Members','member_count'],['Hosts','host_count'],['Status','status']],rows)))return;wire();const orgReviewRoot=document.createElement('section');orgReviewRoot.className='section card';orgReviewRoot.id='ordinary-organization-applications';$('#content').append(orgReviewRoot);const reviewerActor=activeSessionUser,reviewerBoot=bootRevision,reviewerOrigin=panelTarget.url,reviewerCurrent=()=>orgReviewRoot.isConnected&&token===navigationRevision&&reviewerBoot===bootRevision&&reviewerActor===activeSessionUser&&access.is_staff===true&&page==='organizations'&&panelTarget.url===reviewerOrigin;try{const {mountOrganizationApplications}=await import('./organization-application-review.mjs?v=20261225-guarded-2bb26cd8da0f');if(reviewerCurrent())mountOrganizationApplications({root:orgReviewRoot,client:supabase,actor:reviewerActor,origin:reviewerOrigin,isCurrent:reviewerCurrent,toast});}catch{if(reviewerCurrent())orgReviewRoot.textContent='Scoped organization applications unavailable. No review was sent.';}if(authority.is_founder!==true)return;const root=$('#content'),actor=activeSessionUser,session=bootRevision,origin=panelTarget.url,current=()=>root.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='organizations'&&panelTarget.url===origin;const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='My Hosting · independent ON/OFF';b.onclick=async()=>{if(!current())return;b.disabled=true;try{const {showFounderHostIndependent}=await import('./founder-self-host-independent.mjs?v=20261224-ownhost-beafbe38fc1c');if(current())await showFounderHostIndependent({client:supabase,document,origin,actor,isCurrent:current});}catch{if(current())toast('Verified own Host control unavailable.',true);}finally{if(current())b.disabled=false;}};root.append(b);const familyPreviewRoot=document.createElement('section');familyPreviewRoot.className='section card';familyPreviewRoot.id='founder-family-program-preview';root.append(familyPreviewRoot);const familyPreviewCurrent=()=>familyPreviewRoot.isConnected&&current();void import('./owner-family-program-preview.mjs?v=20261229-production-finance-support-cumulative-59f8ecfd52c0').then(({mountFamilyProgramPreview})=>{if(familyPreviewCurrent())mountFamilyProgramPreview({root:familyPreviewRoot,client:supabase,actor,origin,lane:panelTarget.stage?'staging':'production',isCurrent:familyPreviewCurrent});}).catch(()=>{if(familyPreviewCurrent())familyPreviewRoot.textContent='Verified Family Program preview unavailable. No policy or financial action was sent.';});},
 moderation:async(token)=>{let[q,b,h]=await Promise.all([pageRead('owner_moderation_queue',{p_status:'open',p_limit:100}),pageRead('owner_active_bans',{p_limit:100}),restrictionHistory()]);if(!renderPage(token,hero('TRUST & SAFETY','Reports, silence, ban & restore','Review evidence before applying the narrowest safe action.')+`<div class="grid">${card('Open moderation',q?.length||0)}${card('Active restrictions',b?.length||0)}${card('Permission',has('moderation.manage')?'Granted':'Scoped')}${card('Audit','Always on')}</div><div class="section">${table([['Reason','reason'],['Target','target_type'],['Created','created_at'],['Status','status']],q||[])}</div><div class="section"><div class="section-head"><h3>Active restrictions</h3><button class="mini" data-action="ban">New restriction</button></div>${table([['Type','target_type'],['Target',moderationTarget],['Reason','reason'],['Expires','expires_at'],['Action',r=>`<button class="mini" data-action="revokeBan" data-id="${r.id}">Restore</button>`]],b||[])}</div>${historySection(h)}`))return;wire()},
 finance:async(token)=>{let rows=await pageRead('owner_finance_activity_report',{p_asset:'all',p_limit:200});if(!renderPage(token,hero('ECONOMY LEDGER','Finance, wallet & transfer','Coin/diamond adjustments are server-authoritative and permanently audited.')+`<div class="module-grid">${module('＋','Wallet adjustment','Add or remove coins/diamonds with a mandatory reason.','walletAdjust')}${module('◫','User finance report','Inspect balances and canonical ledger history.','financeReport')}${module('⇄','Seller balance','Fund or reduce seller inventory safely.','sellerAdjust')}${authority.is_founder?module('⇄','Diamond → Coin exchange','Change exchange percentage and minimum diamonds.','diamondExchange')+module('◎','Country / Currency rates','Open existing country FX display controls. No wallet or payout policy change.','countryCurrency'):''}</div>${authority.is_founder?'<div id="founder-wallet-preview-root"></div>':''}<div class="section">${table([['When','created_at'],['Asset','asset'],['Amount',r=>`<b style="color:${Number(r.amount)>=0?'#59e391':'#ff5577'}">${fmt(r.amount)}</b>`],['User','target_name'],['ID','target_public_id'],['Actor','actor_name'],['Reason','note']],rows||[])}</div>`))return;wire();if(!authority.is_founder)return;const host=$('#founder-wallet-preview-root'),actor=activeSessionUser,session=bootRevision,origin=panelTarget.url;const current=()=>Boolean(host?.isConnected&&token===navigationRevision&&page==='finance'&&session===bootRevision&&activeSessionUser===actor&&panelTarget.url===origin&&authority.is_founder===true);try{const {mountFounderWalletGuarded}=await import('./owner-wallet-preview.mjs?v=20270101-production-old-balance-review-e8389eb274b4');if(current())mountFounderWalletGuarded({root:host,client:supabase,actor,origin,isCurrent:current});}catch{if(current())host.textContent='Wallet preview unavailable. No balances changed.';}},
 commerce:async(token)=>{let[d,s,w]=await Promise.all([pageRead('owner_load_payment_controls'),pageRead('owner_settlement_queue',{p_status:'pending',p_limit:100}),pageRead('owner_withdrawal_history',{p_status:'all',p_limit:100})]);if(!renderPage(token,hero('COMMERCE CONTROL','Recharge, payments & settlements','Google Play packages, recharge rails and payouts remain backend-authoritative.')+`<div class="grid">${card('Online purchase',d?.online_purchase_enabled?'ON':'OFF')}${card('Packages',d?.packages?.length||0)}${card('Pending settlements',s?.length||0)}${card('Withdrawals',w?.length||0)}</div><div class="module-grid section">${module('◆','Global payment master switch','Enable or pause new online coin purchases under the existing global policy.','paymentToggle')}${module('⇄','Global recharge limits','Existing seller and merchant recharge ceilings.','rechargeLimits')}${authority.is_founder?module('◎','Country / Currency rates','Open existing country FX display controls. Actual payment terms remain separate.','countryCurrency'):module('✓','Settlement review','Approve, reject and record external reference.','settlement')}</div>`))return;wire();if(authority.is_founder!==true)return;const root=$('#content'),actor=activeSessionUser,session=bootRevision,origin=panelTarget.url,current=()=>root.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='commerce'&&panelTarget.url===origin;const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Google Play · activate clean coin tiers';b.onclick=async()=>{if(!current())return;b.disabled=true;try{const {showCleanGooglePlayTiersHeld}=await import('./google-play-clean-tiers-held.mjs?v=20261224-active-f93790b750fb');if(current())await showCleanGooglePlayTiersHeld({client:supabase,document,origin,actor,isCurrent:current});}catch{if(current())toast('Verified clean package activation unavailable.',true);}finally{if(current())b.disabled=false;}};root.append(b);const providerStatus=document.createElement('section');providerStatus.className='section card';root.append(providerStatus);const providerCurrent=()=>current()&&providerStatus.isConnected;void import('./owner-payment-provider-readiness.mjs?v=20261229-production-finance-support-cumulative-029613cc30b5').then(({mountPaymentProviderReadiness})=>{if(providerCurrent())return mountPaymentProviderReadiness({root:providerStatus,client:supabase,actor,origin,environment:panelTarget.stage?'staging':'production',isCurrent:providerCurrent});}).catch(()=>{if(providerCurrent())providerStatus.textContent='Payment readiness unavailable. No provider, country or card admission is confirmed.';});const sellerSetup=document.createElement('section');sellerSetup.className='section card';root.append(sellerSetup);try{const {mountCoinSellerSetupProposal}=await import('./owner-coin-seller-setup-proposal.mjs?v=20261229-canonical-totals-9e97848191db');if(current())await mountCoinSellerSetupProposal({root:sellerSetup,client:supabase,actor,origin,environment:panelTarget.stage?'staging':'production',isCurrent:current});}catch{if(current())sellerSetup.textContent='Seller setup proposal unavailable. Existing application and checkout settings are unchanged.';}const sellerChannels=document.createElement('section');sellerChannels.className='section card';root.append(sellerChannels);try{const {mountCoinSellerChannelsHeld}=await import('./owner-coin-seller-channel-registry-held.mjs?v=20261229-held-1b6b43062a9f');if(current())await mountCoinSellerChannelsHeld({root:sellerChannels,client:supabase,actor,origin,environment:panelTarget.stage?'staging':'production',isCurrent:current});}catch{if(current())sellerChannels.textContent='Private seller channel proposal unavailable. All payment and release gates remain unchanged.';}},
 premium:async(token)=>{if(!renderPage(token,hero('PREMIUM IDENTITY','VIP 0–100 · SVIP 1–10','VIP and SVIP are separate systems with separate permission and reversal controls.')+`<div class="module-grid">${authority.is_founder?module('🎁','Manual rewards','Preview, grant and reverse audited rewards.','manualRewards')+module('◇','Unique IDs','Inventory, assignment, expiry, freeze, transfer and revoke.','vanityControls'):''}${module('✦','VIP control','Preview, set, add, freeze or reverse VIP operations.','vip')}${authority?.is_founder?module('◷','SVIP daily bonus','Per-tier daily claim amounts and availability.','svipDaily'):''}${authority?.is_founder?module('◉','SVIP privacy','Ghost Visit and Anti-tracking availability per tier.','svipPrivacy'):''}${module('♛','SVIP control','Tier, expiry, revoke and reversal with version checks.','svip')}${module('◇','Cosmetics & vanity','Frames, entries, bubbles, badges and unique IDs.','cosmetic')}${module('🎁','Gift catalogue','Create, edit, feature and deactivate gifts.','gift')}</div>`))return;wire()},
 recovery:async(token)=>{if(!renderPage(token,hero('SAFE RECOVERY','Reset & Recovery','Business start is read-only. Legacy single and bulk reset controls are held.')+`<div class="module-grid">${module('❄','Wallet / progression freeze','Freeze or restore the narrowest subsystem.','freeze')}${module('⌫','Entity lifecycle','Record preview, review history and confirm room/family/agency lifecycle.','lifecycle')}</div>`+(authority.is_founder===true?'<section class="section card" id="owner-genuine-business-preview" aria-label="Business Start Preview"></section>':'')))return;wire();const host=$('#owner-genuine-business-preview');if(!host)return;const session=bootRevision,actor=activeSessionUser,current=()=>host.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&page==='recovery'&&authority.is_founder===true;try{const {mountGenuineBusinessPreview}=await import('./owner-genuine-business-preview.mjs?v=f41db20d44b9');if(current())mountGenuineBusinessPreview(host,{client:supabase,actor,isCurrent:current});}catch{if(current())host.textContent='Read-only preview unavailable. No reset was requested.';}
  if(current()&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co'){const trial=host.ownerDocument.createElement('section');trial.className='section card';trial.id='stage-trial-reset-preview';trial.setAttribute('aria-label','Staging trial reset read-only preview');host.after(trial);
    const trialCurrent=()=>current()&&trial.isConnected&&panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co';
    try{const {mountStageTrialResetPreview}=await import('./owner-stage-trial-reset-preview.mjs?v=20261231-stage-preview-a629321831e1');if(trialCurrent())mountStageTrialResetPreview({root:trial,client:supabase,actor,origin:panelTarget.url,isCurrent:trialCurrent});}catch{if(trialCurrent())trial.textContent='Stage options preview unavailable. No reset was requested.';}
  }},
 audit:async(token)=>{let[o,e,h]=await Promise.all([pageRead('owner_operation_history',{p_limit:200}),pageRead('owner_evidence_vault',{p_query:'',p_entity_type:'all',p_limit:100,p_before:null}),restrictionHistory()]);if(!renderPage(token,hero('IMMUTABLE GOVERNANCE','Who · when · where · what','Operation history and evidence are read through protected server functions.')+`<div class="grid">${card('Operations',o?.length||0)}${card('Evidence records',e?.length||0)}${card('Audit access',has('audit.view')?'Granted':'Owner scoped')}${card('Retention','Backend policy')}</div><div class="section">${table([['When','created_at'],['Operation','operation_type'],['State','status'],['Actor','actor_public_id'],['Target','scope_type'],['Reason','reason']],o||[])}</div>${historySection(h)}`))return;},
 ownerRewardsIndex:async(token)=>{
  if(authority.is_founder!==true||!activeSessionUser)throw Error('Founder access required');
  const session=bootRevision,actor=activeSessionUser;
  const {ownerRewardRoutes}=await import('./owner-rewards-index.mjs?v=20261230-c8dabd8eb360');
  if(token!==navigationRevision||session!==bootRevision||actor!==activeSessionUser||authority.is_founder!==true||page!=='ownerRewardsIndex')return;
  const cards=ownerRewardRoutes(true).map(([key,title,description])=>module('◇',esc(title),esc(description),'rewardIndex:'+key)).join('');
  if(!renderPage(token,hero('REWARD CONTROLS','Rewards controls','Open the existing protected controls. This index does not change, publish or grant any reward.')+'<div class="module-grid">'+cards+'</div><p class="muted">Gift ranking events and Room Reward appearance retain their existing separate navigation.</p><div id="monthly-recharge-january-schedule"></div><div id="private-lp-drafts-root"></div><div id="old-reward-review-holds-root"></div>'+(((panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co')||(panelTarget.stage===false&&panelTarget.url==='https://zspcgyhchaqpiyujyxqp.supabase.co'))?'<div id="birthday-reward-held-preview"></div>':'')))return;
  wire();
  const januaryRoot=$('#monthly-recharge-january-schedule'),januaryOrigin=panelTarget.url;
  const januaryCurrent=()=>januaryRoot?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='ownerRewardsIndex'&&panelTarget.url===januaryOrigin;
  void import('./owner-monthly-recharge-january-schedule.mjs?v=20261225-january-rev1-held').then(({attachJanuarySchedule})=>{if(januaryCurrent())return attachJanuarySchedule({root:januaryRoot,client:supabase,actor,origin:januaryOrigin,isCurrent:januaryCurrent});}).catch(()=>{if(januaryCurrent())januaryRoot.textContent='January unchanged policy admission unavailable.';});
  if(!((panelTarget.stage===true&&panelTarget.url==='https://supaxsiylqysvzutwjrw.supabase.co')||(panelTarget.stage===false&&panelTarget.url==='https://zspcgyhchaqpiyujyxqp.supabase.co')))return;
  const lpRoot=$('#private-lp-drafts-root'),lpOrigin=panelTarget.url,lpCurrent=()=>lpRoot?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='ownerRewardsIndex'&&panelTarget.url===lpOrigin;
  void import('./owner-private-lp-drafts.mjs?v=20261230-private-lp-drafts-0f16d44033fc').then(({mountPrivateLpDraft,createPrivateLpDraftApi})=>{if(lpCurrent())return mountPrivateLpDraft(lpRoot,{api:createPrivateLpDraftApi({client:supabase,actor,origin:lpOrigin,isCurrent:lpCurrent}),isCurrent:lpCurrent});}).catch(()=>{if(lpCurrent())lpRoot.textContent='Private Lucky Pocket drafts unavailable. Room policy unchanged.';});
  const reviewRoot=$('#old-reward-review-holds-root'),reviewOrigin=panelTarget.url,reviewCurrent=()=>reviewRoot?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='ownerRewardsIndex'&&panelTarget.url===reviewOrigin;
  void import('./owner-reward-review-holds.mjs?v=0338b3347da4').then(async({mountRewardReviewHolds,mountRewardReviewRequests})=>{if(!reviewCurrent())return;await mountRewardReviewHolds({root:reviewRoot,client:supabase,actor,origin:reviewOrigin,isCurrent:reviewCurrent});if(reviewCurrent())await mountRewardReviewRequests({root:reviewRoot,client:supabase,actor,origin:reviewOrigin,isCurrent:reviewCurrent});}).catch(()=>{if(reviewCurrent())reviewRoot.textContent='Live hold status unavailable; no change made.';});
  const birthdayRoot=$('#birthday-reward-held-preview'),origin=panelTarget.url,birthdayStage=panelTarget.stage;
  const birthdayCurrent=()=>birthdayRoot?.isConnected&&token===navigationRevision&&session===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&page==='ownerRewardsIndex'&&panelTarget.stage===birthdayStage&&panelTarget.url===origin;
  try{const {attachBirthdayRewardPreview}=await import('./owner-birthday-reward-preview.mjs?v=20261225-prod-held-0e6624b1a18a');if(birthdayCurrent())await attachBirthdayRewardPreview({root:birthdayRoot,client:supabase,actor,origin,isCurrent:birthdayCurrent});}
  catch{if(birthdayCurrent())birthdayRoot.textContent='Held Birthday Reward preview unavailable. Existing Birthday Banner unchanged.';}
 },
 settings:async(token)=>{let[d,p]=await Promise.all([pageRead('owner_ops_dashboard'),pageRead('owner_load_payment_controls')]);if(!renderPage(token,hero('SYSTEM POLICY','Global operations & configuration','Changes remain permission checked, reasoned and auditable.')+`<div class="module-grid">${module('⚙','Runtime policy','Feature flags and operational switches.','runtime')}${authority.is_founder?module('♛','Grab the Top','Edit the five coin limits and durations.','topGift'):''}${authority.is_founder?module('◉','New ID room suggestion','Show after setup; choose up to three rooms.','signupRoom'):''}${authority.is_founder?module('◈','Signup coin reward','Enable, pause or edit future welcome coins.','signupCoins'):''}${authority.is_founder===true?module('◈','Rewards controls','Existing Campaigns, Tasks, First Recharge and weekly check-in.','ownerRewardsIndex')+module('◇','Official Device Lookup (held)','Linked IDs and Reset remain unavailable until verified enrollment.','ownerDeviceLookup'):''}${authority.is_founder?module('▰','Ordinary gift ribbon','Control public gift ribbon and display duration.','normalRibbon'):''}${authority.is_founder?module('◉','Mic seat design','Upload PNG; restore previous or default chair.','micSeat'):''}${module('📣','Notices & banners','Country/global notices, activity and campaigns.','notice')}${module('🎮','Game policy','Demo, wagering and return policies.','gamePolicy')}${module('💞','Relationship restore','CP restore price and affinity rules.','affinity')}</div>${authority.is_founder?'<div id="room-background-fee"></div><div id="task-reward-wording"></div><div id="baby-room-window-settings"></div><div id="referral-alias-settings"></div><div id="public-site-visibility-settings"></div>':''}`))return;wire();if(panelTarget.stage&&authority.is_founder===true){const sr=$('#content').ownerDocument.createElement('div');sr.id='stage-web-readiness';$('#content').append(sr);const sa=activeSessionUser,sb=bootRevision,so=panelTarget.url,sc=()=>sr.isConnected&&token===navigationRevision&&sb===bootRevision&&sa===activeSessionUser&&authority.is_founder===true&&panelTarget.stage&&panelTarget.url===so;import('./owner-stage-web-readiness.mjs?v=20261225-iphone-stage-held-c3135d7856fe').then(({mountStageWebReadiness,createStageWebStatusReader})=>{if(sc())mountStageWebReadiness(sr,{read:createStageWebStatusReader({client:supabase,origin:so,environment:'staging',actor:sa,isCurrent:sc}),isCurrent:sc});}).catch(()=>{if(sc())sr.textContent='Stage mobile web status unavailable. No admission or release confirmed.';});}const siteRoot=$('#public-site-visibility-settings');if(siteRoot){const sa=activeSessionUser,sb=bootRevision,so=panelTarget.url,sl=()=>siteRoot.isConnected&&token===navigationRevision&&sb===bootRevision&&sa===activeSessionUser&&authority.is_founder===true&&panelTarget.url===so;try{const {attachPublicSiteVisibility}=await import('./owner-public-site-visibility.mjs?v=20261224-country-currency-v1');if(sl())await attachPublicSiteVisibility({root:siteRoot,client:supabase,actor:sa,lane:panelTarget.stage?'staging':'production',isCurrent:sl});}catch{if(sl())siteRoot.textContent='Public Website Visibility unavailable.';}}const taskRoot=$('#task-reward-wording');if(taskRoot){const actor=activeSessionUser,boot=bootRevision,origin=panelTarget.url,live=()=>taskRoot.isConnected&&token===navigationRevision&&boot===bootRevision&&actor===activeSessionUser&&authority.is_founder===true&&panelTarget.url===origin;try{const [{showStageRewardPolicyEditor},{buildTaskPolicyRequest}]=await Promise.all([import('./owner-reward-policy-editor.mjs?v=20261222-selected-task-wording'),import('./reward-policy-parity.mjs?v=20261222-selected-task-wording')]);if(live())await showStageRewardPolicyEditor(taskRoot,{origin,context:()=>live()?{founder:true,actor,session:String(boot),origin}:null,rpc:buildTaskPolicyRequest({client:supabase,origin,actor,isCurrent:live})});}catch{if(live())taskRoot.textContent='Task reward wording not available in this session.';}}const babyRoot=$('#baby-room-window-settings');if(babyRoot){const ba=activeSessionUser,bb=bootRevision,bo=panelTarget.url,bl=()=>babyRoot.isConnected&&token===navigationRevision&&bb===bootRevision&&ba===activeSessionUser&&authority.is_founder===true&&panelTarget.url===bo;try{const {attachBabyRoomWindowPolicy}=await import('./owner-baby-room-duration.mjs?v=c4ca73031e5a');if(bl())await attachBabyRoomWindowPolicy({root:babyRoot,client:supabase,origin:bo,actor:ba,isCurrent:bl});}catch{/* Existing Settings never depends on optional BABY policy availability. */}}const aliasRoot=$('#referral-alias-settings');if(aliasRoot){const aa=activeSessionUser,ab=bootRevision,ao=panelTarget.url,al=()=>aliasRoot.isConnected&&token===navigationRevision&&ab===bootRevision&&aa===activeSessionUser&&authority.is_founder===true&&panelTarget.url===ao;try{const {attachReferralAliasPolicy}=await import('./owner-referral-alias-policy.mjs?v=20261223-referral-alias-disable-v1');if(al())await attachReferralAliasPolicy({root:aliasRoot,client:supabase,origin:ao,actor:aa,isCurrent:al});}catch{/* Other Settings remain independent. */}}const feeRoot=$('#room-background-fee');if(feeRoot){try{const {showRoomBackgroundFee}=await import('./room-background-fee.js?v=20261203');if(token!==navigationRevision)return;await showRoomBackgroundFee({root:feeRoot,rpc,isCurrent:()=>token===navigationRevision,toast});}catch(e){if(token===navigationRevision)feeRoot.textContent='Background fee settings unavailable: '+e.message;}}if(feeRoot&&authority.is_founder===true){const rr=document.createElement('div');rr.id='room-background-review';feeRoot.after(rr);const ra=activeSessionUser,rb=bootRevision,ro=panelTarget.url,rc=()=>rr.isConnected&&token===navigationRevision&&rb===bootRevision&&ra===activeSessionUser&&authority.is_founder===true&&panelTarget.url===ro;try{const {showRoomBackgroundReview}=await import('./room-background-review.mjs?v=20261229-stage-bg-recovery-v1');if(rc())await showRoomBackgroundReview({root:rr,client:supabase,actor:ra,isCurrent:rc,toast});}catch{if(rc())rr.textContent='Background review unavailable. Current fee settings unchanged.';}if(rc()&&ro==='https://supaxsiylqysvzutwjrw.supabase.co'){const sa=document.createElement('div');sa.id='stage-official-room-art';rr.after(sa);try{const {showStageOfficialRoomArt}=await import('./stage-official-room-art.HELD.mjs?v=20261229-stage-bg-recovery-v1');if(rc()&&sa.isConnected)await showStageOfficialRoomArt({root:sa,client:supabase,actor:ra,isCurrent:()=>rc()&&sa.isConnected,toast});}catch{if(rc()&&sa.isConnected)sa.textContent='Official Stage art restoration unavailable. Current room unchanged.';}}}}
};
const module=(i,t,p,a)=>`<div class="card module"><div class="icon">${i}</div><h4>${t}</h4><p>${p}</p><button class="mini" data-action="${a}">Open secure control</button></div>`;
const ACTIONS={
 assignRole:{title:'Assign scoped role',rpc:'owner_assign_multi_role',fields:[['p_user','Target user UUID'],['p_role','Role key'],['p_context_type','Context type','select','country,agency,user,seller,merchant,global'],['p_context_id','Context ID'],['p_reason','Required reason']],defaults:{p_expires_at:null,p_primary:false}},
 ban:{title:'Create account restriction',rpc:'owner_create_access_ban',fields:[['p_target_value','Permanent user ID'],['p_duration_hours','Hours (blank = permanent)','number'],['p_reason','Required reason']],defaults:{p_target_type:'account'}},
 revokeBan:{title:'Restore restricted access',rpc:'owner_revoke_access_ban',fields:[['p_reason','Required restore reason']],idKey:'p_ban'},
 walletAdjust:{title:'Adjust wallet asset',rpc:'owner_adjust_wallet_asset',fields:[['p_public_id','Permanent user ID','number'],['p_asset','Asset','select','coins,diamonds'],['p_amount','Signed whole amount','number'],['p_note','Required audit reason']]},
 sellerAdjust:{title:'Adjust seller balance',rpc:'owner_adjust_seller_balance',fields:[['p_public_id','Seller permanent ID','number'],['p_amount','Signed amount','number'],['p_note','Required audit reason']]},
 rechargeLimits:{title:'Update recharge limits',rpc:'owner_update_recharge_limits',fields:[['p_seller_recharge_max','Seller max','number'],['p_merchant_inventory_max','Merchant max','number']]},
 paymentToggle:{title:'Online coin purchase',rpc:'owner_set_online_coin_purchase',fields:[['p_enabled','Enabled','select','true,false'],['p_reason','Required reason']]},
 vip:{title:'Preview VIP operation',rpc:'owner_mutate_vip',fields:[['p_public_id','Permanent user ID','number'],['p_action','Action','select','set,add,remove,freeze,unfreeze'],['p_value','VIP value 0–100','number'],['p_reason','Required reason']],defaults:{p_request_id:null,p_expected_level:null,p_preview:true}},
 svip:{title:'Preview SVIP operation',rpc:'owner_mutate_svip',fields:[['p_public_id','Permanent user ID','number'],['p_action','Action','select','grant,extend,set_tier,revoke,freeze,unfreeze'],['p_tier','SVIP tier 1–10','number'],['p_days','Days','number'],['p_reason','Required reason']],defaults:{p_exact_expiry:null,p_request_id:null,p_expected_version:null,p_preview:true}},
 freeze:{title:'Wallet freeze / restore',rpc:'owner_set_wallet_freeze',fields:[['p_public_id','Permanent user ID','number'],['p_active','Freeze active','select','true,false'],['p_duration_hours','Hours','number'],['p_reason','Required reason']]},
 roomAction:{title:'Room control',rpc:'owner_room_action',optionLabels:{lock:'Lock room',unlock:'Unlock room',mute:'Mute member',unmute:'Unmute member',drop_seat:'Remove from mic seat',kick:'Block member for 24 hours',clear_chat:'Clear room chat'},fields:[['p_action','Action','select','lock,unlock,mute,unmute,drop_seat,kick,clear_chat'],['p_target_public_id','Target user ID (required for member actions)','number'],['p_reason','Required reason']],idKey:'p_room_public_id'},
 notice:{title:'Publish system notice',rpc:'owner_publish_system_notice',fields:[['p_title','Title'],['p_body','Message'],['p_country_code','Country code (blank = global)'],['p_expires_at','Expiry ISO time']]},
 affinity:{title:'Relationship restore price',rpc:'owner_set_affinity_restore_cost',fields:[['p_coin_cost','Coin cost','number'],['p_reason','Required reason']]}
};

const STAFF_POWERS=["users.view","profiles.manage","roles.assign","events.manage","users.suspend","wallet.adjust","moderation.manage","room_emoji_catalog.manage","reports.view","support.manage","audit.view","finance.view"];
async function openCatalogueControls(mode){
 if(actionInFlight||!authority.is_founder)return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&authority.is_founder===true;
 try{const {showCatalogueControls}=await import('./catalogue-owner-controls.mjs?v=20261219-visibility');if(current())await showCatalogueControls({client:supabase,document,mode,isCurrent:current});}
 catch{if(current())toast('Catalogue controls unavailable.',true);}
}
async function openStaffCreation(){
 if(actionInFlight)return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='hierarchy';
 try{const {showStaffCreation}=await import('./staff-creation-controls.mjs?v=20261219');if(current())await showStaffCreation({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Staff creation unavailable.',true);}
}

function wire(){document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>openAction(b.dataset.action,b.dataset.id))}
function parseDiamondSnapshot(x){
 const b=Number(x?.rate_bps),p=Number(x?.rate_percent),m=Number(x?.minimum_diamonds);
 if(!Number.isSafeInteger(b)||b<1||b>10000||p!==b/100||!Number.isSafeInteger(m)||m<1)return null;
 return {bps:b,minimum:m};
}
function parseDiamondRate(s){
 if(typeof s!=='string'||!/^\d{1,3}(\.\d{1,2})?$/.test(s))return null;
 const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));
 return n>=1&&n<=10000?n:null;
}
function parseDiamondMinimum(s){
 if(typeof s!=='string'||!/^[1-9][0-9]{0,15}$/.test(s))return null;
 const n=Number(s);return Number.isSafeInteger(n)&&n>=1?n:null;
}
async function openDiamondExchange(){
 if(!authority?.is_founder||actionInFlight||page!=='finance')return;
 const view=navigationRevision, token=++dialogRevision;
 const current=()=>token===dialogRevision&&view===navigationRevision&&page==='finance'&&authority.is_founder;
 const auth=await supabase.auth.getUser();
 if(auth.error||!auth.data?.user?.id||!current())return;
 const actor=auth.data.user.id;
 try{
  const prior=parseDiamondSnapshot(await rpc('get_diamond_exchange_policy'));
  if(!current())return;
  if(!prior)return toast('Exchange rate could not be verified.',true);
  $('#dialogTitle').textContent='Diamond → Coin exchange';
  $('#dialogFields').innerHTML=`<label for="diamond-exchange-percent">Exchange percent</label><p>Current: ${prior.bps/100}% • Minimum: ${prior.minimum} diamonds.</p><input id="diamond-exchange-percent" inputmode="decimal" value="${prior.bps/100}"><label for="diamond-exchange-minimum">Minimum diamonds</label><input id="diamond-exchange-minimum" inputmode="numeric" value="${prior.minimum}"><p>Changes only future Diamond → Coin exchanges. It does not change dollar pricing, rewards, gifts or withdrawals.</p>`;
  $('#dialogSubmit').onclick=async()=>{
   if(!current()||actionInFlight)return;
   const n=parseDiamondRate($('#diamond-exchange-percent')?.value),minimum=parseDiamondMinimum($('#diamond-exchange-minimum')?.value);
   if(n===null||minimum===null)return toast('Enter 0.01–100% and a positive whole minimum in the supported safe range.',true);
   if(n===prior.bps&&minimum===prior.minimum)return toast('Change the percentage or the minimum before saving.',true);
   actionInFlight=true;$('#dialogSubmit').disabled=true;
   let submitted=false, conflict=false;
   try{
    const freshAuth=await supabase.auth.getUser();
    if(freshAuth.error||freshAuth.data?.user?.id!==actor||!current())return;
    const latest=parseDiamondSnapshot(await rpc('get_diamond_exchange_policy'));
    const finalAuth=await supabase.auth.getUser();
    if(finalAuth.error||finalAuth.data?.user?.id!==actor||!current())return;
    if(!latest||latest.bps!==prior.bps||latest.minimum!==prior.minimum){conflict=true;toast('Policy changed. Reopen to refresh before saving.',true);return;}
    submitted=true;
    await rpc('owner_update_diamond_exchange_policy',{p_rate_percent:n/100,p_minimum_diamonds:minimum});
    const after=parseDiamondSnapshot(await rpc('get_diamond_exchange_policy'));
    const readbackAuth=await supabase.auth.getUser();
    if(!current()||readbackAuth.error||readbackAuth.data?.user?.id!==actor)return;
    if(!after||after.bps!==n||after.minimum!==minimum)throw new Error('Unverified readback');
    $('#actionDialog').close();toast(`Diamond → Coin exchange saved: ${n/100}% • Minimum ${minimum} diamonds`);
    await go('finance');
   }catch(e){
    if(current())toast(submitted?'Save outcome not confirmed. Reopen and read the current rate and minimum before making another change.':(e?.message||'Exchange policy could not be checked.'),true);
   }finally{actionInFlight=false;if(current()&&!submitted&&!conflict)$('#dialogSubmit').disabled=false;}
  };
  $('#dialogSubmit').disabled=false;$('#actionDialog').showModal();
 }catch(e){if(current())toast(e?.message||'Could not open exchange policy.',true);}
}
async function openMyAgencyHost(){
 if(!authority?.is_founder||actionInFlight||page!=='organizations')return;
 const view=navigationRevision, token=++dialogRevision;
 const current=()=>token===dialogRevision&&view===navigationRevision&&page==='organizations'&&authority.is_founder;
 const auth=await supabase.auth.getUser();
 const actor=auth.data?.user?.id;
 if(auth.error||!actor||!current())return;
 $('#dialogTitle').textContent='Create my Agency + Host';
 $('#dialogFields').innerHTML='<label for="my-agency-id">Your permanent Founder ID</label><input id="my-agency-id" inputmode="numeric"><label for="my-agency-name">New Agency name</label><input id="my-agency-name" maxlength="48"><p>The signed-in Founder becomes owner and Host of this Agency only. The Founder role stays primary. No salary or wallet transaction is created.</p>';
 $('#dialogSubmit').disabled=false;
 $('#dialogSubmit').onclick=async()=>{
  if(!current()||actionInFlight)return;
  const id=Number($('#my-agency-id').value.trim()),name=$('#my-agency-name').value.trim();
  if(!Number.isSafeInteger(id)||id<1||name.length<2||name.length>48||/[\x00-\x1f\x7f]/.test(name))return toast('Enter your permanent ID and a valid Agency name.',true);
  actionInFlight=true;$('#dialogSubmit').disabled=true;
  let sent=false;
  try{
   const fresh=await supabase.auth.getUser();
   if(fresh.error||fresh.data?.user?.id!==actor||!current())return;
   sent=true;
   const receipt=await rpc('owner_create_own_agency_as_host_v1',{p_public_id:id,p_name:name});
   const after=await supabase.auth.getUser();
   if(after.error||after.data?.user?.id!==actor||!current())return;
   if(!receipt||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(receipt.agency_id)||
      Number(receipt.public_id)!==id||receipt.name!==name||receipt.host!==true||typeof receipt.created!=='boolean')throw Error('Could not verify the Agency receipt');
   $('#actionDialog').close();toast(receipt.created?'Agency and Host created. Founder unchanged.':'Agency and Host already verified. No duplicate created.');
   await go('organizations');
  }catch(e){if(current())toast(sent?'Check Agency & family before doing this again. '+(e?.message||'Outcome unconfirmed.'):(e?.message||'Could not confirm account.'),true);}
  finally{actionInFlight=false;if(current()&&!sent)$('#dialogSubmit').disabled=false;}
 };
 $('#actionDialog').showModal();
}
async function openDirectoryInspection(kind,id){
 if(actionInFlight)return toast('Wait for the current action to finish.',true);
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision;
 try{const {showScopedInspection}=await import('./scoped-inspection.js?v=20261205');if(!current())return;
  await showScopedInspection({kind,publicId:id,client:supabase,document,isCurrent:current});
 }catch(error){if(current())toast(error.message,true);}
}
async function openFinanceInspection(){
 if(actionInFlight)return toast('Wait for the current action to finish.',true);
 const navigation=navigationRevision,session=bootRevision,viewer=activeSessionUser;
 const current=()=>navigation===navigationRevision&&session===bootRevision;
 try{const {showFinanceInspection}=await import('./finance-inspection.js?v=20261229-seller-original-review-c804632bbdbe');if(!current())return;
  await showFinanceInspection({client:supabase,document,isCurrent:current,canReadSellerOriginals:()=>current()&&activeSessionUser===viewer&&authority.is_founder===true});
 }catch(_error){if(current())toast('Finance report could not be opened.',true);}
}
async function openProfileEdit(id){
 if(actionInFlight)return toast('Wait for the current action to finish.',true);
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision;
 try{const {showProfileEdit}=await import('./profile-edit.js?v=20261212');if(!current())return;
  await showProfileEdit({client:supabase,document,publicId:id,isCurrent:current});
 }catch(_error){if(current())toast('Profile editor could not be opened.',true);}
}
async function openTopGiftControls(){
 if(actionInFlight||!authority?.is_founder||page!=='settings')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder===true;
 try{const {showTopGiftControls}=await import('./top-gift-controls.mjs?v=20261219');if(current())await showTopGiftControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Grab the Top settings unavailable.',true);}
}
async function openVipOperation(kind){
 if(actionInFlight)return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision;
 try{const {showVipOperation}=await import('./vip-operation-controls.mjs?v=20261219');if(current())await showVipOperation({client:supabase,document,kind,isCurrent:current});}
 catch{if(current())toast('VIP operation unavailable.',true);}
}
async function openRuntimeControls(){
 if(actionInFlight)return toast('Wait for the current action to finish.',true);
 if(!authority?.is_founder||page!=='settings')return toast('Founder access is required for runtime controls.',true);
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder;
 try{const {showRuntimeControls}=await import('./runtime-controls.js?v=20261230-combined-a0b453f302e2');if(!current())return;
  await showRuntimeControls({client:supabase,document,isCurrent:current});
 }catch(_error){if(current())toast('Runtime controls could not be opened.',true);}
}
async function openEntityLifecycle(){
 if(actionInFlight)return toast('Wait for the current action to finish.',true);
 if(!authority?.is_founder||page!=='recovery')return toast('Founder access is required for entity lifecycle.',true);
 const token=++dialogRevision,navigation=navigationRevision,session=bootRevision;
 const current=()=>token===dialogRevision&&navigation===navigationRevision&&session===bootRevision&&page==='recovery'&&authority.is_founder;
 try{const {showEntityLifecycle}=await import('./entity-lifecycle.js?v=20261212');if(!current())return;
  await showEntityLifecycle({client:supabase,document,isCurrent:current});
 }catch(_error){if(current())toast('Entity lifecycle could not be opened.',true);}
}
async function openSignupRoomControls(){
 if(actionInFlight||!authority?.is_founder||page!=='settings')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder;
 try{const {showSignupRoomControls}=await import('./signup-room-controls.js?v=20261213');if(current())await showSignupRoomControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Room suggestion settings unavailable.',true);}
}
async function openMicSeatControls(){
 if(actionInFlight||!authority?.is_founder||page!=='settings')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder;
 try{const {showMicSeatControls}=await import('./mic-seat-controls.js?v=20261213');if(!current())return;
 await showMicSeatControls({client:supabase,document,isCurrent:current,assetUrl:key=>panelTarget.url+'/storage/v1/object/public/room-seat-art/'+encodeURIComponent(key),
 upload:async({key,bytes,token,signal})=>{if(!current()||!/^seat-[0-9a-f-]{36}[.]png$/.test(key))throw Error();const r=await fetch(panelTarget.url+'/storage/v1/object/room-seat-art/'+encodeURIComponent(key),{method:'POST',headers:{apikey:panelTarget.key,Authorization:'Bearer '+token,'Content-Type':'image/png','x-upsert':'false'},body:bytes,signal});if(!r.ok)throw Error('Upload unverified');}});
 }catch{if(current())toast('Mic seat settings unavailable.',true);}
}
async function openSignupCoinControls(){
 if(actionInFlight||!authority?.is_founder||page!=='settings')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder;
 try{const {showSignupCoinControls}=await import('./signup-coin-controls.js?v=20261213');if(current())await showSignupCoinControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Signup reward policy unavailable.',true);}
}
async function openRoomEventControls(id){
 if(actionInFlight||!authority?.is_founder||page!=='rooms')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='rooms'&&authority.is_founder===true;
 try{const {showRoomEventControls}=await import('./room-event-controls.mjs?v=20261223-expiry-presets');if(current())await showRoomEventControls({client:supabase,document,publicId:String(id),isCurrent:current});}
 catch{if(current())toast('Room event controls unavailable.',true);}
}
async function openNormalRibbonControls(){
 if(actionInFlight||!authority?.is_founder||page!=='settings')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='settings'&&authority.is_founder===true;
 try{const {showNormalRibbonControls}=await import('./normal-ribbon-controls.js?v=20261213');if(current())await showNormalRibbonControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Normal gift ribbon policy unavailable.',true);}
}
async function openRoomDiscoveryControls(id){
 if(actionInFlight||!authority?.is_founder||page!=='rooms')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='rooms'&&authority.is_founder===true;
 try{const {showRoomDiscoveryControls}=await import('./room-discovery-controls.js?v=20261213');if(current())await showRoomDiscoveryControls({client:supabase,document,publicId:String(id),isCurrent:current});}
 catch{if(current())toast('Room discovery controls unavailable.',true);}
}
async function openSvipPrivacyControls(){
 if(actionInFlight||!authority?.is_founder||page!=='premium')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='premium'&&authority.is_founder===true;
 try{const {showSvipPrivacyControls}=await import('./svip-privacy-controls.js?v=20261213');if(current())await showSvipPrivacyControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('SVIP privacy policy unavailable.',true);}
}
async function openSvipDailyControls(){
 if(actionInFlight||!authority?.is_founder||page!=='premium')return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='premium'&&authority.is_founder===true;
 try{const {showSvipDailyControls}=await import('./svip-daily-controls.js?v=20261213');if(current())await showSvipDailyControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('SVIP daily bonus policy unavailable.',true);}
}
async function openWeeklyCheckinControls(){
 if(actionInFlight||authority?.is_founder!==true||!['settings','ownerRewardsIndex'].includes(page))return;
 const navigation=navigationRevision,session=bootRevision,route=page,actor=activeSessionUser;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page===route&&actor===activeSessionUser&&authority.is_founder===true;
 try{const {showWeeklyCheckinControls}=await import('./weekly-checkin-controls.js?v=20261230-future-held-4f0f0cd9d519');if(current())await showWeeklyCheckinControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Weekly check-in policy unavailable.',true);}
}
async function openRewardCentreDrafts(){
 if(actionInFlight||authority?.is_founder!==true||page!=='ownerRewardsIndex'||!activeSessionUser)return;
 const navigation=navigationRevision,session=bootRevision,actor=activeSessionUser,origin=panelTarget.url;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page==='ownerRewardsIndex'&&actor===activeSessionUser&&authority.is_founder===true&&origin===panelTarget.url;
 try{const {showRewardCentreDrafts}=await import('./owner-reward-centre-drafts.mjs?v=20261230-draft-9545255d2fd4');if(current())await showRewardCentreDrafts({client:supabase,document,actor,origin,isCurrent:current});}
 catch{if(current())toast('Reward Centre setup unavailable. No reward issued.',true);}
}
async function openFirstRechargeControls(){
 if(actionInFlight||authority?.is_founder!==true||!['settings','ownerRewardsIndex'].includes(page))return;
 const navigation=navigationRevision,session=bootRevision,route=page,actor=activeSessionUser;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page===route&&actor===activeSessionUser&&authority.is_founder===true;
 try{const {showFirstRechargeControls}=await import('./first-recharge-controls.js?v=20261229-production-finance-support-cumulative-1d777aaf1cfc');if(current())await showFirstRechargeControls({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('First Recharge controls unavailable.',true);}
}
async function openAdvancedWorkspace(kind){
 if(actionInFlight||!authority)return;
 if(kind==='batchReset'||kind==='resetPreview')return;
 const expected={settlement:authority.is_founder?'withdrawal':'commerce',gamePolicy:'settings'}[kind];
 if(page!==expected||kind!=='settlement'&&!authority.is_founder)return;
 const navigation=navigationRevision,session=bootRevision;
 const current=()=>navigation===navigationRevision&&session===bootRevision&&page===expected&&(kind==='settlement'||authority.is_founder===true);
 const modules={settlement:['./settlement-review-controls.mjs?v=20261213','showSettlementReviewControls'],gamePolicy:['./game-policy-controls.js?v=20261230-quick-card-display-65d1c09f1222','showGamePolicyControls']};
 try{const [path,name]=modules[kind],loaded=await import(path);if(current())await loaded[name]({client:supabase,document,isCurrent:current});}
 catch{if(current())toast('Protected workspace unavailable.',true);}
}
function openAction(key,id){
 if(key==='countryCurrency'){if(authority?.is_founder===true&&['finance','commerce'].includes(page))return go('countryCurrency');return;}
 if(key==='ownerRewardsIndex'){if(authority?.is_founder===true&&page==='settings')return go('ownerRewardsIndex');return;}
 if(key==='ownerDeviceLookup'){if(authority?.is_founder===true&&page==='settings')return go('ownerRelationships').then(()=>{if(page==='ownerRelationships'&&authority?.is_founder===true)$('#owner-device-lookup')?.scrollIntoView({block:'start'});});return;}
 if(typeof key==='string'&&key.startsWith('rewardIndex:')){if(authority?.is_founder!==true||page!=='ownerRewardsIndex')return;const route=key.slice(12);if(route==='banners'||route==='tasks')return go(route);if(route==='firstRecharge')return openFirstRechargeControls();if(route==='weeklyCheckin')return openWeeklyCheckinControls();if(route==='rewardCentreDrafts')return openRewardCentreDrafts();return;}
 if(['settlement','batchReset','resetPreview','gamePolicy'].includes(key))return openAdvancedWorkspace(key);
 if(key==='firstRecharge')return openFirstRechargeControls();
 if(key==='weeklyCheckin')return openWeeklyCheckinControls();
 if(key==='svipDaily')return openSvipDailyControls();
 if(key==='svipPrivacy')return openSvipPrivacyControls();
 if(key==='roomDiscovery')return openRoomDiscoveryControls(id);
 if(key==='normalRibbon')return openNormalRibbonControls();
 if(key==='roomEvents')return openRoomEventControls(id);
 if(key==='signupCoins')return openSignupCoinControls();
 if(key==='micSeat')return openMicSeatControls();
 if(key==='signupRoom')return openSignupRoomControls();
 if(key==='lifecycle')return openEntityLifecycle();
 if(key==='topGift')return openTopGiftControls();
 if(key==='runtime')return openRuntimeControls();
 if(key==='editProfile')return openProfileEdit(id);
 if(key==='financeReport')return openFinanceInspection();
 if(key==='inspectUser')return openDirectoryInspection('user',id);
 if(key==='inspectRoom')return openDirectoryInspection('room',id);
 if(key==='myAgencyHost')return openMyAgencyHost();
 if(key==='diamondExchange')return openDiamondExchange();
 if(key==='gift')return go('gifts');
 if(key==='cosmetic')return go('props');
 if(key==='createStaff')return openStaffCreation();
 if(key==='manualRewards')return openCatalogueControls('reward');
 if(key==='vanityControls')return openCatalogueControls('vanity');
 if(key==='vip'||key==='svip')return openVipOperation(key);
 const a=ACTIONS[key];
 if(!a)return toast('This advanced control opens after its safe preview contract is selected.',true);
 const token=++dialogRevision,view=navigationRevision,session=bootRevision;
 const current=()=>token===dialogRevision&&view===navigationRevision&&session===bootRevision;
 let submitted=false;
 $('#dialogSubmit').disabled=false;
 $('#dialogTitle').textContent=a.title;
 $('#dialogFields').innerHTML=a.fields.map(([n,l,t='text',opts])=>`<label>${l}</label>${t==='select'?`<select data-field="${n}">${opts.split(',').map(x=>`<option value="${x}">${a.optionLabels?.[x]||x}</option>`).join('')}</select>`:`<input data-field="${n}" type="${t}">`}`).join('');
 $('#dialogSubmit').onclick=async()=>{
  if(actionInFlight||submitted||!current())return;
  try{
   const args={...(a.defaults||{})};
   document.querySelectorAll('[data-field]').forEach(el=>{
    let v=el.value;
    const field=a.fields.find(([name])=>name===el.dataset.field);
    if(!field)throw new Error('Unexpected action field');
    if(field[2]==='select'&&!field[3].split(',').includes(v))throw new Error('Unsupported action selection');
    if(el.type==='number'){
     const optional=['p_duration_hours','p_target_public_id'].includes(el.dataset.field);
     if(v===''&&!optional)throw new Error('Required numeric input missing');
     v=v===''?null:exactInteger(v,el.dataset.field);
    }
    if(v==='true'||v==='false')v=v==='true';
    if(el.dataset.field==='p_categories')v=v.split(',').map(x=>x.trim()).filter(Boolean);
    args[el.dataset.field]=v;
   });
   if(a.idKey)args[a.idKey]=id;
   actionInFlight=true;submitted=true;$('#dialogSubmit').disabled=true;
   await rpc(a.rpc,args);
   if(!current())return;
   $('#actionDialog').close();
   toast(a.defaults?.p_preview?'Preview request completed; no mutation requested':'Request completed. Check audit history for the recorded result.');
   await go(page);
  }catch(e){
   if(current())toast(submitted?'Action outcome not confirmed. Check audit history before submitting again.':e.message,true);
  }finally{
   actionInFlight=false;
   if(current())$('#dialogSubmit').disabled=submitted;
  }
 };
 $('#actionDialog').showModal();
}
if(taskStageEnabled()){document.title='Funny Room • Staging Owner Command';document.querySelectorAll('[data-panel-environment]').forEach(x=>x.textContent='STAGING • SEPARATE TEST DATA');}
$('#loginForm').onsubmit=async e=>{e.preventDefault();let b=$('#loginForm button[type=submit]');if(b.disabled)return;b.disabled=true;b.textContent='Verifying authority…';try{let response=await fetch(panelTarget.url+'/functions/v1/panel-login',{method:'POST',headers:{'Content-Type':'application/json','apikey':panelTarget.key},body:JSON.stringify({login_id:$('#email').value.trim(),password:$('#password').value})});let result=await response.json();if(!response.ok||!result.session)throw new Error(result.message||'Login failed');validateStagePanelSession(result.session);let{error}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});if(error)throw error;$('#password').value='';hideLoginPassword();await boot()}catch(error){toast(error.message,true)}finally{b.disabled=false;b.textContent='Enter command center'}};
// Credentials remain disabled in HTML until the secured submit handler exists; never permit a browser GET fallback.
$('#email').disabled=false;$('#password').disabled=false;const loginSubmit=$('#loginForm button[type=submit]');loginSubmit.disabled=false;loginSubmit.textContent='Enter command center';
$('#resetPassword').onclick=async()=>{let email=$('#email').value.trim();if(!email)return toast('Enter official email first',true);let{error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:taskStageEnabled()?new URL('./staging-recovery.html',location.href).href:location.origin+location.pathname});toast(error?error.message:'Password recovery email sent',!!error)};
$('#logout').onclick=async()=>{await supabase.auth.signOut({scope:'local'});showLogin();toast('Signed out securely')};$('#menu').onclick=()=>$('.sidebar').classList.toggle('open');supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT')return showLogin();const nextUser=session?.user?.id;if(nextUser&&activeSessionUser&&nextUser!==activeSessionUser){showLogin();setTimeout(()=>void boot(),0)}});boot();

