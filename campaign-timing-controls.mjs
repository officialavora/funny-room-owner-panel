import {TIMING_CHOICES,laneForOrigin,campaignTimingContext,prepareCampaignTiming,presetEnd,verifyCampaignTimingSave} from './campaign-timing-contract.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export async function showCampaignTimingControls({root,client,actor,origin,isCurrent,focusProgram=null,confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>globalThis.crypto.randomUUID()}){
 const lane=laneForOrigin(origin),live=()=>root?.isConnected&&isCurrent();
 if(!lane||laneForOrigin(client?.supabaseUrl)!==lane||!uuid(actor)||!live()||root.querySelector('[data-campaign-timing]'))return false;
 const d=root.ownerDocument,E=(t,text)=>{const x=d.createElement(t);if(text!==undefined)x.textContent=text;return x;};
 const card=E('section');card.className='card section';card.dataset.campaignTiming='';
 const status=E('p');status.setAttribute('role','status');const list=E('div'),editor=E('div'),programs=E('div'),festival=E('div');
 const search=E('input');search.placeholder='Search saved campaign drafts';search.setAttribute('aria-label','Search campaign drafts');
 let ctx=null,busy=false,blocked=false,offset=0,total=0,epoch=0,pendingFocus=focusProgram==='agency_weekly';
 const button=(text,fn)=>{const b=E('button',text);b.type='button';b.onclick=fn;return b;};
 const reload=button('Load saved drafts',()=>void load(0)),prev=button('Previous',()=>void load(Math.max(0,offset-20))),next=button('Next',()=>void load(offset+20));
 card.append(E('h3','Reward & event timing'),E('p','Set one-off Saudi duration or explicit dates on saved, never-published campaign drafts. Existing amounts, eligibility, claim flags and assets stay unchanged. Timing does not activate or repeat an event.'),search,reload,prev,next,status,list,editor,programs,festival);root.append(card);
 function lock(on){busy=on;for(const x of card.querySelectorAll('button,input,select'))x.disabled=on||blocked&&x!==reload;prev.disabled=on||blocked||offset<=0;next.disabled=on||blocked||offset+20>=total;}
 function bounded(p){let timer;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Request timed out. Reload before another action.')),12000);})]).finally(()=>clearTimeout(timer));}
 async function session(){
  if(!live())throw Error('Page changed');const r=await bounded(client.auth.getSession()),s=r.data?.session,k=s?.access_token;
  if(r.error||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3||!live())throw Error('Founder session changed');
  const j=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(j.iss!==origin+'/auth/v1'||j.sub!==actor||j.role!=='authenticated'||[true,'true'].includes(j.is_anonymous))throw Error('Wrong Founder session');return k;
 }
 async function call(name,args={}){
  const token=await session();const r=await bounded(client.rpc(name,args).setHeader('Authorization','Bearer '+token));if(r.error||await session()!==token)throw Error('Exact result unavailable. Reload before editing.');return r.data;
 }
 async function showRecurring(){
  programs.replaceChildren(E('h4','Recurring ranking schedules (current backend)'),E('p','These existing settlement schedules are separate from one-off drafts. Changing a live/previously settled cadence uses a protected next-period plan. Saved plans stay held until qualified; this editor never activates rewards.'));
  try{const r=await call('load_ranking_reward_config_v1');if(!live())return;if(!Array.isArray(r?.programs))throw Error('Current programs unavailable');const known=new Set(['room_weekly','cp_weekly','family_monthly']);for(const p of r.programs)if(known.has(p?.program)&&['daily','weekly','monthly'].includes(p.period_kind)&&typeof p.active==='boolean')programs.append(E('p',String(p.label||p.program)+' · '+p.period_kind+' · '+(p.active?'On':'Off')));}catch{if(live())programs.append(E('p','Current recurring programs could not be verified.'));}
  try{const {renderRecurringRewardControls}=await import('./recurring-reward-controls.mjs?v=20261224-family-chain-scope-30f6a9db60f6');if(live())await renderRecurringRewardControls({root:programs,call,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId,excludePrograms:['family_monthly']});}catch{if(live())programs.append(E('p','Protected prospective schedule editor unavailable. Existing cadence unchanged.'));}
  let familyScoreRoot=null;
  const familyCall=async(name,args={})=>{if(familyScoreRoot&&['owner_load_family_weekly_chain_held_v1','owner_reserve_family_weekly_chain_v1','owner_cancel_family_weekly_chain_held_v1'].includes(name)){familyScoreRoot.remove();familyScoreRoot=null;}return call(name,args);};
  try{const {renderFamilyChainReserve}=await import('./family-joint-chain-controls.mjs?v=20261224-family-held-reserve-7fd858dd392d');if(live())await renderFamilyChainReserve({root:programs,call:familyCall,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','Joint Family January schedule unavailable. Existing monthly cadence unchanged.'));}
  if(lane==='staging'&&origin==='https://supaxsiylqysvzutwjrw.supabase.co'&&live())try{const {mountStageFamilyCurrent}=await import('./owner-stage-family-current-score.mjs?v=20261225-held-e5facb0c82f3');if(live()){familyScoreRoot=E('div');programs.append(familyScoreRoot);const scoreRoot=familyScoreRoot;await mountStageFamilyCurrent({root:scoreRoot,client,actor,origin,isCurrent:()=>scoreRoot.isConnected&&live()&&familyScoreRoot===scoreRoot,canAct:()=>!busy&&!blocked});}}catch{if(familyScoreRoot){familyScoreRoot.remove();familyScoreRoot=null;}}
  try{const {renderCPThresholdDraftControls}=await import('./cp-threshold-draft-controls.mjs?v=20261223-cp-threshold-only');if(live())await renderCPThresholdDraftControls({root:programs,call,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','CP threshold-only editor unavailable. Current CP policy untouched.'));}
 try{const {renderCPCurrentRewardControls}=await import('./cp-current-reward-controls.mjs?v=20261223-cp-effective-method');if(live())await renderCPCurrentRewardControls({root:programs,call,isCurrent:live,canAct:()=>!busy&&!blocked,lock});}catch{if(live())programs.append(E('p','Current CP Coin Reward unavailable.'));}
 try{const {renderCPSplitOwnerProgress}=await import('./cp-split-owner-progress.mjs?v=20261223-current-split-progress');if(live())await renderCPSplitOwnerProgress({root:programs,call,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock});}catch{if(live())programs.append(E('p','CP transition progress unavailable.'));}
 try{const {renderRankRewardAssets}=await import('./rank-reward-assets.mjs?v=20261223-ranked-assets-held');if(live())await renderRankRewardAssets({root:programs,client,call,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','Future rank assets unavailable. Current rewards unchanged.'));}
 try{const {renderCPFixedPlan}=await import('./cp-fixed-plan-controls.mjs?v=20261223-cp-fixed-pair-held');if(live())await renderCPFixedPlan({root:programs,call,actor,lane,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','CP fixed pair plan unavailable. Current CP reward unchanged.'));}
 try{const {renderRankThresholdDraftControls}=await import('./rank-threshold-draft-controls.mjs?v=20261225-agency-flat-held-d0ac573d4de1');for(const program of ['room_weekly','family_monthly','agency_weekly','wealth_weekly','charm_weekly','lucky_weekly','recharge_weekly','games_weekly','bd_weekly'])if(live())await renderRankThresholdDraftControls({root:programs,call,actor,lane,program,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','Rank threshold-only editors unavailable. Existing live rules unchanged.'));}
 if(lane==='staging'&&origin==='https://supaxsiylqysvzutwjrw.supabase.co')try{const {renderAgencyStageTracking}=await import('./agency-stage-tracking.mjs?v=20261225-held-cfb1b759c836');if(live())await renderAgencyStageTracking({root:programs,call,actor,lane,origin,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction});}catch{if(live())programs.append(E('p','Stage Agency future tracking unavailable. Current reward unchanged.'));}
 try{const {mountBdPkHeldPlanControls}=await import('./owner-bd-pk-held-plan.mjs?v=20261225-bd-pk-flat-held-5edfcf733c77');if(live())await mountBdPkHeldPlanControls({root:programs,client,actor,origin,isCurrent:live,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}catch{if(live())programs.append(E('p','BD/PK held proposed rewards unavailable. No current reward changed.'));}
 }
 async function showFestival(){
  festival.replaceChildren(E('h4','Submitted user Festival timing'),E('p','Correct future dates on an existing, unpublished user submission. Original request, creator, gifts and review status stay unchanged. This does not publish, activate or grant rewards.'));
  const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10),day=86400000;
  const t=v=>Date.parse(v+'T00:00:00Z'),fmt=v=>new Date(v).toISOString().slice(0,10);
  const rev=v=>typeof v==='string'&&/^(0|[1-9]\d{0,18})$/.test(v)&&BigInt(v)<9223372036854775807n;
  const read=async()=>{const r=await call('owner_load_user_event_review_v1');if(r?.actor_id!==actor||r.environment!==lane||!Array.isArray(r.events)||r.events.length>100||!r.events.every(x=>uuid(x.id)&&uuid(x.creator_id)&&(x.room_id===null||uuid(x.room_id))&&typeof x.title==='string'&&Array.isArray(x.gift_ids)&&x.gift_ids.every(uuid)&&date(x.starts_on)&&date(x.ends_on)&&date(x.original_starts_on)&&date(x.original_ends_on)&&rev(x.timing_revision)&&typeof x.timing_editable==='boolean'&&['submitted','published','cancelled','rejected'].includes(x.status)))throw Error('Festival timing data unavailable.');return r.events;};
  const signature=e=>JSON.stringify([e.id,e.creator_id,e.room_id,e.title,e.gift_ids,e.status,e.starts_on,e.ends_on,e.original_starts_on,e.original_ends_on,e.timing_revision,e.timing_editable]);
  const immutable=e=>JSON.stringify([e.id,e.creator_id,e.room_id,e.title,e.gift_ids,e.status,e.original_starts_on,e.original_ends_on,e.timing_editable]);
  const detail=E('div'),list=E('div');festival.append(list,detail);
  const show=e=>{
   if(!live()||busy||blocked)return;
   detail.replaceChildren(E('h5',e.title),E('p','Original request: '+e.original_starts_on+' – '+e.original_ends_on+' · Current: '+e.starts_on+' – '+e.ends_on));
   if(lane==='staging'&&origin==='https://supaxsiylqysvzutwjrw.supabase.co'&&e.status==='submitted'){const rr=E('div');detail.append(rr);const rc=()=>rr.isConnected&&live()&&detail.contains(rr);import('./owner-user-event-reward-draft.mjs?v=20261225-stage-held-015ceb2cc472').then(({mountSubmittedEventRewardDraft})=>{if(rc())mountSubmittedEventRewardDraft({root:rr,client,actor,origin,event:e.id,isCurrent:rc,canAct:()=>!busy&&!blocked,lock,confirmAction,requestId});}).catch(()=>{if(rc())rr.textContent='Submitted Event reward draft unavailable. No review or payout changed.';});}
   if(e.status!=='submitted'||!e.timing_editable){detail.append(E('p','Previously reviewed dates are protected.'));return;}
   const start=E('input'),end=E('input'),reason=E('input');start.type=end.type='date';start.value=e.starts_on;end.value=e.ends_on;start.setAttribute('aria-label','Festival start date (Saudi)');end.setAttribute('aria-label','Festival end date (Saudi, inclusive)');reason.placeholder='Festival date correction reason (4–300 characters)';reason.maxLength=300;
   const preset=(mode)=>{if(busy||blocked||!date(start.value))return;const n=t(start.value);if(mode==='month'){const d=new Date(n),year=d.getUTCFullYear(),month=d.getUTCMonth(),dayNo=d.getUTCDate(),nextLast=new Date(Date.UTC(year,month+2,0)).getUTCDate();end.value=fmt(Date.UTC(year,month+1,Math.min(dayNo,nextLast))-day);}else end.value=fmt(n+(mode-1)*day);};
   detail.append(E('p','Dates include the final Saudi day. Select a future start; the end can be edited.'),start,end,button('7 days',()=>preset(7)),button('15 days',()=>preset(15)),button('1 calendar month',()=>preset('month')),reason,button('Save Festival dates only',()=>void save()));
   const save=async()=>{
    if(!live()||busy||blocked)return;
    const r=reason.value.trim(),id=requestId();if(!date(start.value)||!date(end.value)||start.value<=today()||t(end.value)<t(start.value)||t(end.value)-t(start.value)>92*day||t(start.value)-t(today())>366*day||(start.value===e.starts_on&&end.value===e.ends_on)||r.length<4||r.length>300||!uuid(id)){status.textContent='Enter different future Saudi dates and an audit reason.';return;}
    if(!confirmAction('Correct only the dates of this submitted user Festival? No publication or reward change.'))return;
    const args={p_event:e.id,p_expected_revision:e.timing_revision,p_expected_starts_on:e.starts_on,p_expected_ends_on:e.ends_on,p_new_starts_on:start.value,p_new_ends_on:end.value,p_reason:r,p_request_id:id},expected=(BigInt(e.timing_revision)+1n).toString();
    lock(true);
    try{
     const fresh=(await read()).find(v=>v.id===e.id);if(!fresh||signature(fresh)!==signature(e))throw Error('Festival changed. Reload before editing.');
     const receipt=await call('owner_save_user_festival_timing_v1',args);
     if(receipt?.actor_id!==actor||receipt.environment!==lane||receipt.event_id!==e.id||receipt.request_id!==id||receipt.revision!==expected||receipt.status!=='submitted'||receipt.starts_on!==args.p_new_starts_on||receipt.ends_on!==args.p_new_ends_on)throw Error('Festival receipt unverified.');
     const after=(await read()).find(v=>v.id===e.id);if(!after||immutable(after)!==immutable(e)||after.timing_revision!==expected||after.starts_on!==args.p_new_starts_on||after.ends_on!==args.p_new_ends_on)throw Error('Festival readback unverified.');
     if(live()){status.textContent='Festival dates saved and verified. Submission remains unpublished.';await showFestival();}
    }catch{if(live()){blocked=true;detail.replaceChildren(E('p','Festival timing outcome unavailable. Reload before retrying.'));status.textContent='Festival date change could not be verified.';}}
    finally{if(live())lock(false);}
   };
  };
  try{const rows=await read();if(!live())return;const submitted=rows.filter(e=>e.status==='submitted'&&e.timing_editable);if(!submitted.length)list.append(E('p','No editable submitted Festival in the latest review list.'));for(const e of submitted)list.append(button(e.title+' · '+e.starts_on+' – '+e.ends_on,()=>show(e)));}
  catch{if(live())list.append(E('p','Submitted Festival timing could not be verified. No dates changed.'));}
 }
 async function load(page){
  if(busy||!live())return;const token=++epoch;ctx=null;editor.replaceChildren();list.replaceChildren();blocked=false;lock(true);status.textContent='Loading saved campaign drafts…';
  try{const r=await call('owner_load_reward_campaigns',{p_states:['draft','scheduled'],p_search:search.value.trim()||null,p_limit:20,p_offset:page});if(!live()||token!==epoch)return;
   if(r?.actor!==actor||!Array.isArray(r.rows)||r.rows.length>20||!Number.isSafeInteger(r.total)||r.total<0||!r.rows.every(c=>uuid(c.id)&&c.stored_status==='draft'&&['draft','scheduled'].includes(c.status)&&typeof c.title==='string'))throw Error('Draft list unverified.');
   offset=page;total=r.total;if(!r.rows.length)list.append(E('p','No saved unpublished campaign drafts in this view.'));
   for(const c of r.rows)list.append(button(c.title+' · '+c.status,()=>void select(c.id)));
   status.textContent='Saved draft list verified. No event settings changed.';
   await showRecurring();
   if(pendingFocus&&live()&&token===epoch){pendingFocus=false;programs.querySelector('[data-rank-threshold-draft="agency_weekly"]')?.scrollIntoView?.({block:'start',behavior:'instant'});}
   await showFestival();
  }catch(e){if(live()){blocked=true;status.textContent=e.message;}}
  finally{if(live()&&token===epoch)lock(false);}
 }
 async function select(id){
  if(busy||blocked||!live())return;const token=++epoch;ctx=null;editor.replaceChildren();lock(true);
  try{const detail=await call('owner_load_campaign_detail',{p_campaign:id});if(!live()||token!==epoch)return;ctx=campaignTimingContext(detail,id,actor);render(ctx);}
  catch(e){if(live()){blocked=true;status.textContent=e.message;}}finally{if(live()&&token===epoch)lock(false);}
 }
 function render(current){
  const c=current.campaign,form=E('div'),inputs={};
  editor.replaceChildren(E('h4',c.title),E('p','Stored timezone: '+String(c.timezone||'')+' · '+c.kind+' · '+c.status+' · version '+current.version),form);
  if(!current.editable){form.append(E('p',current.fixed?'Use the separate fixed Monthly Recharge control.':'Timing of previously published or claimed campaigns is protected. Use a new approved draft.'));return;}
  const field=(key,label)=>{const l=E('label',label),i=E('input');i.value=c[key]??'';i.setAttribute('aria-label',label);l.append(i);form.append(l);inputs[key]=i;};
  field('starts_at','Event starts (ISO with timezone)');field('ends_at','Event ends (ISO with timezone)');
  for(const [mode,label] of TIMING_CHOICES)if(mode!=='custom')form.append(button(label+' from chosen start',()=>{if(busy||blocked||ctx!==current)return;try{inputs.ends_at.value=presetEnd(inputs.starts_at.value,mode);status.textContent='Duration preview only. Check claim dates before saving.';}catch(e){status.textContent=e.message;}}));
  field('claim_starts_at','Claim starts (blank keeps no explicit start)');field('claim_ends_at','Claim ends (blank keeps no explicit end)');
  form.append(E('p','Claim policy flags are retained. Review these separate dates; duration presets do not change them.'),button('Match claim dates to event dates',()=>{if(busy||blocked)return;inputs.claim_starts_at.value=inputs.starts_at.value;inputs.claim_ends_at.value=inputs.ends_at.value;}));
  const reason=E('input');reason.placeholder='Audit reason (5–250 characters)';reason.maxLength=250;form.append(reason,button('Save draft timing only',()=>void save(current,inputs,reason.value)));
 }
 async function save(prior,inputs,reason){
  if(!live()||busy||blocked||ctx!==prior)return;let args;try{args=prepareCampaignTiming(prior,Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])),reason,requestId());}
  catch(e){status.textContent=e.message;return;}
  if(!confirmAction('Save only these dates on this unpublished campaign? No activation, reward or eligibility change.'))return;
  const token=++epoch;lock(true);
  try{
   const before=campaignTimingContext(await call('owner_load_campaign_detail',{p_campaign:prior.campaign.id}),prior.campaign.id,actor);
   if(!before.editable||before.version!==prior.version||before.campaign.updated_at!==prior.campaign.updated_at)throw Error('Campaign changed. Reload before editing.');
   const receipt=await call('owner_save_reward_campaign_timing_v1',args);
   const after=await call('owner_load_campaign_detail',{p_campaign:prior.campaign.id});
   const verified=verifyCampaignTimingSave(prior,args,receipt,after,lane);
   if(live()&&token===epoch){ctx=verified;render(verified);status.textContent='Draft timing saved and verified. No reward or activation changed.';}
  }catch(e){if(live()){blocked=true;ctx=null;editor.replaceChildren();status.textContent='Timing outcome unavailable. Reload the saved draft before retrying.';}}
  finally{if(live()&&token===epoch)lock(false);}
 }
 await load(0);return true;
}

