// Stage-only Founder status display. Never registers, enables or admits a member.
const ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const positive=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const stamp=x=>typeof x==='string'?Date.parse(x):NaN;
const bool=x=>typeof x==='boolean';
export function parseStageWebReadiness(v,now=Date.now()){
 if(!exact(v,['schema','environment','gate','cohort','max_enabled_cohort','max_gate_minutes','max_cohort_hours','scope'])||v.schema!==1||v.environment!=='staging'||v.scope!=='member-room-discovery-only'||v.max_enabled_cohort!==1||v.max_gate_minutes!==60||v.max_cohort_hours!==24||!Array.isArray(v.cohort))return null;
 const g=v.gate;if(!exact(g,['enabled','effective','revision','expires_at'])||!bool(g.enabled)||!bool(g.effective)||!positive(g.revision)||(!g.enabled&&g.expires_at!==null)||g.enabled&&!Number.isFinite(stamp(g.expires_at))||g.effective&&(!g.enabled||stamp(g.expires_at)<=now))return null;
 let eligible=0,effective=0;const ids=new Set();
 for(const c of v.cohort){
  if(!exact(c,['public_id','enabled','eligible','cohort_effective','revision','expires_at','approved_at','approval_ref'])||!positive(c.public_id)||ids.has(c.public_id)||![c.enabled,c.eligible,c.cohort_effective].every(bool)||!positive(c.revision)||!Number.isFinite(stamp(c.expires_at))||!Number.isFinite(stamp(c.approved_at))||stamp(c.approved_at)>now+5000||!uuid(c.approval_ref)||c.cohort_effective&&(!c.enabled||!c.eligible||stamp(c.expires_at)<=now))return null;
  ids.add(c.public_id);if(c.eligible)eligible++;if(c.cohort_effective)effective++;
 }
 if(effective>1||g.effective&&effective!==1)return null;
 return {gate:g.enabled?'ON':'OFF',effective:g.effective,revision:g.revision,expiresAt:g.effective?g.expires_at:null,cohortCount:v.cohort.length,eligibleCount:eligible,effectiveCount:effective,scope:v.scope};
}
function claimSession(s,actor,now=Date.now()){
 try{if(!uuid(actor)||s?.user?.id!==actor||typeof s.access_token!=='string')return null;const b=s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'),c=JSON.parse(atob(b));return c.sub===actor&&c.iss===ORIGIN+'/auth/v1'&&c.role==='authenticated'&&c.is_anonymous===false&&uuid(c.session_id)&&Number.isSafeInteger(c.exp)&&c.exp*1000>now?c.session_id:null;}catch{return null;}
}
export function createStageWebStatusReader({client,origin,environment,actor,isCurrent}){
 if(origin!==ORIGIN||environment!=='staging'||!uuid(actor)||typeof isCurrent!=='function'||!client?.auth?.getSession||typeof client.rpc!=='function')throw Error('Exact Stage Founder context required');
 return async()=>{
  if(!isCurrent())throw Error('Stage Founder page changed');
  let timer,expired=false;const abort=new AbortController();
  try{return await Promise.race([(async()=>{
   const before=await client.auth.getSession(),s=before.data?.session,sid=claimSession(s,actor);
   if(before.error||!sid||!isCurrent()||expired)throw Error('Stage session not verified');
   let q=client.rpc('owner_stage_web_status_v1',{}).setHeader('Authorization','Bearer '+s.access_token);
   if(typeof q.abortSignal==='function')q=q.abortSignal(abort.signal);
   const result=await q,after=await client.auth.getSession();
   if(result.error||after.error||claimSession(after.data?.session,actor)!==sid||!isCurrent()||expired)throw Error('Stage status not verified');
   const parsed=parseStageWebReadiness(result.data);if(!parsed)throw Error('Stage status not verified');return parsed;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Stage status timed out'));},12000);})]);}finally{clearTimeout(timer);}
 };
}
export function mountStageWebReadiness(root,{read,isCurrent}){
 if(!root||typeof read!=='function'||typeof isCurrent!=='function')throw Error('Read-only Stage status context required');
 const d=root.ownerDocument,el=(t,s='')=>{const n=d.createElement(t);n.textContent=s;return n;};
 const card=el('section');card.className='section card';const status=el('p','Loading verified Stage status…');status.setAttribute('role','status');
 const details=el('ul'),refresh=el('button','Refresh Stage status');refresh.type='button';
 card.append(el('h3','iPhone / mobile web Stage readiness'),el('p','Read-only test access status • member room discovery only. Not an iOS app, IPA or production release. No admission controls.'),status,details,refresh);root.replaceChildren(card);
 let seq=0,closed=false;const current=i=>!closed&&seq===i&&card.isConnected&&isCurrent();
 const load=async()=>{if(!isCurrent()||closed||refresh.disabled)return;const i=++seq;refresh.disabled=true;details.replaceChildren();status.textContent='Checking Stage status…';try{const x=await read();if(!current(i))return;
  if(!x||typeof x.effective!=='boolean'||!['ON','OFF'].includes(x.gate)||x.scope!=='member-room-discovery-only')throw Error();
  status.textContent=x.effective?'Stage test gate reported effective; no user is admitted by this page.':'Stage test gate is not effective. Access remains held.';
  for(const line of ['Configured gate: '+x.gate+' • revision '+x.revision,'Recorded cohort: '+x.cohortCount+' • eligible: '+x.eligibleCount+' • effective: '+x.effectiveCount,'Maximum one cohort member; gate up to 60 minutes; cohort up to 24 hours.',...(x.expiresAt?['Gate expiry: '+x.expiresAt]:[])])details.append(el('li',line));
 }catch{if(current(i))status.textContent='Stage status unavailable. No admission or release confirmed.';}finally{if(current(i))refresh.disabled=false;}};
 refresh.onclick=load;void load();return ()=>{closed=true;seq++;card.remove();};
}
