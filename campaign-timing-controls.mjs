import {TIMING_CHOICES,laneForOrigin,campaignTimingContext,prepareCampaignTiming,presetEnd,verifyCampaignTimingSave} from './campaign-timing-contract.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export async function showCampaignTimingControls({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true,requestId=()=>globalThis.crypto.randomUUID()}){
 const lane=laneForOrigin(origin),live=()=>root?.isConnected&&isCurrent();
 if(!lane||laneForOrigin(client?.supabaseUrl)!==lane||!uuid(actor)||!live()||root.querySelector('[data-campaign-timing]'))return false;
 const d=root.ownerDocument,E=(t,text)=>{const x=d.createElement(t);if(text!==undefined)x.textContent=text;return x;};
 const card=E('section');card.className='card section';card.dataset.campaignTiming='';
 const status=E('p');status.setAttribute('role','status');const list=E('div'),editor=E('div'),programs=E('div');
 const search=E('input');search.placeholder='Search saved campaign drafts';search.setAttribute('aria-label','Search campaign drafts');
 let ctx=null,busy=false,blocked=false,offset=0,total=0,epoch=0;
 const button=(text,fn)=>{const b=E('button',text);b.type='button';b.onclick=fn;return b;};
 const reload=button('Load saved drafts',()=>void load(0)),prev=button('Previous',()=>void load(Math.max(0,offset-20))),next=button('Next',()=>void load(offset+20));
 card.append(E('h3','Reward & event timing'),E('p','Set one-off Saudi duration or explicit dates on saved, never-published campaign drafts. Existing amounts, eligibility, claim flags and assets stay unchanged. Timing does not activate or repeat an event.'),search,reload,prev,next,status,list,editor,programs);root.append(card);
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
  programs.replaceChildren(E('h4','Recurring ranking schedules (current backend)'),E('p','These existing settlement schedules are separate from one-off drafts. Changing a live/previously settled cadence requires a protected prospective cutover; no switch is made here.'));
  try{const r=await call('load_ranking_reward_config_v1');if(!live()||!Array.isArray(r?.programs))return;const known=new Set(['room_weekly','cp_weekly','family_monthly']);for(const p of r.programs)if(known.has(p?.program)&&['daily','weekly','monthly'].includes(p.period_kind)&&typeof p.active==='boolean')programs.append(E('p',String(p.label||p.program)+' · '+p.period_kind+' · '+(p.active?'On':'Off')));}catch{if(live())programs.append(E('p','Current recurring programs could not be verified.'));}
 }
 async function load(page){
  if(busy||!live())return;const token=++epoch;ctx=null;editor.replaceChildren();list.replaceChildren();blocked=false;lock(true);status.textContent='Loading saved campaign drafts…';
  try{const r=await call('owner_load_reward_campaigns',{p_states:['draft','scheduled'],p_search:search.value.trim()||null,p_limit:20,p_offset:page});if(!live()||token!==epoch)return;
   if(r?.actor!==actor||!Array.isArray(r.rows)||r.rows.length>20||!Number.isSafeInteger(r.total)||r.total<0||!r.rows.every(c=>uuid(c.id)&&c.stored_status==='draft'&&['draft','scheduled'].includes(c.status)&&typeof c.title==='string'))throw Error('Draft list unverified.');
   offset=page;total=r.total;if(!r.rows.length)list.append(E('p','No saved unpublished campaign drafts in this view.'));
   for(const c of r.rows)list.append(button(c.title+' · '+c.status,()=>void select(c.id)));
   status.textContent='Saved draft list verified. No event settings changed.';
   await showRecurring();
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
