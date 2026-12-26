// Production-only, exact Dec28 score observation. No settlement or payout.
const WEEK='2026-12-28',START=Date.parse(WEEK+'T00:00:00+03:00');
const PROD='https://zspcgyhchaqpiyujyxqp.supabase.co',DAY=86400000;
const fields=['schema','environment','week_start','starts_at','ends_at','observed_at','observed_end','draft_revision','phase','lowest_threshold_coins','gifts','score_window_open','refund_reconciliation_required','qualification_available','activation_available','payable','posted','snapshot_created','actor_id'];
const gf=['gift_slug','event_count','active_receiver_count','eligible_received_coins','receivers_meeting_lowest_threshold'];
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const decimal=x=>typeof x==='string'&&/^(0|[1-9]\d{0,29})$/.test(x);
const rev=x=>decimal(x)&&BigInt(x)>0n&&BigInt(x)<=9223372036854775807n;
const when=x=>typeof x==='string'?Date.parse(x):NaN;
const monday=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(when(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x&&new Date(x+'T00:00:00Z').getUTCDay()===1;
const slugs=new Set(['funny-donkey','thunder-hammer','laugh-bomb','ghost-boo']);
export function verifyWeeklyStarTracking(v,{actor,week,expectedRevision=null,now=Date.now()}={}){
 if(!uuid(actor)||week!==WEEK||!keys(v,fields)||v.schema!=='production-weekly-star-nonposting-tracking-v1'||v.environment!=='production'||v.actor_id!==actor||v.week_start!==week||!rev(v.draft_revision)||v.draft_revision!=='1'||(expectedRevision!==null&&v.draft_revision!==expectedRevision)||v.lowest_threshold_coins!=='100000000'||['qualification_available','activation_available','payable','posted','snapshot_created'].some(k=>v[k]!==false)||typeof v.score_window_open!=='boolean'||typeof v.refund_reconciliation_required!=='boolean')return null;
 const start=when(week+'T00:00:00+03:00'),end=start+7*DAY,at=when(v.observed_at);
 if(when(v.starts_at)!==start||when(v.ends_at)!==end||!Number.isFinite(at)||at>now+5000||now-at>60000||when(v.observed_end)!==Math.max(start,Math.min(at,end)))return null;
 const phase=at<start?'scheduled_held':at<end?'collecting_scores_only':'closed_held_no_snapshot';
 if(v.refund_reconciliation_required)return v.phase==='reconciliation_required'&&v.gifts===null&&v.score_window_open===false?v:null;
 if(v.phase!==phase||v.score_window_open!==(phase==='collecting_scores_only')||!Array.isArray(v.gifts)||v.gifts.length!==4||new Set(v.gifts.map(g=>g?.gift_slug)).size!==4)return null;
 if(!v.gifts.every(g=>keys(g,gf)&&slugs.has(g.gift_slug)&&gf.slice(1).every(k=>decimal(g[k]))&&BigInt(g.active_receiver_count)<=BigInt(g.event_count)&&BigInt(g.receivers_meeting_lowest_threshold)<=BigInt(g.active_receiver_count)&&(BigInt(g.event_count)===0n?gf.slice(1).every(k=>g[k]==='0'):BigInt(g.active_receiver_count)>0n&&BigInt(g.eligible_received_coins)>0n)&&(phase!=='scheduled_held'||gf.slice(1).every(k=>g[k]==='0'))))return null;
 return v;
}
function session(s,actor){try{const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&c.sub===actor&&c.iss===PROD+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>Date.now()?c.session_id:null;}catch{return null;}}


const base=['schema','environment','week_start','phase','score_window_open','payable','qualification_available','activation_available','posted','snapshot_created','actor_id'];
export function verifyProductionWeeklyStar(v,{actor,now=Date.now()}={}){
 if(keys(v,base)&&v.schema==='production-weekly-star-nonposting-tracking-v1'&&v.environment==='production'&&v.actor_id===actor&&uuid(actor)&&v.week_start===WEEK&&v.phase==='reservation_required'&&base.slice(4,-1).every(k=>v[k]===false))return v;
 return verifyWeeklyStarTracking(v,{actor,week:WEEK,expectedRevision:'1',now});
}
const READ='owner_read_production_weekly_star_tracking_v1',RESERVE='owner_reserve_production_weekly_star_tracking_held_v1';
export function createProductionWeeklyStarRpc({client,actor,origin,isCurrent,now=Date.now}){
 if(origin!==PROD||client?.supabaseUrl?.replace(/\/$/,'')!==PROD||!uuid(actor)||typeof isCurrent!=='function')throw Error('Production Founder context required');
 return async(reserve=false)=>{
  if(!isCurrent()||reserve!==true&&reserve!==false||reserve&&now()>=START)throw Error('Exact future held reservation required');
  const name=reserve?RESERVE:READ,args=reserve?{p_week:WEEK,p_expected_draft_revision:'1',p_expected_proposal_revision:'1',p_confirm_held_only:true}:{p_week:WEEK};
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
    const b=await client.auth.getSession(),s=b.data?.session,k=session(s,actor);if(b.error||!k||expired||!isCurrent()||reserve&&now()>=START)throw Error('Production session changed or week closed');
    let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
    const r=await q,a=await client.auth.getSession();if(r.error||a.error||session(a.data?.session,actor)!==k||expired||!isCurrent())throw Error('Held outcome unverified; reload before retrying');
    const v=verifyProductionWeeklyStar(r.data,{actor,now:now()});if(!v||reserve&&v.phase==='reservation_required')throw Error('Held outcome unverified; reload before retrying');return v;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Held outcome unverified; reload before retrying'));},15000);})]);}finally{clearTimeout(timer);}
 };
}
export async function reserveProductionWeeklyStar({before,call,isCurrent,confirmAction,now=Date.now}){
 if(before?.phase!=='reservation_required'||!isCurrent()||now()>=START)throw Error('No exact future held plan');
 const fresh=await call(false);if(!isCurrent()||fresh.phase!=='reservation_required'||now()>=START)throw Error('Plan changed; reload');
 if(confirmAction('Reserve 28 December–4 January Saudi time for score tracking only, including Self Gift? No payout, activation or award.')!==true)return null;
 if(!isCurrent()||now()>=START)throw Error('Page or week changed');
 const result=await call(true);if(!isCurrent()||result.phase==='reservation_required')throw Error('Held outcome unverified; reload');
 const after=await call(false);if(!isCurrent()||after.phase==='reservation_required'||after.draft_revision!==result.draft_revision)throw Error('Held outcome unverified; reload');return after;
}
export function mountProductionWeeklyStar({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 if(origin!==PROD||!root?.isConnected||!isCurrent()||root.querySelector('[data-production-weekly-star]'))return false;
 const d=root.ownerDocument,E=(t,s='')=>{const n=d.createElement(t);n.textContent=s;return n;};
 const card=E('section'),status=E('p'),table=E('div'),reload=E('button','Refresh score tracking'),reserve=E('button','Reserve score-only week');
 card.dataset.productionWeeklyStar='';card.className='section card';status.setAttribute('role','status');reload.type=reserve.type='button';reserve.disabled=true;
 card.append(E('h3','Weekly Star · Production score tracking'),E('p','28 December–4 January · Saudi Monday 00:00 · four configured gifts including Self Gift. Existing rewards and payments unchanged.'),status,table,reload,reserve);root.append(card);
 const live=()=>card.isConnected&&root.isConnected&&isCurrent();let call,current=null,busy=false;
 try{call=createProductionWeeklyStarRpc({client,actor,origin,isCurrent:live});}catch{status.textContent='Verified Production Founder session required.';reload.disabled=true;return false;}
 const paint=v=>{current=v;table.replaceChildren();const label={reservation_required:'Founder reservation required',scheduled_held:'Scheduled held · Saudi Monday 00:00',collecting_scores_only:'Collecting scores only',closed_held_no_snapshot:'Closed; no snapshot',reconciliation_required:'Refund reconciliation required; scores withheld'}[v.phase];status.textContent=label+' · no payout or activation.';
 if(!v.gifts)return;
 const t=E('table'),h=E('thead'),hr=E('tr');for(const s of ['Gift','Eligible events','Active receivers','Eligible received Coins','Receivers meeting 100M'])hr.append(E('th',s));h.append(hr);t.append(h);const b=E('tbody');for(const g of v.gifts){const r=E('tr');for(const k of gf)r.append(E('td',k==='gift_slug'?g[k].replaceAll('-',' '):BigInt(g[k]).toLocaleString('en-US')));b.append(r);}t.append(b);table.append(t);};
 const lock=v=>{busy=v;reload.disabled=v;reserve.disabled=v||current?.phase!=='reservation_required'||Date.now()>=START;};
 const load=async()=>{if(!live()||busy)return;current=null;table.replaceChildren();lock(true);try{const v=await call(false);if(live())paint(v);}catch{if(live())status.textContent='Score status unavailable. No change sent.';}finally{if(live())lock(false);}};
 reserve.onclick=async()=>{if(!live()||busy||current?.phase!=='reservation_required'||Date.now()>=START)return;const before=current;lock(true);try{const v=await reserveProductionWeeklyStar({before,call,isCurrent:live,confirmAction});if(live()&&v)paint(v);}catch{if(live()){current=null;table.replaceChildren();status.textContent='Reservation outcome unverified. Reload before retrying.';}}finally{if(live())lock(false);}};
 reload.onclick=load;void load();return true;
}
