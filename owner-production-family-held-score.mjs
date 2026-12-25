// Production Founder-only held Family score view; no mutation or financial eligibility claim.
import {verifyFamilyChain} from './family-joint-chain-controls.mjs?v=20261224-family-held-reserve-7fd858dd392d';
const PROD='https://zspcgyhchaqpiyujyxqp.supabase.co',DAY=86400000;
const fields=['schema','environment','requested_start','starts_at','ends_at','observed_at','observed_end','phase','held_reservation','schedule_stub_revision','schedule_weekly_revision','minimum_score_coins','winner_limit','scores','total_ranked_score_coins','legacy_monthly_unchanged','score_basis','qualification_available','activation_available','payable','posted','actor_id'];
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const dec=x=>typeof x==='string'&&/^(0|[1-9]\d{0,29})$/.test(x);
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(ts(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
export function validHeldFamilyStart(x){return date(x)&&(x==='2027-01-01'||x>='2027-01-04'&&new Date(x+'T00:00:00Z').getUTCDay()===1);}
const chainReady=r=>r?.environment==='production'&&r.state==='held_reserved_chain'&&r.reserved===true&&r.qualified===false&&r.admitted===false&&r.posted===false&&r.latest_revision==='2'&&r.stub_revision==='1'&&r.weekly_revision==='2';
export function verifyFamilyHeldScore(v,{actor,start,chain,now=Date.now()}={}){
 if(!uuid(actor)||!validHeldFamilyStart(start)||!chainReady(chain)||!exact(v,fields)||v.schema!=='production-family-held-score-observation-v1'||v.environment!=='production'||v.actor_id!==actor||v.requested_start!==start||v.held_reservation!==true||v.schedule_stub_revision!==chain.stub_revision||v.schedule_weekly_revision!==chain.weekly_revision||v.minimum_score_coins!=='100000000'||v.winner_limit!==10||v.legacy_monthly_unchanged!==true||v.score_basis!=='canonical_captured_family_contributions_only'||['qualification_available','activation_available','payable','posted'].some(k=>v[k]!==false))return null;
 const from=ts(start+'T00:00:00+03:00'),end=from+(start==='2027-01-01'?3:7)*DAY,at=ts(v.observed_at);
 if(ts(v.starts_at)!==from||ts(v.ends_at)!==end||!Number.isFinite(at)||at>now+5000||now-at>60000||ts(v.observed_end)!==Math.max(from,Math.min(at,end)))return null;
 const phase=at<from?'scheduled_held':at<end?'observing_held_scores':'closed_held_scores';
 if(v.phase!==phase||!Array.isArray(v.scores)||v.scores.length>10||!dec(v.total_ranked_score_coins)||phase==='scheduled_held'&&v.scores.length)return null;
 let total=0n,prev=null;for(const [i,x] of v.scores.entries()){if(!exact(x,['rank','score_coins'])||x.rank!==i+1||!dec(x.score_coins))return null;const n=BigInt(x.score_coins);if(n<100000000n||prev!==null&&n>prev)return null;total+=n;prev=n;}
 if(total!==BigInt(v.total_ranked_score_coins))return null;return v;
}
function sid(s,actor){try{const c=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&c.sub===actor&&c.iss===PROD+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>Date.now()?c.session_id:null;}catch{return null;}}
export function createFamilyHeldScoreRpc({client,actor,origin,isCurrent}){
 if(origin!==PROD||!uuid(actor)||client?.supabaseUrl?.replace(/\/$/,'')!==PROD||typeof isCurrent!=='function')throw Error('Production Founder context required');
 return async(start)=>{
  if(!isCurrent()||!validHeldFamilyStart(start))throw Error('Select recognized held period');let expired=false,t;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const b=await client.auth.getSession(),s=b.data?.session,k=sid(s,actor);if(b.error||!k||expired||!isCurrent())throw Error('Founder session changed');
   const call=async(name,args)=>{if(expired||!isCurrent())throw Error('Page changed');let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);const r=await q;if(r.error)throw Error('Read unavailable');return r.data;};
   const chain=verifyFamilyChain(await call('owner_load_family_weekly_chain_held_v1',{}),'production');if(!chainReady(chain))return null;
   const raw=await call('owner_read_production_family_held_tracking_v1',{p_start:start});
   const after=verifyFamilyChain(await call('owner_load_family_weekly_chain_held_v1',{}),'production'),a=await client.auth.getSession();
   if(a.error||sid(a.data?.session,actor)!==k||expired||!isCurrent()||!chainReady(after)||after.stub_revision!==chain.stub_revision||after.weekly_revision!==chain.weekly_revision)throw Error('Held reservation changed');
   const v=verifyFamilyHeldScore(raw,{actor,start,chain});if(!v)throw Error('Score unavailable');return v;
  })(),new Promise((_,reject)=>{t=setTimeout(()=>{expired=true;abort.abort();reject(Error('Read timed out'));},12000);})]);}finally{clearTimeout(t);}
 };
}
export async function mountProductionFamilyHeldScore({root,client,actor,origin,isCurrent,canAct=()=>true}){
 if(origin!==PROD||!root?.isConnected||!isCurrent()||root.querySelector('[data-family-held-score]'))return false;
 const d=root.ownerDocument,E=(t,s='')=>{const x=d.createElement(t);x.textContent=s;return x;},card=E('section'),status=E('p'),details=E('div'),input=E('input'),reload=E('button','Refresh held Family scores (read only)');
 card.dataset.familyHeldScore='';card.className='card section';card.hidden=true;input.type='date';input.setAttribute('aria-label','Held Family score period (Saudi)');reload.type='button';status.setAttribute('role','status');
 const n=new Date(Date.now()+10800000);n.setUTCHours(0,0,0,0);n.setUTCDate(n.getUTCDate()-((n.getUTCDay()+6)%7));input.value=n.toISOString().slice(0,10)<'2027-01-04'?'2027-01-04':n.toISOString().slice(0,10);
 card.append(E('h4','Family · held score observation (Production)'),E('p','January 1–4 transition or weekly Monday from January 4. December monthly remains unchanged. Scores only; no qualification, payout or activation.'),input,reload,status,details);root.append(card);
 const live=()=>root.isConnected&&card.isConnected&&isCurrent();let busy=false,seq=0;let call;try{call=createFamilyHeldScoreRpc({client,actor,origin,isCurrent:live});}catch{return false;}
 function show(v){card.hidden=false;status.textContent=({scheduled_held:'Scheduled held · scores begin at the server-time boundary',observing_held_scores:'Observing held scores only',closed_held_scores:'Held score window closed · no payout'})[v.phase]+' · no qualification, activation or payment.';
 details.replaceChildren(E('p','Minimum per Family '+BigInt(v.minimum_score_coins).toLocaleString('en-IN')+' Coins · verified ranked score total '+BigInt(v.total_ranked_score_coins).toLocaleString('en-IN')+' Coins.'));
 if(v.scores.length){const table=E('table'),head=E('tr');head.append(E('th','Rank'),E('th','Captured eligible score (Coins)'));table.append(head);for(const row of v.scores){const r=E('tr');r.append(E('td',String(row.rank)),E('td',BigInt(row.score_coins).toLocaleString('en-IN')));table.append(r);}details.append(table);}
 else details.append(E('p',v.phase==='scheduled_held'?'No scores yet; period has not opened.':'No qualifying Family scores in this observed window.'));
 }
 async function load(initial=false){if(!live()||busy||!initial&&!canAct())return;const start=input.value;if(!validHeldFamilyStart(start)){details.replaceChildren();status.textContent='Choose January 1 or a Monday from January 4.';return;}
 const id=++seq;busy=true;reload.disabled=input.disabled=true;details.replaceChildren();status.textContent='Checking current held reservation…';
 try{const v=await call(start);if(!live()||id!==seq)return;if(v)show(v);else{card.hidden=true;details.replaceChildren();}}
 catch{if(live()&&id===seq){card.hidden=true;details.replaceChildren();status.textContent='Score observation unavailable; no score asserted.';}}
 finally{if(live()&&id===seq){busy=false;reload.disabled=input.disabled=false;}}
 }
 reload.onclick=()=>void load();await load(true);return live()&&!card.hidden;
}
