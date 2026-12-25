import {mountWeeklyStarTracking} from './owner-weekly-star-tracking-read.mjs?v=20261225-held-8f506706fd2e';
// Stage-only prospective reserve, never a payout or activation.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co';
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const rev=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
const fields=['schema','actor_id','environment','checked_at','draft_revision','proposal_revision','week_start','starts_at','ends_at','state','period_id','gift_count','rank_count','basis_points','payable','activation_available'];
export function verifyWeeklyStarReservation(v,{actor,now=Date.now()}={}){
 if(!uuid(actor)||!keys(v,fields)||v.schema!=='funnyroom.weekly-star.reservation.held.v1'||v.actor_id!==actor||v.environment!=='staging'||!rev(v.draft_revision)||!rev(v.proposal_revision)||v.payable!==false||v.activation_available!==false||v.rank_count!==10||v.basis_points!==100||!Number.isSafeInteger(v.gift_count)||v.gift_count<0||!['blocked','review_required','ready_to_reserve_held','reserved_held'].includes(v.state)||!Number.isFinite(ts(v.checked_at))||ts(v.checked_at)>now+5000||now-ts(v.checked_at)>60000)return null;
 if(v.week_start===null){if(v.starts_at!==null||v.ends_at!==null||v.state!=='blocked')return null;}
 else{
  const s=ts(v.week_start+'T00:00:00+03:00'),day=ts(v.week_start+'T00:00:00Z');
  if(typeof v.week_start!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.week_start)||!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==v.week_start||ts(v.starts_at)!==s||ts(v.ends_at)!==s+7*86400000)return null;
  if(['ready_to_reserve_held','reserved_held'].includes(v.state)&&(new Date(day).getUTCDay()!==1||v.gift_count!==4))return null;
  if(v.state==='ready_to_reserve_held'&&s<=now)return null;
 }
 if(v.state==='reserved_held'?!uuid(v.period_id):v.period_id!==null)return null;
 return v;
}
const samePlan=(a,b)=>a.actor_id===b.actor_id&&a.environment===b.environment&&a.week_start===b.week_start&&a.starts_at===b.starts_at&&a.ends_at===b.ends_at&&a.draft_revision===b.draft_revision&&a.proposal_revision===b.proposal_revision;
export function reservationArgs(v){if(v?.state!=='ready_to_reserve_held')throw Error('No current future held plan');return {p_week:v.week_start,p_expected_draft_revision:v.draft_revision,p_expected_proposal_revision:v.proposal_revision,p_confirm_held_only:true};}
function sid(s,actor){try{const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&c.sub===actor&&c.iss===STAGE+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>Date.now()?c.session_id:null;}catch{return null;}}
export function createWeeklyStarReservationRpc({client,actor,origin,isCurrent}){
 if(origin!==STAGE||!uuid(actor)||typeof isCurrent!=='function'||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE)throw Error('Exact Stage Founder context required');
 return async(name,args)=>{
  if(!isCurrent()||!(name==='owner_read_weekly_star_future_reservation_v1'&&keys(args,[])||name==='owner_reserve_weekly_star_future_held_v1'&&keys(args,['p_week','p_expected_draft_revision','p_expected_proposal_revision','p_confirm_held_only'])&&args.p_confirm_held_only===true&&rev(args.p_expected_draft_revision)&&rev(args.p_expected_proposal_revision)&&typeof args.p_week==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(args.p_week)))throw Error('Stage held reservation scope only');
  let expired=false,t;const abort=new AbortController();try{return await Promise.race([(async()=>{
   const b=await client.auth.getSession(),s=b.data?.session,k=sid(s,actor);if(b.error||!k||expired||!isCurrent())throw Error('Stage session changed');
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
   const r=await q,a=await client.auth.getSession();if(r.error||a.error||sid(a.data?.session,actor)!==k||expired||!isCurrent())throw Error('Held outcome unverified; reload before retrying');const v=verifyWeeklyStarReservation(r.data,{actor});if(!v)throw Error('Held outcome unverified; reload before retrying');return v;
  })(),new Promise((_,reject)=>{t=setTimeout(()=>{expired=true;abort.abort();reject(Error('Held status timed out; reload before retrying'));},15000);})]);}finally{clearTimeout(t);}
 };
}
export async function reserveVerifiedWeeklyStar({before,call,isCurrent,confirmAction}){
 if(!isCurrent()||before?.state!=='ready_to_reserve_held')throw Error('No current held plan');
 const fresh=await call('owner_read_weekly_star_future_reservation_v1',{});if(!isCurrent()||fresh.state!=='ready_to_reserve_held'||!samePlan(before,fresh))throw Error('Plan changed; reload');
 if(confirmAction('Reserve only the held Weekly Star week '+fresh.week_start+'? No payout or activation.')!==true)return null;
 if(!isCurrent())throw Error('Page changed');const result=await call('owner_reserve_weekly_star_future_held_v1',reservationArgs(fresh));if(!isCurrent()||result.state!=='reserved_held'||!samePlan(fresh,result))throw Error('Held reservation readback unverified; reload');
 const after=await call('owner_read_weekly_star_future_reservation_v1',{});if(!isCurrent()||after.state!=='reserved_held'||!samePlan(result,after)||after.period_id!==result.period_id)throw Error('Held reservation readback unverified; reload');return after;
}
export function mountWeeklyStarReservation({root,client,actor,origin,isCurrent,confirmAction=q=>globalThis.confirm?.(q)===true}){
 if(origin!==STAGE||!root?.isConnected||!isCurrent()||root.querySelector('[data-weekly-star-reservation]'))return false;
 const d=root.ownerDocument,E=(t,s='')=>{const n=d.createElement(t);n.textContent=s;return n;},card=E('section'),status=E('p'),detail=E('p'),reload=E('button','Reload held status'),reserve=E('button','Reserve future week (held only)');
 card.dataset.weeklyStarReservation='';card.className='section card';status.setAttribute('role','status');reload.type=reserve.type='button';reserve.disabled=true;card.append(E('h3','Weekly Star · Stage future reservation'),E('p','Four configured gifts, ten ranks, 1% of each configured rank target. No payment or activation.'),status,detail,reload,reserve);root.append(card);const trackingRoot=E('div');card.append(trackingRoot);
 const live=()=>card.isConnected&&isCurrent(),call=createWeeklyStarReservationRpc({client,actor,origin,isCurrent:live});let current=null,busy=false;const tracking=mountWeeklyStarTracking({root:trackingRoot,client,actor,origin,isCurrent:live,reservation:null});
 const show=v=>{current=v;tracking?.update(v);detail.textContent='Week '+(v.week_start??'not selected')+' · draft '+v.draft_revision+' · prize proposal '+v.proposal_revision+' · verified gifts '+v.gift_count+'/4';status.textContent=v.state==='reserved_held'?'Future period reserved and held; payable and activation unavailable.':v.state==='ready_to_reserve_held'?'Future held reservation available; no payment or activation.':'Held reservation '+v.state.replaceAll('_',' ')+'; no payment or activation.';};
 const lock=v=>{busy=v;reload.disabled=v;reserve.disabled=v||current?.state!=='ready_to_reserve_held';};
 const load=async()=>{if(!live()||busy)return;current=null;tracking?.update(null);lock(true);try{let v=await call('owner_read_weekly_star_future_reservation_v1',{});if(live())show(v);}catch{if(live())status.textContent='Held reservation status unavailable. No change sent.';}finally{if(live())lock(false);}};
 reserve.onclick=async()=>{if(!live()||busy||current?.state!=='ready_to_reserve_held')return;const before=current;lock(true);try{let result=await reserveVerifiedWeeklyStar({before,call,isCurrent:live,confirmAction});if(live()&&result)show(result);}catch{if(live()){current=null;tracking?.update(null);status.textContent='Reservation outcome unverified. Reload before retrying.';}}finally{if(live())lock(false);}};
 reload.onclick=load;void load();return true;
}
