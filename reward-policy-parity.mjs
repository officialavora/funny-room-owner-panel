export const REWARD_TASKS_SLUG='app-copy-reward-tasks';
const environments=new Map([['https://supaxsiylqysvzutwjrw.supabase.co','Staging'],['https://zspcgyhchaqpiyujyxqp.supabase.co','Production']]);
export const taskPolicyEnvironment=origin=>environments.get(origin)??null;
const rpcNames=new Set(['owner_list_policy_directory_v2','owner_save_policy_directory_draft_v2','owner_preview_policy_directory_v2','owner_publish_policy_directory_v2','owner_hide_policy_directory_v2']);
export function buildTaskPolicyRequest({client,origin,actor,isCurrent}){
 if(!taskPolicyEnvironment(origin)||!actor||typeof isCurrent!=='function'||!client?.auth?.getSession||!client?.rpc)throw Error('Verified Founder project required');
 const check=async()=>{if(!isCurrent())throw Error('Founder session changed');
  const response=await client.auth.getSession(),s=response.data?.session,token=s?.access_token;
  let claims;try{const parts=token.split('.');if(parts.length!==3)throw Error();claims=JSON.parse(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw Error('Founder session changed');}
  if(!isCurrent()||response.error||claims?.iss!==origin+'/auth/v1'||claims.sub!==actor||s?.user?.id!==actor||claims.is_anonymous===true||claims.is_anonymous==='true')throw Error('Founder session changed');
  return token;
 };
 return async(name,args)=>{if(!rpcNames.has(name))throw Error('Policy command unavailable');
  const token=await check();if(!isCurrent())throw Error('Founder session changed');
  const query=client.rpc(name,args);
  if(typeof query?.setHeader!=='function')throw Error('Pinned session unavailable');
  const out=await query.setHeader('Authorization','Bearer '+token);
  if(out.error||await check()!==token||!isCurrent())throw Error('Policy result not confirmed');return out.data;
 };
}
const same=(a,b)=>a?.actor===b?.actor&&a?.session===b?.session&&a?.origin===b?.origin;
const revision=x=>Number.isInteger(x)&&x>=0;
function text(x,size){if(typeof x!=='string'||!x.trim()||x.length>size)throw Error('Invalid wording');return x;}
export function createStageRewardsEditor({rpc,context,origin}){
 const verify=c=>{if(c?.founder!==true||!c.actor||!c.session||!taskPolicyEnvironment(origin)||c.origin!==origin)throw Error('Verified Founder in the selected panel project required');};
 async function invoke(method,args={}){const before=context();verify(before);const result=await rpc(method,args);const after=context();verify(after);if(!same(before,after))throw Error('Session changed');return result;}
 return {
  list:async()=>{const rows=await invoke('owner_list_policy_directory_v2');if(!Array.isArray(rows))throw Error('Directory unavailable');const selected=rows.filter(r=>r?.slug===REWARD_TASKS_SLUG);if(selected.length>1)throw Error('Duplicate directory row');if(selected.length){const r=selected[0];if(!revision(r.revision)||r.revision<1||typeof r.publicEnabled!=='boolean'||(r.publicEnabled?(!revision(r.publishedRevision)||r.publishedRevision<1||r.publishedRevision>r.revision):r.publishedRevision!==null))throw Error('Invalid directory revision');text(r.title,120);text(r.body,5000);}return selected;},
  save:async({title,body,expected})=>{if(!revision(expected))throw Error('Revision required');return invoke('owner_save_policy_directory_draft_v2',{p_slug:REWARD_TASKS_SLUG,p_title:text(title,120),p_body:text(body,5000),p_order:200,p_expected:expected});},
  preview:async(expected)=>{if(!revision(expected)||!expected)throw Error('Save draft first');return invoke('owner_preview_policy_directory_v2',{p_slug:REWARD_TASKS_SLUG,p_expected:expected});},
  publish:async({expected,proof,confirmed})=>{if(confirmed!==true||!revision(expected)||!expected||typeof proof!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(proof))throw Error('Exact preview confirmation required');return invoke('owner_publish_policy_directory_v2',{p_slug:REWARD_TASKS_SLUG,p_expected:expected,p_proof:proof,p_confirmed:true});},
  archive:async({expected,confirmed})=>{if(confirmed!==true||!revision(expected)||!expected)throw Error('Confirmed archive required');return invoke('owner_hide_policy_directory_v2',{p_slug:REWARD_TASKS_SLUG,p_expected:expected,p_confirmed:true});}
 };
}
export function projectRewardAppRead(raw){
 if(raw?.schema!=='app-reward-policy-v1'||!raw.taskAvailability)return null;
 const a=raw.taskAvailability,n=a.activeDefinitionCount;
 if(!Number.isInteger(n)||n<0||a.status!==(n>0?'eligible_tasks_configured':'no_active_tasks'))return null;
 let entry=null;if(raw.entry){const p=raw.entry;if(p.slug!==REWARD_TASKS_SLUG||!revision(p.revision)||!p.revision)return null;
 try{entry={title:text(p.title,120),body:text(p.body,5000),revision:p.revision};}catch{return null;}}
 return {entry,activeDefinitionCount:n,status:a.status};
}
