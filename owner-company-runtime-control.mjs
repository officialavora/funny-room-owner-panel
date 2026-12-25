// Founder Company schedule controls. Exact lane, metadata/worker only; no request or settlement endpoint.
import {normalizeRecurringConfig,normalizeRecurringReceipt,STAGE_COMPANY_ORIGIN,PRODUCTION_COMPANY_ORIGIN} from './owner-company-recurring-window-draft.mjs?v=20261225-held-cf35c5bd91ef';
const lanes=Object.freeze({staging:STAGE_COMPANY_ORIGIN,production:PRODUCTION_COMPANY_ORIGIN});
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const rev=x=>typeof x==='string'&&/^[1-9][0-9]{0,18}$/.test(x)&&BigInt(x)<=9223372036854775807n;
const bool=x=>typeof x==='boolean';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const reasonOK=x=>typeof x==='string'&&x===x.trim()&&x.length>=8&&x.length<=250&&!/[\x00-\x1f\x7f]/.test(x);
export function normalizeCompanyRuntime(x){
 const config=normalizeRecurringConfig(x?.config);
 if(!x||!rev(x.revision)||!rev(x.draft_revision)||BigInt(x.draft_revision)<2n||config===undefined||config===null||!Number.isInteger(x.expiry_hours)||x.expiry_hours<24||x.expiry_hours>48||![x.auto_expiry,x.worker_admitted,x.worker_enabled].every(bool)||x.worker_enabled&&!x.worker_admitted||!Number.isSafeInteger(x.requires_review)||x.requires_review<0)return null;
 return {revision:x.revision,draft_revision:x.draft_revision,config,expiry_hours:x.expiry_hours,auto_expiry:x.auto_expiry,worker_admitted:x.worker_admitted,worker_enabled:x.worker_enabled,requires_review:x.requires_review};
}
const scopeRuntime=x=>{const {requires_review,...rest}=x;return rest};
export const runtimeWindowLabel=x=>normalizeCompanyRuntime(x)?.config.windows.map(w=>'Day '+w.day_from+(w.day_from===w.day_through?'':'–'+w.day_through)+(w.opens_at===null?' · all day':' · '+w.opens_at+'–'+w.closes_at)).join(' | ')||'Unverified';
function claims(s,actor,origin,now){try{const parts=s?.access_token?.split('.');if(s?.user?.id!==actor||parts?.length!==3)return null;const b=parts[1].replace(/-/g,'+').replace(/_/g,'/'),c=JSON.parse(atob(b+'='.repeat((4-b.length%4)%4)));if(c.sub!==actor||c.iss!==origin+'/auth/v1'||c.role!=='authenticated'||c.is_anonymous!==false||!uuid(c.session_id)||!Number.isSafeInteger(c.exp)||c.exp*1000<=now)return null;return c}catch{return null}}
export function createCompanyRuntimeApi({client,actorId,origin,environment,isCurrent,now=Date.now}){
 if(!Object.hasOwn(lanes,environment)||origin!==lanes[environment]||client?.supabaseUrl?.replace(/\/$/,'')!==origin||!uuid(actorId)||!client.auth?.getSession||typeof isCurrent!=='function')throw Error('Exact Founder lane required');
 let bound=null,busy=false,uncertain=false;
 async function rpc(name,args){let timer,expired=false;const abort=new AbortController();
  if(!isCurrent())throw Error('Owner page changed');
  try{return await Promise.race([(async()=>{const before=await client.auth.getSession(),s=before.data?.session,c=claims(s,actorId,origin,now());if(before.error||!c||bound&&bound!==c.session_id||!isCurrent()||expired)throw Error('Founder session changed');if(!bound)bound=c.session_id;
   let q=client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);if(typeof q.abortSignal!=='function')throw Error('Protected cancellation unavailable');q=q.abortSignal(abort.signal);const r=await q;
   const after=await client.auth.getSession(),a=claims(after.data?.session,actorId,origin,now());if(r.error||after.error||!a||a.session_id!==bound||!isCurrent()||expired)throw Error('Schedule outcome not verified');return r.data;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;abort.abort();reject(Error('Schedule request timed out; reload verified state'))},15000)})]);}finally{clearTimeout(timer)}
 }
 const checked=x=>{const v=normalizeCompanyRuntime(x);if(!v)throw Error('Unexpected Company schedule receipt');return v};
 const rawLoad=async()=>checked(await rpc('owner_load_company_runtime_schedule_v1',{}));
 const draft=async()=>{const x=normalizeRecurringReceipt(await rpc('owner_load_company_two_windows_draft_v1',{}),environment);if(!x||!x.configured||!x.config)throw Error('Verified same-lane saved draft required; withdrawal gates must remain OFF');return x};
 async function load(){if(busy)throw Error('Schedule operation in progress');const x=await rawLoad();uncertain=false;return x;}
 async function readDraft(){if(busy||uncertain)throw Error('Reload verified schedule before any change');return draft();}
 async function save({expected,selectedDraft,hours,auto,worker,reason,confirmed}){
  if(busy||uncertain||confirmed!==true||!reasonOK(reason)||!Number.isInteger(hours)||hours<24||hours>48||!bool(auto)||!bool(worker))throw Error('Explicit current schedule confirmation required');
  const base=normalizeCompanyRuntime(expected);if(!base||worker&&!base.worker_admitted||!selectedDraft?.configured||!rev(selectedDraft.revision)||!selectedDraft.config)throw Error('Verified schedule and draft required');
  busy=true;let sent=false;try{const actual=await rawLoad(),d=await draft();if(!same(scopeRuntime(actual),scopeRuntime(base))||d.revision!==selectedDraft.revision||!same(d.config,selectedDraft.config)||worker&&!actual.worker_admitted)throw Error('Schedule or draft changed; reload');
   sent=true;const out=checked(await rpc('owner_save_company_runtime_schedule_v1',{p_expected_revision:actual.revision,p_draft_revision:d.revision,p_expiry_hours:hours,p_auto_expiry:auto,p_worker_enabled:worker,p_reason:reason}));
   if(BigInt(out.revision)!==BigInt(actual.revision)+1n||out.draft_revision!==d.revision||!same(out.config,d.config)||out.expiry_hours!==hours||out.auto_expiry!==auto||out.worker_enabled!==worker||out.worker_admitted!==actual.worker_admitted)throw Error('Schedule receipt mismatch');
   const fresh=await rawLoad(),afterDraft=await draft();if(!same(scopeRuntime(fresh),scopeRuntime(out))||afterDraft.revision!==d.revision||!same(afterDraft.config,d.config))throw Error('Schedule changed before verification');
   return fresh;
  }catch(e){if(sent)uncertain=true;throw e;}finally{busy=false}
 }
 return Object.freeze({load,readDraft,save,isLocked:()=>busy||uncertain});
}
