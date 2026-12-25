// Stage Founder held Family score observer. No editing or financial admission.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',DAY=86400000,START=Date.parse('2027-01-01T00:00:00+03:00'),WEEK=START+3*DAY;
const base=['contract','environment','state','observed_at','scope_revision','minimum_score','include_self','exclude_refunds','exclude_reversals','metrics','payable','qualification_granted'];
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
const dec=x=>typeof x==='string'&&/^(0|[1-9]\d{0,29})$/.test(x);
const ts=x=>typeof x==='string'?Date.parse(x):NaN;
export function verifyStageFamilyCurrent(v,now=Date.now()){
 const waiting=v?.state==='awaiting_window',preview=v?.state==='preview_only';
 if(!waiting&&!preview||!exact(v,[...base,...(waiting?['next_start']:['period_kind','period_start','period_end','observed_until_exclusive'])])||v.contract!=='family-weekly-score-current-preview-v1'||v.environment!=='staging'||v.scope_revision!==1||v.minimum_score!=='100000000'||v.include_self!==true||v.exclude_refunds!==true||v.exclude_reversals!==true||v.payable!==false||v.qualification_granted!==false)return null;
 const at=ts(v.observed_at);if(!Number.isFinite(at)||at>now+5000||now-at>60000)return null;
 if(waiting)return at<START&&ts(v.next_start)===START&&v.metrics===null?v:null;
 if(at<START)return null;
 const bridge=at<WEEK,from=bridge?START:WEEK+Math.floor((at-WEEK)/(7*DAY))*7*DAY,end=bridge?WEEK:from+7*DAY;
 if(v.period_kind!==(bridge?'bridge':'weekly')||ts(v.period_start)!==from||ts(v.period_end)!==end||ts(v.observed_until_exclusive)!==Math.min(at,end))return null;
 const m=v.metrics,counts=['contribution_rows','distinct_gifts','self_rows','other_rows','top10_preview_count'],coins=['self_coins','other_coins','total_coins','top10_preview_coins'];
 if(!exact(m,[...counts,...coins])||!counts.every(k=>count(m[k]))||!coins.every(k=>dec(m[k]))||m.self_rows+m.other_rows!==m.contribution_rows||m.distinct_gifts>m.contribution_rows||m.top10_preview_count>10||BigInt(m.self_coins)+BigInt(m.other_coins)!==BigInt(m.total_coins)||BigInt(m.top10_preview_coins)>BigInt(m.total_coins)||BigInt(m.top10_preview_coins)<100000000n*BigInt(m.top10_preview_count)||m.top10_preview_count===0&&m.top10_preview_coins!=='0')return null;
 return v;
}
function sid(s,actor){try{const j=JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return s.user?.id===actor&&j.sub===actor&&j.iss===STAGE+'/auth/v1'&&j.role==='authenticated'&&j.is_anonymous===false&&uuid(j.session_id)&&Number.isSafeInteger(j.exp)&&j.exp*1000>Date.now()?j.session_id:null;}catch{return null;}}
export function createStageFamilyCurrentRpc({client,actor,origin,isCurrent}){
 if(origin!==STAGE||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||!uuid(actor)||typeof isCurrent!=='function')throw Error('Stage Founder context required');
 return async()=>{let closed=false,timer;const abort=new AbortController();const check=()=>{if(closed||!isCurrent())throw Error('Stage view changed');};
 try{return await Promise.race([(async()=>{check();const before=await client.auth.getSession(),s=before.data?.session,k=sid(s,actor);if(before.error||!k)throw Error('Stage Founder session unavailable');check();let q=client.rpc('owner_preview_family_weekly_score_current_v1',{}).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);const result=await q;check();const after=await client.auth.getSession();check();if(after.error||sid(after.data?.session,actor)!==k||result.error)throw Error('Stage score unavailable');const v=verifyStageFamilyCurrent(result.data);if(!v)throw Error('Stage score receipt invalid');return v;})(),new Promise((_,reject)=>{timer=setTimeout(()=>{closed=true;abort.abort();reject(Error('Read timed out'));},12000)})]);}finally{closed=true;clearTimeout(timer);}
 };
}
export async function mountStageFamilyCurrent({root,client,actor,origin,isCurrent,canAct=()=>true}){
 if(origin!==STAGE||!root?.isConnected||!isCurrent()||root.querySelector('[data-stage-family-current]'))return false;
 const d=root.ownerDocument,E=(t,s='')=>{const e=d.createElement(t);e.textContent=s;return e;},card=E('section'),status=E('p'),details=E('div'),reload=E('button','Refresh held scores (read only)');
 card.dataset.stageFamilyCurrent='';card.className='card section';status.setAttribute('role','status');reload.type='button';
 const live=()=>root.isConnected&&card.isConnected&&isCurrent();let call,busy=false;
 try{call=createStageFamilyCurrentRpc({client,actor,origin,isCurrent:live});}catch{return false;}
 card.append(E('h4','Family · held score observation (Staging)'),E('p','January 1–4 transition; weekly from Monday January 4 (Saudi time). Existing monthly rewards unchanged. Scores only, no qualification or payment.'),reload,status,details);root.append(card);
 const format=s=>BigInt(s).toLocaleString('en-IN');
 async function refresh(initial=false){if(!live()||busy||!initial&&!canAct())return;busy=true;reload.disabled=true;details.replaceChildren();status.textContent='Checking held score window…';
 try{const v=await call();if(!live())return;
  status.textContent=v.state==='awaiting_window'?'Awaiting scheduled held window · January 1, 00:00 Saudi · no score asserted.':'Observed held scores · '+(v.period_kind==='bridge'?'January transition':'weekly')+' · no qualification or payment.';
  details.append(E('p','Minimum per Family '+format(v.minimum_score)+' Coins. Includes self sending; excludes refunds and reversals.'));
  if(v.metrics){const m=v.metrics;details.append(E('p','Observed eligible contribution rows: '+m.contribution_rows+' · self: '+m.self_rows+' · other: '+m.other_rows),E('p','Self sending: '+format(m.self_coins)+' · other sending: '+format(m.other_coins)+' · total: '+format(m.total_coins)+' Coins'),E('p','Top 10 qualifying score count: '+m.top10_preview_count+' · total score: '+format(m.top10_preview_coins)+' Coins.'));}
 }catch{if(live()){details.replaceChildren();status.textContent='Held score observation unavailable; no score asserted.';}}finally{if(live()){busy=false;reload.disabled=false;}}
 }
 reload.onclick=()=>void refresh();await refresh(true);return live();
}
