// Stage only; read-only score preview for an actual held reservation, not a reward activation.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',DAY=86400000;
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
 if(!uuid(actor)||!monday(week)||!keys(v,fields)||v.schema!=='stage-weekly-star-nonposting-tracking-v1'||v.environment!=='staging'||v.actor_id!==actor||v.week_start!==week||!rev(v.draft_revision)||(expectedRevision!==null&&v.draft_revision!==expectedRevision)||!decimal(v.lowest_threshold_coins)||BigInt(v.lowest_threshold_coins)<=0n||['qualification_available','activation_available','payable','posted','snapshot_created'].some(k=>v[k]!==false)||typeof v.score_window_open!=='boolean'||typeof v.refund_reconciliation_required!=='boolean')return null;
 const start=when(week+'T00:00:00+03:00'),end=start+7*DAY,at=when(v.observed_at);
 if(when(v.starts_at)!==start||when(v.ends_at)!==end||!Number.isFinite(at)||at>now+5000||now-at>60000||when(v.observed_end)!==Math.max(start,Math.min(at,end)))return null;
 const phase=at<start?'scheduled_held':at<end?'collecting_scores_only':'closed_held_no_snapshot';
 if(v.refund_reconciliation_required)return v.phase==='reconciliation_required'&&v.gifts===null&&v.score_window_open===false?v:null;
 if(v.phase!==phase||v.score_window_open!==(phase==='collecting_scores_only')||!Array.isArray(v.gifts)||v.gifts.length!==4||new Set(v.gifts.map(g=>g?.gift_slug)).size!==4)return null;
 if(!v.gifts.every(g=>keys(g,gf)&&slugs.has(g.gift_slug)&&gf.slice(1).every(k=>decimal(g[k]))&&BigInt(g.active_receiver_count)<=BigInt(g.event_count)&&BigInt(g.receivers_meeting_lowest_threshold)<=BigInt(g.active_receiver_count)&&(BigInt(g.event_count)===0n?gf.slice(1).every(k=>g[k]==='0'):BigInt(g.active_receiver_count)>0n&&BigInt(g.eligible_received_coins)>0n)&&(phase!=='scheduled_held'||gf.slice(1).every(k=>g[k]==='0'))))return null;
 return v;
}
function session(s,actor){try{const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&c.sub===actor&&c.iss===STAGE+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>Date.now()?c.session_id:null;}catch{return null;}}
export function createWeeklyStarTrackingRpc({client,actor,origin,isCurrent}){
 if(origin!==STAGE||!uuid(actor)||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||typeof isCurrent!=='function')throw Error('Stage only');
 return async(week,expectedRevision)=>{
  if(!monday(week)||!isCurrent())throw Error('No selected held week');let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
    const b=await client.auth.getSession(),s=b.data?.session,k=session(s,actor);if(b.error||!k||expired||!isCurrent())throw Error('Stage session changed');
    let q=client.rpc('owner_read_stage_weekly_star_tracking_v1',{p_week:week}).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
    const r=await q,a=await client.auth.getSession();if(r.error||a.error||session(a.data?.session,actor)!==k||expired||!isCurrent())throw Error('Review unavailable');
    const verified=verifyWeeklyStarTracking(r.data,{actor,week,expectedRevision});if(!verified)throw Error('Review unavailable');return verified;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Review unavailable'));},12000);})]);}finally{clearTimeout(timer);}
 };
}
export function mountWeeklyStarTracking({root,client,actor,origin,isCurrent,reservation}){
 if(origin!==STAGE||!root?.isConnected||!isCurrent()||root.querySelector('[data-weekly-star-tracking]'))return null;
 const d=root.ownerDocument,E=(t,s='')=>{const x=d.createElement(t);x.textContent=s;return x;},card=E('section'),status=E('p'),table=E('div'),reload=E('button','Refresh score tracking (read only)');
 card.dataset.weeklyStarTracking='';card.className='card section';status.setAttribute('role','status');reload.type='button';reload.disabled=true;
 card.append(E('h4','Weekly Star · held score tracking (Stage only)'),E('p','Server-time score observation only for the reserved week. No ranking award, qualification, payment or activation.'),status,table,reload);root.append(card);
 const live=()=>card.isConnected&&root.isConnected&&isCurrent();let generation=0,busy=false,context=null;let call;
 try{call=createWeeklyStarTrackingRpc({client,actor,origin,isCurrent:live});}catch{status.textContent='Stage score tracking unavailable.';return null;}
 const clear=()=>{table.replaceChildren();};
 const show=v=>{clear();const label={scheduled_held:'Scheduled held · tracking starts automatically at Saudi Monday 00:00',collecting_scores_only:'Score window open · observation only',closed_held_no_snapshot:'Score window closed · held; no snapshot',reconciliation_required:'Refund reconciliation required · scores withheld'}[v.phase];
 status.textContent='Week '+v.week_start+' · '+label+' · no payout or activation.';
 if(!v.gifts)return;
 const t=E('table'),cap=E('caption','Eligible gift scores through verified server observation · lowest target '+BigInt(v.lowest_threshold_coins).toLocaleString('en-US')+' Coins'),head=E('thead'),tr=E('tr');
 for(const s of ['Gift','Eligible events','Active receivers','Eligible received Coins','Receivers meeting lowest target'])tr.append(E('th',s));head.append(tr);t.append(cap,head);
 const body=E('tbody');for(const g of v.gifts){const row=E('tr');for(const key of gf){const value=key==='gift_slug'?g[key].replaceAll('-',' '):BigInt(g[key]).toLocaleString('en-US');row.append(E('td',value));}body.append(row);}t.append(body);table.append(t);
 };
 const load=async()=>{if(!live()||busy||!context)return;const v=context,token=++generation;busy=true;reload.disabled=true;clear();status.textContent='Reading verified held score window…';
 try{const r=await call(v.week_start,v.draft_revision);if(live()&&token===generation&&context===v)show(r);}
 catch{if(live()&&token===generation){clear();status.textContent='Score tracking unavailable. No score or payout is asserted.';}}
 finally{if(live()&&token===generation){busy=false;reload.disabled=!context;}}
 };
 const update=v=>{if(!live())return;generation++;busy=false;clear();context=v?.state==='reserved_held'&&monday(v.week_start)&&rev(v.draft_revision)?v:null;reload.disabled=!context;if(!context){status.textContent='No currently verified held reservation. Score tracking unavailable.';return;}void load();};
 reload.onclick=()=>void load();update(reservation);return {update};
}
