// HELD Stage-only read-only recovery card; the server owns Founder checks.
// No mutation method, confirmation, account/financial reset or role operation.
export const STAGE_ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
export const PREVIEW_RPC='owner_preview_trial_reset_options_v1';
export const MODES=Object.freeze([
 ['financial_only','Financial balances only'],
 ['progress_only','Progress and activity only'],
 ['financial_and_progress','Financial + progress'],
 ['public_id_review','Public ID review only']
].map(Object.freeze));
const modeSet=new Set(MODES.map(x=>x[0]));
const preserved=Object.freeze(['auth_accounts','profile_identity','owner_ids','baby_ai_rooms','rooms_and_media','families_and_memberships','moment_posts','social_connections','inbox','role_assignments','role_permissions','banners','catalogs_gift_vip_svip_entry_frame_emoji','store','work_center','financial_audit','payment_history','all_rules_and_feature_switches']);
const blockers=Object.freeze(['preview_only','exact_final_scope_not_selected','financial_provenance_and_mirror_reconciliation','restoration_and_fresh_admission_required','no_legacy_reset_execution']);
const preservedLabels=Object.freeze(['Login accounts','Profile identity','Owner IDs','BABY AI rooms','Rooms and media','Families and memberships','Moment posts','Social connections','Inbox','Role assignments','Role permissions','Banners','Gift / VIP / SVIP / Entry / Frame / Emoji catalogues','Store','Work Center','Financial audit','Payment history','All rules and feature switches']);
const blockerLabels=Object.freeze(['This is a read-only preview','The final scope has not been selected','Financial provenance and wallet mirror reconciliation still required','Restoration proof and fresh approval required','Legacy reset execution remains blocked']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(o,keys)=>record(o)&&Object.keys(o).sort().join('|')===[...keys].sort().join('|');
const count=x=>Number.isSafeInteger(x)&&x>=0;
const amount=x=>typeof x==='string'&&/^-?(0|[1-9]\d{0,79})$/.test(x);
const ordered=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const countObject=(o,keys)=>exact(o,keys)&&keys.every(k=>count(o[k]));
const proofFields=['payment_orders','paid_coin_lots','purchase_intents_open','pending_or_inflight_settlements','salary_records','reward_grants','reward_payout_records','cross_cutoff_cashback_periods'];
const payloadKeys=['mode','environment','preview_only','execution_allowed','target_scope','cutoff_review','checked_at','wallets','coin_mirrors','usd','progress','protected_profiles','all_profiles','null_public_ids','financial_evidence','content_preserved','blockers'];
export function validatePreview(value,mode){
 if(!modeSet.has(mode)||!exact(value,payloadKeys)||value.mode!==mode||value.environment!=='staging'||value.preview_only!==true||value.execution_allowed!==false||value.target_scope!=='all_nonprotected_existing_accounts'||value.cutoff_review!=='2027-01-01T00:00:00+03:00'||typeof value.checked_at!=='string'||!Number.isFinite(Date.parse(value.checked_at))||!ordered(value.content_preserved,preserved)||!ordered(value.blockers,blockers))return null;
 const w=value.wallets,m=value.coin_mirrors,u=value.usd,p=value.progress;
 if(!exact(w,['targets','wallets','coin_nonzero','diamond_nonzero','coin_total','diamond_total'])||!['targets','wallets','coin_nonzero','diamond_nonzero'].every(k=>count(w[k]))||!amount(w.coin_total)||!amount(w.diamond_total)||w.wallets>w.targets||w.coin_nonzero>w.wallets||w.diamond_nonzero>w.wallets)return null;
 if(!countObject(m,['missing','differing'])||m.missing>w.wallets||m.differing>w.wallets)return null;
 if(!exact(u,['nonzero','total_minor'])||!count(u.nonzero)||!amount(u.total_minor)||u.nonzero>w.targets)return null;
 if(!countObject(p,['profile_count','nonzero_level_or_points'])||p.profile_count!==w.targets||p.nonzero_level_or_points>w.targets)return null;
 if(!['protected_profiles','all_profiles','null_public_ids'].every(k=>count(value[k]))||w.targets+value.protected_profiles>value.all_profiles||value.null_public_ids>value.all_profiles||!countObject(value.financial_evidence,proofFields))return null;
 return value;
}
const stageSession=(session,actor,origin)=>{
 if(!session||!UUID.test(actor)||session.user?.id!==actor||typeof session.access_token!=='string'||origin!==STAGE_ORIGIN)return null;
 try{const parts=session.access_token.split('.');if(parts.length!==3||!/^[A-Za-z0-9_-]+$/.test(parts[1]))return null;
  const claims=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
  return claims.iss===origin+'/auth/v1'&&claims.sub===actor&&claims.role==='authenticated'&&claims.is_anonymous!==true&&typeof claims.session_id==='string'&&UUID.test(claims.session_id)?{sid:claims.session_id,token:session.access_token}:null;
 }catch{return null;}
};
export function createStagePreviewReader({client,actor,origin,isCurrent,timeoutMs=15000}={}){
 const context=()=>origin===STAGE_ORIGIN&&client?.supabaseUrl===STAGE_ORIGIN&&UUID.test(actor)&&typeof isCurrent==='function'&&isCurrent()===true;
 return async(mode)=>{
  if(!context()||!modeSet.has(mode)||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>15000)throw Error('Preview unavailable');
  const abort=new AbortController();let timer,expired=false;
  try{return await Promise.race([(async()=>{
   const first=await client.auth.getSession(),before=stageSession(first.data?.session,actor,origin);
   if(first.error||!before||!context()||expired)throw Error('Preview unavailable');
   let query=client.rpc(PREVIEW_RPC,{p_mode:mode});
   if(typeof query?.setHeader!=='function')throw Error('Preview unavailable');
   query=query.setHeader('Authorization','Bearer '+before.token);
   if(typeof query?.abortSignal!=='function')throw Error('Preview unavailable');
   const reply=await query.abortSignal(abort.signal);
   if(!context()||expired)throw Error('Preview unavailable');
   const last=await client.auth.getSession(),after=stageSession(last.data?.session,actor,origin);
   if(last.error||!after||after.sid!==before.sid||after.token!==before.token||!context()||expired||reply?.error)throw Error('Preview unavailable');
   const verified=validatePreview(reply?.data,mode);if(!verified)throw Error('Preview response unverified');return verified;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Preview unavailable'));},timeoutMs)})]);}
  finally{clearTimeout(timer);}
 };
}
export function mountStageTrialResetPreview({root,client,actor,origin,isCurrent}={}){
 const current=()=>origin===STAGE_ORIGIN&&client?.supabaseUrl===STAGE_ORIGIN&&UUID.test(actor)&&root?.isConnected===true&&typeof isCurrent==='function'&&isCurrent()===true;
 if(!current())return;
 const doc=root.ownerDocument,read=createStagePreviewReader({client,actor,origin,isCurrent:current});
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const desc=make('p','Choose a Staging preview. These options do not reset balances, levels, accounts or content, and do not select a final reset scope.');
 const title=make('h3','Trial reset options — Staging read-only preview');
 const label=make('label','Preview option');label.htmlFor='stage-trial-reset-mode';
 const select=make('select');select.id='stage-trial-reset-mode';
 const initial=make('option','Choose an option');initial.value='';select.append(initial);
 for(const [val,caption] of MODES){const opt=make('option',caption);opt.value=val;select.append(opt);}
 const button=make('button','Read preview');button.type='button';button.className='mini';button.disabled=true;
 const status=make('p','No preview requested.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const results=make('div');results.setAttribute('aria-label','Verified preview results');
 root.replaceChildren(title,desc,label,select,button,status,results);
 let revision=0,busy=false;
 const render=(data)=>{
  const mode=MODES.find(x=>x[0]===data.mode)[1],list=make('dl');
  function item(k,v){list.append(make('dt',k),make('dd',String(v)));}
  item('Mode',mode);item('Server checked',data.checked_at);item('Review boundary (Saudi)',data.cutoff_review);
  item('Existing profiles',data.all_profiles);item('Protected profiles',data.protected_profiles);item('Target profiles',data.wallets.targets);item('Profiles without public IDs',data.null_public_ids);
  if(data.mode!=='progress_only'&&data.mode!=='public_id_review'){
   for(const [k,v] of [['Wallet rows',data.wallets.wallets],['Nonzero coin wallets',data.wallets.coin_nonzero],['Nonzero diamond wallets',data.wallets.diamond_nonzero],['Coin total (units)',data.wallets.coin_total],['Diamond total (units)',data.wallets.diamond_total],['Missing coin mirrors',data.coin_mirrors.missing],['Differing coin mirrors',data.coin_mirrors.differing],['Nonzero USD wallets',data.usd.nonzero],['USD total (minor units)',data.usd.total_minor]])item(k,v);
  }
  if(data.mode!=='financial_only'&&data.mode!=='public_id_review')item('Profiles with nonzero level or points',data.progress.nonzero_level_or_points);
  if(data.mode!=='public_id_review')for(const [key,value] of Object.entries(data.financial_evidence))item(key.replaceAll('_',' '),value);
  const p=make('ul'),b=make('ul');for(const text of preservedLabels)p.append(make('li',text));for(const text of blockerLabels)b.append(make('li',text));
  results.replaceChildren(list,make('h4','Protected content'),p,make('h4','Execution remains blocked'),b);
  if(data.mode==='public_id_review')results.append(make('p','No ID mapping, renumbering or sequence reservation has been prepared. Public ID changes require separate review.'));
 };
 const refresh=()=>{button.disabled=busy||!current()||!modeSet.has(select.value);select.disabled=busy;};
 select.onchange=()=>{if(!current()||busy)return;revision++;results.replaceChildren();status.textContent='Option changed. Read a fresh preview.';refresh();};
 button.onclick=async()=>{
  if(!current()||busy||!modeSet.has(select.value))return;
  const mode=select.value,token=++revision;busy=true;refresh();results.replaceChildren();status.textContent='Reading Stage preview…';
  try{const data=await read(mode);if(!current()||token!==revision||select.value!==mode)return;render(data);status.textContent='Verified read-only preview. No reset requested or executed.';}
  catch{if(current()&&token===revision){results.replaceChildren();status.textContent='Preview unavailable or unverified. No reset was requested. Choose Read preview to retry.';}}
  finally{busy=false;if(current()&&token===revision)refresh();}
 };
 refresh();
}
