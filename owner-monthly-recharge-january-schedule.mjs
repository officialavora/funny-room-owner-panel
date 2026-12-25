const LANES=Object.freeze({'https://supaxsiylqysvzutwjrw.supabase.co':'staging','https://zspcgyhchaqpiyujyxqp.supabase.co':'production'});
const DEC='2026-11-30T21:00:00Z',JAN='2026-12-31T21:00:00Z',FEB='2027-01-31T21:00:00Z';
const REASON='Approved automatic monthly rollover; pin unchanged revision 1 ahead of Riyadh January boundary';
const USD=[100,200,300,500,1000,2000,3000,5000,7000,10000];
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const sameTime=(v,t)=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&Date.parse(v)===Date.parse(t);
const samePlan=r=>Array.isArray(r)&&r.length===USD.length&&r.every((x,i)=>exact(x,['threshold_usd_cents','target_coins'])&&x.threshold_usd_cents===String(USD[i]*100)&&x.target_coins===String(USD[i]*10000));
function scoped(x,actor,origin){return uuid(actor)&&Object.hasOwn(LANES,origin)&&x?.actor_id===actor&&x?.environment===LANES[origin]}
export function verifyJanuaryPreview(state,draft,actor,origin){
 if(!scoped(state,actor,origin)||!scoped(draft,actor,origin)||state.enabled!==true||state.control_revision!=='1'||!sameTime(state.effective_from,DEC)||state.legacy_resumes_on_pause!==false||draft.revision!=='1'||draft.state!=='unpublished_draft'||draft.activate_available!==false||draft.effective_from!==null||!samePlan(draft.tiers))throw Error('Exact existing monthly policy no longer matches; no scheduling.');
 return Object.freeze({actor,origin,revision:'1',periodStart:JAN,periodEnd:FEB,tiers:USD.map(usd=>Object.freeze({usd,coins:usd*10000}))});
}
export function verifyJanuaryReceipt(x,actor,origin){
 if(!scoped(x,actor,origin)||!['scheduled','already_scheduled'].includes(x.state)||x.policy_revision!=='1'||!sameTime(x.period_start,JAN)||!sameTime(x.period_end,FEB))throw Error('Exact January admission receipt unavailable.');
 return Object.freeze({state:x.state,periodStart:JAN,periodEnd:FEB,revision:'1'});
}
export function createJanuaryScheduleController({client,actor,origin,isCurrent,now=()=>Date.now()}){
 if(!Object.hasOwn(LANES,origin)||!uuid(actor)||client?.supabaseUrl?.replace(/\/$/,'')!==origin||typeof isCurrent!=='function')throw Error('Exact Founder scope required.');
 let pending=false,uncertain=false,last=null;
 function beforeBoundary(){const t=now();if(!Number.isFinite(t)||t<Date.parse(DEC)||t>=Date.parse(JAN))throw Error('This one-time January preview is no longer available.');}
 async function token(){
  if(!isCurrent())throw Error('Session changed; reopen.');
  const r=await client.auth.getSession(),s=r.data?.session,k=s?.access_token;
  if(r.error||!isCurrent()||s?.user?.id!==actor||typeof k!=='string'||k.split('.').length!==3)throw Error('Current Founder session required.');
  let p;try{p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw Error('Invalid local session.')}
  if(p.iss!==origin+'/auth/v1'||p.sub!==actor||p.role!=='authenticated'||(p.is_anonymous!==undefined&&p.is_anonymous!==false&&p.is_anonymous!=='false')||!uuid(p.session_id))throw Error('Current Founder session required.');
  return k;
 }
 async function rpc(name,args,k){
  if(!isCurrent()||await token()!==k)throw Error('Local session changed; reopen.');
  const q=client.rpc(name,args);if(typeof q?.setHeader!=='function')throw Error('Verified transport required.');
  const r=await q.setHeader('Authorization','Bearer '+k);
  if(r.error||!isCurrent()||await token()!==k)throw Error('Exact server result unavailable.');
  return r.data;
 }
 async function preview(k){
  beforeBoundary();if(!k)k=await token();
  const state=await rpc('owner_monthly_recharge_fixed_state_v1',{p_enabled:null,p_expected_control_revision:null,p_reason:null},k);
  const draft=await rpc('owner_monthly_recharge_fixed_draft_v1',{},k);
  beforeBoundary();
  return verifyJanuaryPreview(state,draft,actor,origin);
 }
 async function read(){if(pending||uncertain||last)throw Error('Scheduling is locked in this view.');return preview();}
 async function schedule(p,confirmed){
  if(pending||uncertain||last||confirmed!==true||p?.actor!==actor||p?.origin!==origin||p?.revision!=='1'||p?.periodStart!==JAN||p?.periodEnd!==FEB)throw Error('Explicit current Founder confirmation required.');
  pending=true;let sent=false;
  try{
   const k=await token();await preview(k);beforeBoundary();
   if(!isCurrent())throw Error('Session changed; reopen.');
   sent=true;
   const raw=await rpc('owner_schedule_monthly_recharge_fixed_v1',{p_expected_revision:1,p_period_start:JAN,p_reason:REASON},k);
   const receipt=verifyJanuaryReceipt(raw,actor,origin);
   // The schedule RPC itself provides the authoritative pinned-month receipt. Neither extra call schedules again.
   await preview(k);
   last=receipt;return receipt;
  }catch(e){if(sent)uncertain=true;throw e;}finally{pending=false}
 }
 return {read,schedule,isLocked:()=>pending||uncertain||!!last};
}
export async function attachJanuarySchedule({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 const live=()=>root?.isConnected&&isCurrent();if(!live()||root.querySelector('[data-january-recharge-schedule]'))return false;
 const d=root.ownerDocument,el=(tag,title)=>{const e=d.createElement(tag);if(title!==undefined)e.textContent=title;return e};
 const controller=createJanuaryScheduleController({client,actor,origin,isCurrent:live});
 const card=el('section');card.className='card section';card.dataset.januaryRechargeSchedule='';
 const status=el('p'),summary=el('p'),table=el('table'),button=el('button','Confirm January unchanged policy');
 button.type='button';button.disabled=true;status.setAttribute('role','status');
 card.append(el('h4','Monthly Recharge · January 2027'),el('p','One-time future calendar admission for the existing revision 1. Current December policy, active switch, rates, existing purchases, claims, wallets and payments are not changed.'),summary,table,button,status);root.append(card);
 let plan=null;status.textContent='Checking Founder policy…';
 try{plan=await controller.read();if(!live())return false;
  summary.textContent=LANES[origin]+' · 1 January–1 February 2027, midnight Riyadh · revision 1 · USD/Coin thresholds unchanged. Preview does not assert January is already admitted.';
  const head=el('thead'),row=el('tr');row.append(el('th','Monthly recharge (USD)'),el('th','Reward Coins'));head.append(row);table.append(head);
  const body=el('tbody');for(const x of plan.tiers){const r=el('tr');r.append(el('td','$'+x.usd.toLocaleString('en-US')),el('td',x.coins.toLocaleString('en-US')));body.append(r)}table.append(body);
  button.disabled=false;status.textContent='Ready for explicit Founder confirmation.';
 }catch{if(live())status.textContent='Exact unchanged revision 1 unavailable. No schedule submitted.';return false;}
 button.onclick=async()=>{
  if(!live()||button.disabled||controller.isLocked()||!confirmAction('Pin January 2027 to the unchanged existing monthly recharge revision 1 in '+LANES[origin]+'? No payment or wallet change.'))return;
  button.disabled=true;status.textContent='Checking and submitting one future admission…';
  try{const r=await controller.schedule(plan,true);if(live())status.textContent='Server receipt: January revision '+r.revision+' '+(r.state==='already_scheduled'?'was already scheduled.':'scheduled.')+' Existing rates and switch verified unchanged.';}
  catch{if(live())status.textContent='Outcome not verified. Do not retry automatically; check the authoritative month admission before any further action.';}
 };
 return true;
}
